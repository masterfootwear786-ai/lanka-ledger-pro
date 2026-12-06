import { describe, expect, test } from 'bun:test';
import { returnNoteQuantities } from './returnNoteSizes.ts';
import { itemScale, sizeText } from './sizeScale.ts';

describe('Return Note quantities', () => {
  for (const [code, scale, firstSize, lastSize] of [
    ['AJ106', '6-10', '6', '10'],
    ['AJ105', '36-40', '36', '40'],
    ['AJ104', '35-39', '35', '39'],
    ['AJ103', '1-5', '1', '5'],
  ]) {
    test(`${code} records pairs against ${firstSize}–${lastSize}`, () => {
      const result = returnNoteQuantities({ size_39: 2, size_43: 3, size_44: 9, size_45: 8 }, itemScale(code, '39-45'), 100);
      expect(itemScale(code, '39-45')).toBe(scale);
      expect(result.quantity).toBe(5);
      expect(result.line_total).toBe(500);
      expect(result.size_44).toBe(0);
      expect(result.size_45).toBe(0);
      expect(sizeText(code, '39', result.size_39)).toBe(`2 (${firstSize})`);
      expect(sizeText(code, '43', result.size_43)).toBe(`3 (${lastSize})`);
    });
  }
  test('standard sizes retain all seven quantities', () => {
    expect(returnNoteQuantities({ size_39: 2, size_44: 3, size_45: 4 }, '39-45', 50).quantity).toBe(9);
  });
  test('changing item range resets rather than reassigns returned pairs to different sizes', () => {
    const result = returnNoteQuantities({ size_39: 5 }, '6-10', 100, true);
    expect(result.size_39).toBe(0);
    expect(result.quantity).toBe(0);
    expect(result.line_total).toBe(0);
  });
  test('recalculates total when a same-range item has a different price', () => {
    expect(returnNoteQuantities({ size_39: 2 }, '6-10', 250).line_total).toBe(500);
  });
  test('returned pairs cannot be negative or fractional', () => {
    const result = returnNoteQuantities({ size_39: -3, size_40: 2.9 }, '6-10', 100);
    expect(result.size_39).toBe(0);
    expect(result.size_40).toBe(2);
    expect(result.quantity).toBe(2);
  });
});