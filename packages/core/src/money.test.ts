import { describe, expect, it } from 'vitest';
import { formatGHS, toPesewas } from './money.ts';

describe('formatGHS', () => {
  it('formats pesewas as cedis with grouping and two decimals', () => {
    expect(formatGHS(125000)).toBe('GH₵ 1,250.00');
  });
  it('formats zero', () => {
    expect(formatGHS(0)).toBe('GH₵ 0.00');
  });
  it('keeps single pesewas exact', () => {
    expect(formatGHS(1)).toBe('GH₵ 0.01');
  });
  it('formats a negative amount such as a discount', () => {
    expect(formatGHS(-2550)).toBe('-GH₵ 25.50');
  });
  it('rejects a non-integer amount', () => {
    expect(() => formatGHS(12.5)).toThrow(RangeError);
  });
});

describe('toPesewas', () => {
  it('parses a cedi string with grouping', () => {
    expect(toPesewas('1,250.00')).toBe(125000);
  });
  it('parses one decimal place', () => {
    expect(toPesewas('12.5')).toBe(1250);
  });
  it('parses whole cedis', () => {
    expect(toPesewas('7')).toBe(700);
  });
  it('avoids float error on values like 0.29', () => {
    expect(toPesewas('0.29')).toBe(29);
  });
  it.each(['12.345', '-5', 'abc', '', '1,2,3.00'])('rejects %j', (input) => {
    expect(() => toPesewas(input)).toThrow(RangeError);
  });
});
