import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  POSTPONE_REASONS,
  formatChequeDate,
  toISODate,
  validatePostponement,
} from "@/lib/chequePostponements";

export interface PostponementDraft {
  newDate: string;
  reason: string;
  requestedBy: string;
  note: string;
}

interface ChequePostponeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cheque: {
    cheque_no: string;
    amount: number | string;
    cheque_date: string;
    cheque_bank?: string;
    cheque_branch?: string;
    cheque_holder?: string;
  } | null;
  /** "Customer" or "Supplier" — only changes the wording. */
  partyLabel: string;
  partyName?: string;
  onSave: (draft: PostponementDraft) => void | Promise<void>;
}

export function ChequePostponeDialog({
  open,
  onOpenChange,
  cheque,
  partyLabel,
  partyName,
  onSave,
}: ChequePostponeDialogProps) {
  const [newDate, setNewDate] = useState("");
  const [reason, setReason] = useState<string>(POSTPONE_REASONS[0]);
  const [requestedBy, setRequestedBy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNewDate("");
      setReason(POSTPONE_REASONS[0]);
      setRequestedBy("");
      setNote("");
      setError(null);
      setSaving(false);
    }
  }, [open, cheque?.cheque_no]);

  if (!cheque) return null;

  const handleSave = async () => {
    const validation = validatePostponement(cheque.cheque_date, newDate);
    if (validation) {
      setError(validation);
      return;
    }
    if (!requestedBy.trim()) {
      setError("Enter the name of the person who asked for the change.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({ newDate, reason, requestedBy: requestedBy.trim(), note });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5" />
            Postpone Cheque {cheque.cheque_no}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{partyLabel}</span>
              <span className="font-medium">{partyName || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-medium">
                Rs. {Number(cheque.amount || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current cheque date</span>
              <span className="font-medium">{formatChequeDate(cheque.cheque_date)}</span>
            </div>
            {cheque.cheque_bank ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bank</span>
                <span className="font-medium">
                  {cheque.cheque_bank}
                  {cheque.cheque_branch ? ` - ${cheque.cheque_branch}` : ""}
                </span>
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="postpone-new-date">New cheque date</Label>
            <Input
              id="postpone-new-date"
              type="date"
              value={newDate}
              min={toISODate(new Date())}
              onChange={(e) => {
                setNewDate(e.target.value);
                setError(null);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {POSTPONE_REASONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="postpone-requested-by">
              {partyLabel} who asked for the change
            </Label>
            <Input
              id="postpone-requested-by"
              placeholder="e.g. Nimal Perera"
              value={requestedBy}
              onChange={(e) => {
                setRequestedBy(e.target.value);
                setError(null);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="postpone-note">Details (optional)</Label>
            <Textarea
              id="postpone-note"
              placeholder="Anything worth remembering about this change"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </div>

          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save postponement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
