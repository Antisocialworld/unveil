import { describe, expect, it } from 'vitest';
import { compareFields, normalizeCompareText, sameMaker, sameText, stripTrailingMarks } from './compare';

describe('normalizeCompareText and sameText', () => {
  it('treats trailing punctuation as equal after trimming', () => {
    expect(normalizeCompareText('tablet!')).toBe('tablet');
    expect(sameText('tablet!', 'Tablet')).toBe(true);
  });

  it('collapses punctuation and surrounding spaces', () => {
    expect(normalizeCompareText('  sample-product ')).toBe('sample product');
    expect(sameText('  sample-product ', 'Sample product')).toBe(true);
  });

  it('replaces dots with spaces so initials match', () => {
    expect(normalizeCompareText('A.B. Pharma')).toBe('a b pharma');
    expect(sameText('A.B. Pharma', 'a b pharma')).toBe(true);
  });

  it('keeps different words different', () => {
    expect(sameText('Tablet', 'Capsule')).toBe(false);
    expect(compareFields({ name: 'Product A', maker: 'Maker A', form: 'Tablet' }, { productName: 'Product B', holder: 'Maker A', form: 'Tablet' })).toEqual(['product']);
  });

  it('never treats empty or missing values as equal', () => {
    expect(sameText(undefined, undefined)).toBe(false);
    expect(sameText('', '')).toBe(false);
    expect(sameText('   ', '   ')).toBe(false);
    expect(sameText('!!!', '   ')).toBe(false);
    expect(sameText('Tablet', undefined)).toBe(false);
    expect(sameText(undefined, 'Tablet')).toBe(false);
  });

  it('folds accents and keeps digits', () => {
    expect(normalizeCompareText('Café 500mg!')).toBe('cafe 500mg');
    expect(sameText('Café 500mg!', 'cafe 500mg')).toBe(true);
    expect(sameText('Café 500mg', 'Cafe 500mg')).toBe(true);
    expect(sameText('Café 500mg', 'Café 250mg')).toBe(false);
  });

  it('strips trailing marks from product names', () => {
    expect(stripTrailingMarks('Loranax Tablet Loratidine 10 mg##')).toBe('Loranax Tablet Loratidine 10 mg');
    expect(stripTrailingMarks('Sample Product** ')).toBe('Sample Product');
    expect(stripTrailingMarks('Sample Product_')).toBe('Sample Product');
    expect(stripTrailingMarks('Sample Product$2')).toBe('Sample Product');
  });

  it('matches maker with accent folding and explicit word map', () => {
    expect(sameMaker('Nestlé Nigeria PLC', 'NESTLE NIG. PLC')).toBe(true);
    expect(sameMaker('Sample Co', 'Sample Company')).toBe(true);
    expect(sameMaker('GREENLIFE PHARMACEUTICALS LTD', 'Greenlife Pharmaceutical Limited')).toBe(false);
  });

  it('matches pack maker against either holder or manufacturer', () => {
    expect(
      compareFields(
        { name: 'Nescafe', maker: 'Nestle Ghana Limited', form: 'Granules' },
        { productName: 'Nescafe', holder: 'NESTLE NIG. PLC', manufacturer: 'Nestle Ghana Limited', form: 'Granules' },
      ),
    ).toEqual([]);
  });
});
