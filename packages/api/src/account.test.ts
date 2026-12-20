import { describe, expect, it } from 'vitest';
import { addressInputSchema, childAgeGroups, profilePatch, toE164Ghana } from './account.ts';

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

describe('profilePatch', () => {
  it('maps only the fields given, trimmed, to profile columns', () => {
    expect(profilePatch({ fullName: ' Ama Mensah ', city: ' Accra ' })).toEqual({ full_name: 'Ama Mensah', city: 'Accra' });
  });
  it('clears optional text fields when left blank', () => {
    expect(profilePatch({ city: '  ', email: '' })).toEqual({ city: null, email: null });
  });
  it('keeps age groups unique and in a fixed order', () => {
    expect(profilePatch({ childAgeGroups: ['9+', '3-5', '3-5'] })).toEqual({ child_age_groups: ['3-5', '9+'] });
  });
  it('rejects an age group outside the fixed ranges', () => {
    expect(() => profilePatch({ childAgeGroups: ['2019-05-04'] as never })).toThrow();
  });
  it('rejects a malformed receipt email', () => {
    expect(() => profilePatch({ email: 'not-an-email' })).toThrow();
  });
  it('rejects a blank name', () => {
    expect(() => profilePatch({ fullName: '   ' })).toThrow();
  });
});

describe('childAgeGroups', () => {
  it('keeps known groups in order and drops unknown ones', () => {
    expect(childAgeGroups(['9+', 'teen', '1-2'])).toEqual(['1-2', '9+']);
  });
});
