import { describe, expect, test } from 'bun:test';
import {
  postponeCheque,
  postponementHistory,
  postponementCount,
  validatePostponement,
  groupChequesByDueDate,
  chequeDueState,
  dueLabel,
  daysUntil,
} from './chequePostponements.ts';

const base = {
  cheque_no: '123456',
  amount: 25000,
  cheque_date: '2026-01-10',
  cheque_bank: 'Commercial Bank',
  cheque_holder: 'ABC Traders',
};

const today = new Date(2026, 0, 8);

describe('Cheque postponement', () => {
  test('postponing moves the cheque date and records why, who asked and who logged it', () => {
    const next = postponeCheque([base], '123456', {
      newDate: '2026-01-25',
      reason: 'Customer request',
      requestedBy: 'Nimal Perera',
      note: 'Bank balance short this month',
      recordedBy: 'kasun@vortex.lk',
      recordedAt: '2026-01-08T09:30:00.000Z',
    });

    expect(next[0].cheque_date).toBe('2026-01-25');
    expect(next[0].postponements).toHaveLength(1);
    expect(next[0].postponements[0]).toMatchObject({
      previous_date: '2026-01-10',
      new_date: '2026-01-25',
      reason: 'Customer request',
      requested_by: 'Nimal Perera',
      note: 'Bank balance short this month',
      recorded_by: 'kasun@vortex.lk',
      recorded_at: '2026-01-08T09:30:00.000Z',
    });
  });

  test('the original list is not mutated', () => {
    postponeCheque([base], '123456', {
      newDate: '2026-01-25',
      reason: 'Other',
      requestedBy: 'Nimal',
      recordedBy: 'kasun@vortex.lk',
    });
    expect(base.cheque_date).toBe('2026-01-10');
    expect(base.postponements).toBeUndefined();
  });

  test('each postponement is kept, newest first, and earlier dates are preserved', () => {
    let cheques = [base];
    cheques = postponeCheque(cheques, '123456', {
      newDate: '2026-01-20',
      reason: 'Funds not ready',
      requestedBy: 'Nimal',
      recordedBy: 'kasun@vortex.lk',
    });
    cheques = postponeCheque(cheques, '123456', {
      newDate: '2026-02-15',
      reason: 'Bank / account issue',
      requestedBy: 'Nimal',
      recordedBy: 'sunil@vortex.lk',
    });

    expect(cheques[0].cheque_date).toBe('2026-02-15');
    expect(postponementCount(cheques[0])).toBe(2);

    const history = postponementHistory(cheques[0]);
    expect(history).toHaveLength(2);
    expect(history[0]).toMatchObject({ previous_date: '2026-01-20', new_date: '2026-02-15' });
    expect(history[1]).toMatchObject({ previous_date: '2026-01-10', new_date: '2026-01-20' });
  });

  test('an unknown cheque number leaves the list untouched', () => {
    const cheques = postponeCheque([base], '999999', {
      newDate: '2026-02-15',
      reason: 'Other',
      requestedBy: 'Nimal',
      recordedBy: 'kasun@vortex.lk',
    });
    expect(cheques).toHaveLength(1);
    expect(cheques[0].cheque_date).toBe('2026-01-10');
  });

  test('a new date on or before the current cheque date is refused', () => {
    expect(validatePostponement('2026-01-10', '2026-01-10')).toBe(
      'The new date must be later than the current cheque date.',
    );
    expect(validatePostponement('2026-01-10', '2026-01-05')).toBe(
      'The new date must be later than the current cheque date.',
    );
    expect(validatePostponement('2026-01-10', '')).toBe('Select the new cheque date.');
    expect(validatePostponement('2026-01-10', '2026-01-11')).toBeNull();
  });
});

describe('Cheque date reminders', () => {
  test('a cheque whose date has passed is overdue', () => {
    expect(chequeDueState({ ...base, cheque_date: '2026-01-05' }, today)).toBe('overdue');
    expect(daysUntil('2026-01-05', today)).toBe(-3);
    expect(dueLabel({ ...base, cheque_date: '2026-01-05' }, today)).toBe('3 days overdue');
  });

  test('a cheque within the next week counts as due soon, including today', () => {
    expect(chequeDueState({ ...base, cheque_date: '2026-01-08' }, today)).toBe('due_soon');
    expect(dueLabel({ ...base, cheque_date: '2026-01-08' }, today)).toBe('due today');
    expect(chequeDueState({ ...base, cheque_date: '2026-01-13' }, today)).toBe('due_soon');
    expect(dueLabel({ ...base, cheque_date: '2026-01-13' }, today)).toBe('in 5 days');
    expect(chequeDueState({ ...base, cheque_date: '2026-02-07' }, today)).toBeNull();
  });

  test('cheques already passed or returned are not reminded', () => {
    expect(chequeDueState({ ...base, cheque_date: '2026-01-05', status: 'passed' }, today)).toBeNull();
    expect(chequeDueState({ ...base, cheque_date: '2026-01-05', status: 'returned' }, today)).toBeNull();
  });

  test('grouping splits overdue from due soon and totals the amounts', () => {
    const grouped = groupChequesByDueDate(
      [
        { ...base, cheque_no: 'A', cheque_date: '2026-01-02', amount: 10000 },
        { ...base, cheque_no: 'B', cheque_date: '2026-01-12', amount: 20000 },
        { ...base, cheque_no: 'C', cheque_date: '2026-03-01', amount: 30000 },
        { ...base, cheque_no: 'D', cheque_date: '2026-01-04', amount: 5000, status: 'passed' },
      ],
      today,
    );

    expect(grouped.overdue.map((c) => c.cheque_no)).toEqual(['A']);
    expect(grouped.dueSoon.map((c) => c.cheque_no)).toEqual(['B']);
    expect(grouped.overdueAmount).toBe(10000);
    expect(grouped.dueSoonAmount).toBe(20000);
  });
});
