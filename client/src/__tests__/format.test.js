import { describe, expect, it } from 'vitest';
import { currencySymbol, formatCurrency, formatDate, parseAmountToPaise, paiseToInputValue, rupeesToPaise } from '../utils/format';

describe('parseAmountToPaise', () => {
  it.each([
    ['100', 10000], ['1,250.50', 125050], ['0.1', 10], ['0.05', 5], ['19.99', 1999], ['  42  ', 4200], ['1,00,000.5', 10000050],
  ])('parses %s', (input, expected) => expect(parseAmountToPaise(input)).toBe(expected));

  it.each(['', 'abc', '12.345', '-5', '1e3', '.5', '5.', '1.2.3', '₹100'])('rejects %j', (input) => expect(parseAmountToPaise(input)).toBeNull());

  it('never suffers floating point drift (0.1 + 0.2, 1.005, 4.35)', () => {
    expect(parseAmountToPaise('0.3')).toBe(30);
    expect(parseAmountToPaise('1.005')).toBeNull(); // 3 decimals are rejected, not rounded
    expect(parseAmountToPaise('4.35')).toBe(435); // 4.35 * 100 === 434.99999999999994 in floating point
    expect(rupeesToPaise).toBeTypeOf('function');
  });
});

describe('formatting', () => {
  it('formats INR from paise with Indian digit grouping', () => {
    expect(formatCurrency(125050)).toBe('₹1,250.50');
    expect(formatCurrency(10000000000)).toBe('₹10,00,00,000.00');
    expect(formatCurrency(0)).toBe('₹0.00');
  });
  it('supports other currencies', () => {
    expect(formatCurrency(125050, 'USD')).toBe('$1,250.50');
    expect(currencySymbol('USD')).toBe('$');
    expect(currencySymbol('INR')).toBe('₹');
  });
  it('shows calendar dates without shifting days (UTC)', () => {
    expect(formatDate('2026-12-01T00:00:00.000Z')).toBe('1 Dec 2026');
    expect(formatDate('2026-01-01T00:00:00.000Z')).toBe('1 Jan 2026');
  });
  it('round-trips paise to an input value', () => {
    expect(paiseToInputValue(125050)).toBe('1250.50');
    expect(parseAmountToPaise(paiseToInputValue(125050))).toBe(125050);
  });
});
