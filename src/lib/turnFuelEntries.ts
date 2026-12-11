export function newFuelEntry(expenseDate: string) {
  return {
    expense_date: expenseDate,
    start_km: 0,
    end_km: 0,
    expense_fuel: 0,
    fuel_km: 0,
    km: 0,
    expense_food: 0,
    expense_accommodation: 0,
    accommodation_city: "",
    expense_other: 0,
    notes: "",
  };
}

export function fuelTripKm(entries: readonly { fuel_km: number }[], index: number) {
  const current = entries[index]?.fuel_km;
  if (!current || current <= 0) return null;
  for (let previous = index - 1; previous >= 0; previous--) {
    const reading = entries[previous].fuel_km;
    if (reading > 0) return current >= reading ? current - reading : null;
  }
  return null;
}