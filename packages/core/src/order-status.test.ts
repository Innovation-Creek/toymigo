import { describe, expect, it } from 'vitest';
import { canStaffTransition, canTransition, ORDER_STATUSES } from './order-status.ts';

describe('canTransition', () => {
  it.each([
    ['pending_payment', 'paid'],
    ['payment_failed', 'paid'],
    ['payment_failed', 'on_hold'],
    ['ready_for_dispatch', 'packing'],
    ['delivery_failed', 'ready_for_dispatch'],
    ['delivered', 'refunded'],
    ['cancelled', 'refunded'],
  ] as const)('allows %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    ['paid', 'pending_payment'],
    ['pending_payment', 'delivered'],
    ['delivered', 'cancelled'],
    ['refunded', 'paid'],
    ['paid', 'paid'],
  ] as const)('rejects %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it('treats refunded as terminal', () => {
    for (const to of ORDER_STATUSES) expect(canTransition('refunded', to)).toBe(false);
  });
});

describe('canStaffTransition', () => {
  it('lets staff pack a paid order', () => {
    expect(canStaffTransition('paid', 'packing')).toBe(true);
  });
  it('never lets staff pack an unpaid order', () => {
    expect(canStaffTransition('pending_payment', 'packing')).toBe(false);
  });
  it('never lets staff mark an order paid', () => {
    expect(canStaffTransition('on_hold', 'paid')).toBe(false);
  });
  it('keeps refunds out of the manual set', () => {
    expect(canStaffTransition('delivered', 'refunded')).toBe(false);
  });
});
