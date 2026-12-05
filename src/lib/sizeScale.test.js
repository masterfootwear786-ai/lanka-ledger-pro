import { describe, expect, test } from 'bun:test';
import { sizeLabel, activeColumns, commonScale } from './sizeScale.ts';

describe('size scale', () => {
  test('6-10 maps 39..43 to 6..10', () => {
    expect(['39','40','41','42','43'].map((c) => sizeLabel('6-10', c))).toEqual(['6','7','8','9','10']);
  });
  test('6-10 does not use 44 and 45', () => {
    expect(activeColumns('6-10')).toEqual(['39','40','41','42','43']);
  });
  test('39-45 keeps all seven sizes', () => {
    expect(activeColumns('39-45').length).toBe(7);
    expect(sizeLabel('39-45', '45')).toBe('45');
  });
  test('invoice uses 6-10 only when every item is 6-10', () => {
    expect(commonScale(['6-10', '6-10'])).toBe('6-10');
    expect(commonScale(['6-10', '39-45'])).toBe('39-45');
    expect(commonScale([])).toBe('39-45');
  });
});
