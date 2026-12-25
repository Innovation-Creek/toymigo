import { describe, expect, it } from 'vitest';
import { offlineMethods, offlinePaymentsSchema, offlinePaymentsFrom } from './offline-payments.ts';

const config = {
  transfer: true, onDelivery: true, momoNumber: '+233200000000', momoName: 'ToyMigo', holdHours: 24, maxOnDeliveryPesewas: 500000,
};

describe('offlineMethods', () => {
  it('offers both in Accra up to the limit', () => {
    expect(offlineMethods(config, 'accra', 500000)).toEqual(['transfer', 'on_delivery']);
  });
  it.each([['outside Accra', 'outside', 1000], ['above the limit', 'accra', 500001]] as const)('drops pay on delivery %s', (_, zone, total) => {
    expect(offlineMethods(config, zone, total)).toEqual(['transfer']);
  });
  it('offers nothing when switched off or not set up', () => {
    expect(offlineMethods({ ...config, transfer: false, onDelivery: false }, 'accra', 1000)).toEqual([]);
    expect(offlineMethods(null, 'accra', 1000)).toEqual([]);
  });
});

describe('offlinePaymentsFrom', () => {
  it('reads the saved setting and ignores a broken one', () => {
    expect(offlinePaymentsFrom({ offline_payments: config })).toEqual(config);
    expect(offlinePaymentsFrom({ offline_payments: { transfer: true } })).toBeNull();
    expect(offlinePaymentsFrom({})).toBeNull();
  });
});

describe('offlinePaymentsSchema', () => {
  it.each([['no MoMo name', { momoName: '' }], ['a hold over 3 days', { holdHours: 73 }], ['a fractional limit', { maxOnDeliveryPesewas: 1.5 }]])('refuses %s', (_, bad) => {
    expect(offlinePaymentsSchema.safeParse({ ...config, ...bad }).success).toBe(false);
  });
});
