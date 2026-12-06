import { useMemo } from "react";
import { AlertTriangle, CalendarClock, BellRing } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DUE_SOON_DAYS,
  dueLabel,
  formatChequeDate,
  groupChequesByDueDate,
  type ChequeLike,
} from "@/lib/chequePostponements";

interface ChequeDueNoticeProps<T extends ChequeLike> {
  /** Already flattened cheque rows, each carrying its own extra fields. */
  items: T[];
  /** Customer or supplier name for a row. */
  labelOf: (item: T) => string;
  /** Receipt / payment number for a row. */
  docNoOf: (item: T) => string;
  title?: string;
  withinDays?: number;
  /** Hide the card entirely when nothing needs attention. */
  hideWhenEmpty?: boolean;
}

export function ChequeDueNotice<T extends ChequeLike>({
  items,
  labelOf,
  docNoOf,
  title = "Cheque dates to watch",
  withinDays = DUE_SOON_DAYS,
  hideWhenEmpty = true,
}: ChequeDueNoticeProps<T>) {
  const grouped = useMemo(
    () => groupChequesByDueDate(items, new Date(), withinDays),
    [items, withinDays],
  );

  const total = grouped.overdue.length + grouped.dueSoon.length;

  if (total === 0 && hideWhenEmpty) return null;

  const renderRows = (
    cheques: T[],
    tone: "red" | "amber",
  ) =>
    cheques.map((cheque, index) => (
      <div
        key={`${cheque.cheque_no}-${index}`}
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {labelOf(cheque) || "-"}
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              {cheque.cheque_no}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {docNoOf(cheque)} - {formatChequeDate(cheque.cheque_date)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            Rs. {Number(cheque.amount || 0).toLocaleString()}
          </span>
          <Badge variant={tone === "red" ? "destructive" : "secondary"}>
            {dueLabel(cheque)}
          </Badge>
        </div>
      </div>
    ));

  return (
    <Card className={total > 0 ? "border-amber-300/60" : undefined}>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <BellRing className="h-4 w-4" />
          {title}
          {grouped.overdue.length > 0 ? (
            <Badge variant="destructive" className="ml-1">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {grouped.overdue.length} overdue
            </Badge>
          ) : null}
          {grouped.dueSoon.length > 0 ? (
            <Badge variant="secondary" className="ml-1">
              <CalendarClock className="h-3 w-3 mr-1" />
              {grouped.dueSoon.length} due in {withinDays} days
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">
            No cheque dates need attention right now.
          </p>
        ) : null}

        {grouped.overdue.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-red-600">
              Overdue - Rs. {grouped.overdueAmount.toLocaleString()}
            </p>
            {renderRows(grouped.overdue, "red")}
          </div>
        ) : null}

        {grouped.dueSoon.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-amber-600">
              Coming up - Rs. {grouped.dueSoonAmount.toLocaleString()}
            </p>
            {renderRows(grouped.dueSoon, "amber")}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
