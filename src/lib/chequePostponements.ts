/**
 * Shared helpers for cheque postponement (date reschedule) tracking.
 *
 * Cheques are stored as a JSON array inside the `reference` column of
 * `receipts` (customer cheques) and `bill_payments` (supplier cheques).
 * Postponing a cheque moves its `cheque_date` forward and appends a record to
 * the cheque's `postponements` array so the full history stays visible.
 */

export interface ChequePostponement {
  /** The date the cheque was valid on before this change. */
  previous_date: string;
  /** The new cheque date. */
  new_date: string;
  /** Why the cheque was postponed. */
  reason: string;
  /** Person who asked for the change. */
  requested_by: string;
  /** Optional free-text detail. */
  note?: string;
  /** Logged-in user who recorded the change. */
  recorded_by: string;
  /** ISO timestamp of when the change was recorded. */
  recorded_at: string;
}

export interface ChequeLike {
  cheque_no: string;
  amount: number | string;
  cheque_date: string;
  cheque_bank?: string;
  cheque_branch?: string;
  cheque_holder?: string;
  status?: string;
  postponements?: ChequePostponement[];
}

export interface PostponementInput {
  newDate: string;
  reason: string;
  requestedBy: string;
  note?: string;
  recordedBy: string;
  recordedAt?: string;
}

export const POSTPONE_REASONS = [
  "Customer request",
  "Supplier request",
  "Funds not ready",
  "Bank / account issue",
  "Cheque damaged or re-issued",
  "Other",
] as const;

/** Days ahead that count as "date is approaching". */
export const DUE_SOON_DAYS = 7;

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse a date value into a local midnight Date. Returns null when unusable. */
export function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const match = DATE_ONLY.exec(String(value).trim());
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** yyyy-MM-dd for a Date, using local calendar parts. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole days from `today` until `target`; negative when overdue. */
export function daysUntil(target?: string | null, today: Date = new Date()): number | null {
  const t = toDate(target);
  const base = toDate(toISODate(today));
  if (!t || !base) return null;
  return Math.round((t.getTime() - base.getTime()) / 86400000);
}

/**
 * Validate a postponement against the cheque's current date.
 * Returns an error message, or null when the change is allowed.
 */
export function validatePostponement(
  currentChequeDate: string | undefined,
  newDate: string | undefined,
): string | null {
  const next = toDate(newDate);
  if (!newDate || !next) return "Select the new cheque date.";

  const current = toDate(currentChequeDate);
  if (current && next.getTime() <= current.getTime()) {
    return "The new date must be later than the current cheque date.";
  }
  return null;
}

/**
 * Move one cheque to a new date and append the postponement record.
 * Returns a new array; the cheque that cannot be found leaves the list unchanged.
 */
export function postponeCheque<T extends ChequeLike>(
  cheques: T[],
  chequeNo: string,
  input: PostponementInput,
): T[] {
  const current = cheques.find((c) => c.cheque_no === chequeNo);
  if (!current) return cheques;

  const record: ChequePostponement = {
    previous_date: current.cheque_date,
    new_date: String(input.newDate).trim(),
    reason: input.reason,
    requested_by: input.requestedBy,
    note: input.note?.trim() ? input.note.trim() : undefined,
    recorded_by: input.recordedBy,
    recorded_at: input.recordedAt ?? new Date().toISOString(),
  };

  return cheques.map((c) =>
    c.cheque_no === chequeNo
      ? {
          ...c,
          cheque_date: record.new_date,
          postponements: [...(c.postponements ?? []), record],
        }
      : c,
  );
}

/** Postponement records on a cheque, newest first. */
export function postponementHistory(cheque?: ChequeLike | null): ChequePostponement[] {
  const list = cheque?.postponements ?? [];
  return [...list].reverse();
}

/** How many times a cheque has been postponed. */
export function postponementCount(cheque?: ChequeLike | null): number {
  return cheque?.postponements?.length ?? 0;
}

/** Only cheques still waiting to be cleared need date reminders. */
export function isAwaitingClearance(cheque?: ChequeLike | null): boolean {
  if (!cheque) return false;
  return !cheque.status || cheque.status === "pending";
}

export type ChequeDueState = "overdue" | "due_soon";

/**
 * `overdue` when the date has passed, `due_soon` when it falls within
 * `withinDays` (today included). null for anything else.
 */
export function chequeDueState(
  cheque: ChequeLike,
  today: Date = new Date(),
  withinDays: number = DUE_SOON_DAYS,
): ChequeDueState | null {
  if (!isAwaitingClearance(cheque)) return null;
  const days = daysUntil(cheque.cheque_date, today);
  if (days === null) return null;
  if (days < 0) return "overdue";
  if (days <= withinDays) return "due_soon";
  return null;
}

export interface DueChequeGroup<T> {
  overdue: T[];
  dueSoon: T[];
  overdueAmount: number;
  dueSoonAmount: number;
}

/**
 * Split already-flattened cheques into overdue / due-soon buckets.
 * Items keep whatever extra fields they carry (customer, receipt no, ...).
 */
export function groupChequesByDueDate<T extends ChequeLike>(
  cheques: T[],
  today: Date = new Date(),
  withinDays: number = DUE_SOON_DAYS,
): DueChequeGroup<T> {
  const overdue: T[] = [];
  const dueSoon: T[] = [];

  cheques.forEach((cheque) => {
    const state = chequeDueState(cheque, today, withinDays);
    if (state === "overdue") overdue.push(cheque);
    else if (state === "due_soon") dueSoon.push(cheque);
  });

  const total = (list: T[]) =>
    list.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

  const byDate = (a: T, b: T) =>
    (toDate(a.cheque_date)?.getTime() ?? 0) - (toDate(b.cheque_date)?.getTime() ?? 0);

  return {
    overdue: overdue.sort(byDate),
    dueSoon: dueSoon.sort(byDate),
    overdueAmount: total(overdue),
    dueSoonAmount: total(dueSoon),
  };
}

/** "3 days overdue" / "due today" / "in 5 days" style label. */
export function dueLabel(cheque: ChequeLike, today: Date = new Date()): string {
  const days = daysUntil(cheque.cheque_date, today);
  if (days === null) return "";
  if (days < 0) {
    const n = Math.abs(days);
    return `${n} day${n === 1 ? "" : "s"} overdue`;
  }
  if (days === 0) return "due today";
  return `in ${days} day${days === 1 ? "" : "s"}`;
}

/** dd/MM/yyyy for display; falls back to the raw value. */
export function formatChequeDate(value?: string | null): string {
  const d = toDate(value);
  if (!d) return value || "-";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
