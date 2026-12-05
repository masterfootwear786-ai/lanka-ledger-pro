import { describe, expect, test } from 'bun:test';
import { sizeLabel, activeColumns, commonScale, scaleOrder } from './sizeScale.ts';

describe('size scale', () => {
  test('gents 6-10 maps 39..43 to 6..10', () => {
    expect(activeColumns('6-10').map((c) => sizeLabel('6-10', c))).toEqual(['6','7','8','9','10']);
  });
  test('ladies 36-41', () => {
    expect(activeColumns('36-41').map((c) => sizeLabel('36-41', c))).toEqual(['36','37','38','39','40','41']);
  });
  test('kids 1-6', () => {
    expect(activeColumns('1-6').map((c) => sizeLabel('1-6', c))).toEqual(['1','2','3','4','5','6']);
  });
  test('boys 6-12 uses all seven columns', () => {
    expect(activeColumns('6-12').map((c) => sizeLabel('6-12', c))).toEqual(['6','7','8','9','10','11','12']);
  });
  test('39-45 keeps all seven sizes', () => {
    expect(sizeLabel('39-45', '45')).toBe('45');
  });
  test('common scale only when every item matches', () => {
    expect(commonScale(['36-41', '36-41'])).toBe('36-41');
    expect(commonScale(['6-10', '36-41'])).toBe('39-45');
    expect(commonScale([])).toBe('39-45');
  });
  test('bill shows gents before ladies', () => {
    expect(scaleOrder('6-10')).toBeLessThan(scaleOrder('36-41'));
  });
});
