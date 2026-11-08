import { describe, expect, it } from 'vitest';
import { addressInputSchema, toE164Ghana } from './account.ts';

describe('toE164Ghana', () => {
  it.each([
    ['024 123 4567', '+233241234567'],
    ['0241234567', '+233241234567'],
    ['233241234567', '+233241234567'],
    ['+233241234567', '+233241234567'],
  ])('%s → %s', (input, expected) => {
    expect(toE164Ghana(input)).toBe(expected);
  });
});

describe('addressInputSchema', () => {
  const valid = { recipientName: 'Ama', recipientPhone: '+233241234567', line1: '1 St', city: 'Accra', region: 'Greater Accra' };
  it('accepts a minimal address', () => {
    expect(addressInputSchema.safeParse(valid).success).toBe(true);
  });
  it('rejects a region outside Ghana', () => {
    expect(addressInputSchema.safeParse({ ...valid, region: 'Lagos' }).success).toBe(false);
  });
  it('normalises a lower-case GhanaPost GPS code', () => {
    expect(addressInputSchema.parse({ ...valid, ghanapostGps: 'ga-123-4567' }).ghanapostGps).toBe('GA-123-4567');
  });
});
