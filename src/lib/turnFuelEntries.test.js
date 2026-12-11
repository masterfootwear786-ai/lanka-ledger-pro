import { describe, expect, test } from "bun:test";
import { newFuelEntry, fuelTripKm } from "./turnFuelEntries.ts";

describe("same-day fuel entries", () => {
  test("a second fill-up keeps the date without copying expenses or kilometre readings", () => {
    const first = { ...newFuelEntry("2026-12-11"), expense_fuel: 5000, fuel_km: 12000 };
    const second = { ...newFuelEntry(first.expense_date), expense_fuel: 3000, fuel_km: 12150 };
    expect(second.expense_date).toBe(first.expense_date);
    expect(newFuelEntry(first.expense_date).fuel_km).toBe(0);
    expect(newFuelEntry(first.expense_date).expense_fuel).toBe(0);
    expect([first, second].reduce((sum, entry) => sum + entry.expense_fuel, 0)).toBe(8000);
    expect(fuelTripKm([first, second], 1)).toBe(150);
  });
  test("missing or decreasing odometer readings do not show negative travel", () => {
    expect(fuelTripKm([{ fuel_km: 12000 }, { fuel_km: 0 }, { fuel_km: 12150 }], 2)).toBe(150);
    expect(fuelTripKm([{ fuel_km: 12000 }, { fuel_km: 11900 }], 1)).toBeNull();
  });
});