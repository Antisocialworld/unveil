import { describe, expect, it } from 'vitest';
import { isRegistrationNumber, routeScannedCode, tidyRegistrationNumber } from './identifiers';

describe('tidyRegistrationNumber and isRegistrationNumber', () => {
  it('tidies spaces around hyphens and lower-case prefixes', () => {
    expect(tidyRegistrationNumber('02 - 4120')).toBe('02-4120');
    expect(isRegistrationNumber('02 - 4120')).toBe(true);

    expect(tidyRegistrationNumber('a4-0469')).toBe('A4-0469');
    expect(isRegistrationNumber('a4-0469')).toBe(true);

    expect(tidyRegistrationNumber('A11 - 101193')).toBe('A11-101193');
    expect(isRegistrationNumber('A11 - 101193')).toBe(true);
  });

  it('converts a single inner space to a hyphen only when the result is valid', () => {
    expect(tidyRegistrationNumber('02 4120')).toBe('02-4120');
    expect(isRegistrationNumber('02 4120')).toBe(true);
  });

  it('rejects numbers without hyphen or space and 12 to 13 digit barcodes', () => {
    expect(tidyRegistrationNumber('024120')).toBe('024120');
    expect(isRegistrationNumber('024120')).toBe(false);

    expect(tidyRegistrationNumber('6156000152189')).toBe('6156000152189');
    expect(isRegistrationNumber('6156000152189')).toBe(false);
  });
});

describe('routeScannedCode', () => {
  it('routes a regex number to number', () => {
    expect(routeScannedCode('A4-0469')).toEqual({ kind: 'number', value: 'A4-0469' });
  });

  it('routes a spaced number to tidy number', () => {
    expect(routeScannedCode('02 4120')).toEqual({ kind: 'number', value: '02-4120' });
  });

  it('routes 8, 12, 13 and 14 digit barcodes to barcode', () => {
    expect(routeScannedCode('12345678')).toEqual({ kind: 'barcode', value: '12345678' });
    expect(routeScannedCode('123456789012')).toEqual({ kind: 'barcode', value: '123456789012' });
    expect(routeScannedCode('6156000152189')).toEqual({ kind: 'barcode', value: '6156000152189' });
    expect(routeScannedCode('12345678901234')).toEqual({ kind: 'barcode', value: '12345678901234' });
  });

  it('rejects 9, 10 and 11 digit numbers as neither barcode nor registration number', () => {
    expect(routeScannedCode('123456789')).toEqual({ kind: 'other' });
    expect(routeScannedCode('1234567890')).toEqual({ kind: 'other' });
    expect(routeScannedCode('12345678901')).toEqual({ kind: 'other' });
  });

  it('routes URLs and empty input to other', () => {
    expect(routeScannedCode('https://example.test/item')).toEqual({ kind: 'other' });
    expect(routeScannedCode('   ')).toEqual({ kind: 'other' });
  });
});
