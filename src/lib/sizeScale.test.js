import { describe, expect, test } from 'bun:test';
import { sizeLabel, activeColumns, commonScale, scaleOrder, itemScale, documentScales } from './sizeScale.ts';
const labels = (s) => activeColumns(s).map((c) => sizeLabel(s, c));

describe('size scale', () => {
  test('gents 6-10', () => expect(labels('6-10')).toEqual(['6','7','8','9','10']));
  test('ladies 36-40', () => expect(labels('36-40')).toEqual(['36','37','38','39','40']));
  test('boys 35-39', () => expect(labels('35-39')).toEqual(['35','36','37','38','39']));
  test('kids 1-5', () => expect(labels('1-5')).toEqual(['1','2','3','4','5']));
  test('39-45 keeps all seven sizes', () => expect(labels('39-45').length).toBe(7));
  test('art no prefix decides the range', () => {
    expect(itemScale('AJ 106-01', '39-45')).toBe('6-10');
    expect(itemScale('AJ105', '39-45')).toBe('36-40');
    expect(itemScale('aj104x', '39-45')).toBe('35-39');
    expect(itemScale('AJ 103', '39-45')).toBe('1-5');
    expect(itemScale('MA 110', '6-10')).toBe('6-10');
  });
  test('common scale only when every item matches', () => {
    expect(commonScale(['36-40', '36-40'])).toBe('36-40');
    expect(commonScale(['6-10', '36-40'])).toBe('39-45');
  });
  test('bill shows gents before ladies', () => expect(scaleOrder('6-10')).toBeLessThan(scaleOrder('36-40')));
  test('mixed invoice keeps Gents and Ladies ranges instead of Standard', () => {
    expect(documentScales(['36-40', '6-10', '36-40'])).toEqual(['6-10', '36-40']);
  });
  test('chosen 6-10 and 39-45 ranges both remain on the same invoice', () => {
    expect(documentScales(['39-45', '6-10'])).toEqual(['6-10', '39-45']);
  });
});

import { sizeText, artNoOf } from './sizeScale.ts';
describe('size text in lists', () => {
  test('AJ106 column 39 is size 6', () => expect(sizeText(artNoOf('AJ106 - Black'), 39, 3)).toBe('3 (6)'));
  test('AJ105 column 45 is unused', () => expect(sizeText('AJ105', '45', 2)).toBe('-'));
  test('standard items show the plain quantity', () => expect(sizeText('MA110', 41, 4)).toBe('4'));
});
