import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, CreditCard, CheckCircle, XCircle, Clock, Printer, FileText, CalendarClock, History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChequePostponeDialog, type PostponementDraft } from "@/components/cheques/ChequePostponeDialog";
import { ChequeHistoryDialog } from "@/components/cheques/ChequeHistoryDialog";
import { ChequeDueNotice } from "@/components/cheques/ChequeDueNotice";
import {
  postponeCheque,
  postponementCount,
  formatChequeDate,
  type ChequePostponement,
} from "@/lib/chequePostponements";

interface ChequeDetail {
  cheque_no: string;
  amount: number;
  cheque_date: string;
  cheque_bank: string;
  cheque_branch: string;
  cheque_holder: string;
  status?: 'pending' | 'passed' | 'returned';
  postponements?: ChequePostponement[];
}

interface PaymentWithCheques {
  id: string;
  payment_no: string;
  payment_date: string;
  supplier: {
    name: string;
  };
  cheques: ChequeDetail[];
}

export default function SupplierCheques() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [paymentsWithCheques, setPaymentsWithCheques] = useState<PaymentWithCheques[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [postponeTarget, setPostponeTarget] = useState<(ChequeDetail & { payment_id: string; supplier_name?: string }) | null>(null);
  const [historyTarget, setHistoryTarget] = useState<(ChequeDetail & { supplier_name?: string }) | null>(null);

  useEffect(() => {
    fetchCheques();
  }, []);

  const fetchCheques = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('bill_payments')
        .select(`
          id,
          payment_no,
          payment_date,
          reference,
          supplier:contacts(name)
        `)
        .is('deleted_at', null)
        .order('payment_date', { ascending: false });

      if (error) throw error;

      // Filter payments that have cheque payments
      const chequesData: PaymentWithCheques[] = [];
      
      data?.forEach((payment: any) => {
        if (payment.reference) {
          try {
            const parsed = JSON.parse(payment.reference);
            if (Array.isArray(parsed) && parsed.length > 0) {
              chequesData.push({
                id: payment.id,
                payment_no: payment.payment_no,
                payment_date: payment.payment_date,
                supplier: payment.supplier,
                cheques: parsed
              });
            }
          } catch {
            // Not a JSON cheque reference, skip
          }
        }
      });

      setPaymentsWithCheques(chequesData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredCheques = paymentsWithCheques.filter(payment => {
    const searchLower = searchTerm.toLowerCase();
    return (
      payment.payment_no.toLowerCase().includes(searchLower) ||
      payment.supplier?.name.toLowerCase().includes(searchLower) ||
      payment.cheques.some(cheque => 
        cheque.cheque_no.toLowerCase().includes(searchLower) ||
        cheque.cheque_bank?.toLowerCase().includes(searchLower) ||
        cheque.cheque_holder?.toLowerCase().includes(searchLower)
      )
    );
  });

  // Flatten all cheques for display
  const allCheques = filteredCheques.flatMap(payment => 
    payment.cheques.map(cheque => ({
      ...cheque,
      payment_id: payment.id,
      payment_no: payment.payment_no,
      payment_date: payment.payment_date,
      supplier_name: payment.supplier?.name
    }))
  );

  const updateChequeStatus = async (paymentId: string, chequeNo: string, status: 'passed' | 'returned') => {
    try {
      // Find the payment
      const payment = paymentsWithCheques.find(p => p.id === paymentId);
      if (!payment) {
        toast({
          title: "Error",
          description: "Payment not found",
          variant: "destructive",
        });
        return;
      }

      const cheque = payment.cheques.find(c => c.cheque_no === chequeNo);
      if (!cheque) {
        toast({
          title: "Error",
          description: "Cheque not found",
          variant: "destructive",
        });
        return;
      }

      // Prevent changing from returned back to other statuses
      if (cheque.status === 'returned' && status !== 'returned') {
        toast({
          title: "Cannot Update",
          description: "Cannot change status of a returned cheque. Please create a new payment instead.",
          variant: "destructive",
        });
        return;
      }

      // Update cheque status in the array
      const updatedCheques = payment.cheques.map(c => 
        c.cheque_no === chequeNo 
          ? { ...c, status }
          : c
      );

      // Update payment reference field with new status
      const { error: updateError } = await supabase
        .from('bill_payments')
        .update({ 
          reference: JSON.stringify(updatedCheques)
        })
        .eq('id', paymentId);

      if (updateError) throw updateError;

      // If marking as returned, reverse the payment allocations for this cheque amount
      if (status === 'returned') {
        // Get payment allocations for this payment
        const { data: allocations, error: allocError } = await supabase
          .from('payment_allocations')
          .select('id, amount, bill_id')
          .eq('payment_id', paymentId);

        if (allocError) throw allocError;

        if (allocations && allocations.length > 0) {
          let remainingToReverse = cheque.amount;

          // Delete or reduce allocations proportionally to reverse the payment
          for (const allocation of allocations) {
            if (remainingToReverse <= 0) break;
            
            const amountToReverse = Math.min(allocation.amount, remainingToReverse);
            
            if (amountToReverse >= allocation.amount) {
              // Delete entire allocation - this increases supplier outstanding
              const { error: deleteError } = await supabase
                .from('payment_allocations')
                .delete()
                .eq('id', allocation.id);
              
              if (deleteError) throw deleteError;
            } else {
              // Reduce allocation amount - this increases supplier outstanding
              const { error: reduceError } = await supabase
                .from('payment_allocations')
                .update({ amount: allocation.amount - amountToReverse })
                .eq('id', allocation.id);
              
              if (reduceError) throw reduceError;
            }
            
            remainingToReverse -= amountToReverse;
          }

          // Reduce the payment amount by the returned cheque amount
          // This reduces the total paid and increases outstanding balance
          const { data: currentPayment, error: fetchError } = await supabase
            .from('bill_payments')
            .select('amount')
            .eq('id', paymentId)
            .single();

          if (fetchError) throw fetchError;

          const newPaymentAmount = currentPayment.amount - cheque.amount;

          const { error: updateAmountError } = await supabase
            .from('bill_payments')
            .update({ amount: newPaymentAmount })
            .eq('id', paymentId);

          if (updateAmountError) throw updateAmountError;

          toast({
            title: "Success",
            description: `Cheque ${chequeNo} marked as returned. Supplier outstanding increased by ${cheque.amount.toLocaleString()} and total paid reduced accordingly.`,
          });
        } else {
          toast({
            title: "Success",
            description: `Cheque ${chequeNo} marked as returned`,
          });
        }
      } else {
        toast({
          title: "Success",
          description: `Cheque ${chequeNo} marked as ${status}`,
        });
      }

      // Refresh the list to show updated status
      await fetchCheques();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handlePostpone = async (draft: PostponementDraft) => {
    const target = postponeTarget;
    if (!target) return;

    const payment = paymentsWithCheques.find(p => p.id === target.payment_id);
    if (!payment) return;

    const updatedCheques = postponeCheque(payment.cheques, target.cheque_no, {
      newDate: draft.newDate,
      reason: draft.reason,
      requestedBy: draft.requestedBy,
      note: draft.note,
      recordedBy: user?.email || "unknown",
    });

    try {
      const { error: updateError } = await supabase
        .from('bill_payments')
        .update({ reference: JSON.stringify(updatedCheques) })
        .eq('id', target.payment_id);

      if (updateError) throw updateError;

      toast({
        title: "Cheque postponed",
        description: `Cheque ${target.cheque_no} moved to ${formatChequeDate(draft.newDate)} and the change was recorded.`,
      });

      setPostponeTarget(null);
      fetchCheques();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'passed':
        return (
          <Badge className="bg-green-500 hover:bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" />
            Passed
          </Badge>
        );
      case 'returned':
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Returned
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Supplier Cheques</h1>
          <p className="text-muted-foreground mt-2">View and manage supplier cheque payments</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Search Cheques</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by cheque number, supplier, or bank..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <ChequeDueNotice
        items={allCheques}
        labelOf={(cheque) => cheque.supplier_name || ''}
        docNoOf={(cheque) => cheque.payment_no}
        title="Supplier cheque dates to watch"
      />

      <Card>
        <CardHeader>
          <CardTitle>Cheque List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cheque No</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Payment No</TableHead>
                <TableHead>Bank</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Holder</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center">Loading...</TableCell>
                </TableRow>
              ) : allCheques.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center">No cheques found</TableCell>
                </TableRow>
              ) : (
                allCheques.map((cheque, index) => (
                  <TableRow key={`${cheque.payment_no}-${index}`}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        <CreditCard className="h-3 w-3 mr-1" />
                        {cheque.cheque_no}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(cheque.cheque_date).toLocaleDateString()}</TableCell>
                    <TableCell>{cheque.supplier_name || 'N/A'}</TableCell>
                    <TableCell className="font-mono">{cheque.payment_no}</TableCell>
                    <TableCell>{cheque.cheque_bank || '-'}</TableCell>
                    <TableCell>{cheque.cheque_branch || '-'}</TableCell>
                    <TableCell>{cheque.cheque_holder || '-'}</TableCell>
                    <TableCell className="text-right font-medium">
                      {Number(cheque.amount).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(cheque.status)}
                    </TableCell>
                    <TableCell>
                      {cheque.status === 'returned' ? (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          disabled
                          className="cursor-not-allowed opacity-50"
                        >
                          Returned
                        </Button>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                            >
                              Update Status
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => updateChequeStatus(cheque.payment_id, cheque.cheque_no, 'passed')}
                              disabled={cheque.status === 'passed'}
                            >
                              <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                              Mark as Passed
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => updateChequeStatus(cheque.payment_id, cheque.cheque_no, 'returned')}
                              className="text-red-600"
                            >
                              <XCircle className="h-4 w-4 mr-2 text-red-500" />
                              Mark as Returned
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setPostponeTarget(cheque)}>
                              <CalendarClock className="h-4 w-4 mr-2 text-amber-500" />
                              Postpone Date
                            </DropdownMenuItem>
                            {postponementCount(cheque) > 0 ? (
                              <DropdownMenuItem onClick={() => setHistoryTarget(cheque)}>
                                <History className="h-4 w-4 mr-2" />
                                Postponement History ({postponementCount(cheque)})
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ChequePostponeDialog
        open={!!postponeTarget}
        onOpenChange={(open) => { if (!open) setPostponeTarget(null); }}
        cheque={postponeTarget}
        partyLabel="Supplier"
        partyName={postponeTarget?.supplier_name}
        onSave={handlePostpone}
      />

      <ChequeHistoryDialog
        open={!!historyTarget}
        onOpenChange={(open) => { if (!open) setHistoryTarget(null); }}
        cheque={historyTarget}
        partyLabel="Supplier"
        partyName={historyTarget?.supplier_name}
      />
    </div>
  );
}
