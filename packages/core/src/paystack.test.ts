import { describe, expect, it } from 'vitest';
import { paystackChannelsText, paystackConfigSchema, paystackFrom } from './paystack.ts';

describe('paystackFrom', () => {
  it('keeps Paystack on with every channel until an admin saves the setting', () => {
    expect(paystackFrom({})).toEqual({ enabled: true, channels: ['mobile_money', 'card'] });
  });
  it('reads the saved setting', () => {
    const saved = { enabled: false, channels: ['card'] };
    expect(paystackFrom({ paystack: saved })).toEqual(saved);
  });
});

describe('paystackConfigSchema', () => {
  it.each([['no channels', []], ['a channel we do not offer', ['ussd']]])('refuses %s', (_, channels) => {
    expect(paystackConfigSchema.safeParse({ enabled: true, channels }).success).toBe(false);
  });
});

describe('paystackChannelsText', () => {
  it('names what is accepted, in a fixed order', () => {
    expect(paystackChannelsText(['card', 'mobile_money'])).toBe('Mobile Money or card');
    expect(paystackChannelsText(['card'])).toBe('card');
  });
});
