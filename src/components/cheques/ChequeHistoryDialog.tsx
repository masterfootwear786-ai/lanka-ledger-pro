import { CalendarClock, History } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  formatChequeDate,
  postponementHistory,
  type ChequeLike,
} from "@/lib/chequePostponements";

interface ChequeHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cheque: ChequeLike | null;
  partyLabel: string;
  partyName?: string;
}

export function ChequeHistoryDialog({
  open,
  onOpenChange,
  cheque,
  partyLabel,
  partyName,
}: ChequeHistoryDialogProps) {
  const history = postponementHistory(cheque);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Postponement history - Cheque {cheque?.cheque_no || ""}
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/40 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{partyLabel}</span>
            <span className="font-medium">{partyName || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-medium">
              Rs. {Number(cheque?.amount || 0).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Current cheque date</span>
            <span className="font-medium">{formatChequeDate(cheque?.cheque_date)}</span>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            This cheque has not been postponed.
          </p>
        ) : (
          <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
            {history.map((record, index) => (
              <div key={`${record.recorded_at}-${index}`} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="text-muted-foreground line-through">
                      {formatChequeDate(record.previous_date)}
                    </span>
                    <CalendarClock className="h-4 w-4 text-muted-foreground" />
                    <span>{formatChequeDate(record.new_date)}</span>
                  </div>
                  <Badge variant="secondary">{record.reason}</Badge>
                </div>
                <p className="mt-2 text-sm">
                  <span className="text-muted-foreground">Requested by: </span>
                  {record.requested_by}
                </p>
                {record.note ? (
                  <p className="mt-1 text-sm">
                    <span className="text-muted-foreground">Details: </span>
                    {record.note}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted-foreground">
                  Logged by {record.recorded_by}
                  {record.recorded_at
                    ? ` on ${new Date(record.recorded_at).toLocaleString()}`
                    : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
