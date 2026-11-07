import { describe, expect, it } from 'vitest';
import { canTransition, ORDER_STATUSES } from './order-status.ts';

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
