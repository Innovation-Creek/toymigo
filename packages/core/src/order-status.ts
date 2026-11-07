// Must match the SQL state-machine trigger (docs/data-model.md). The DB is the enforcer;
// this copy lets the console show only legal next steps.

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'payment_failed',
  'on_hold',
  'packing',
  'ready_for_dispatch',
  'out_for_delivery',
  'delivered',
  'delivery_failed',
  'cancelled',
  'refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  pending_payment: ['paid', 'payment_failed', 'cancelled', 'on_hold'],
  payment_failed: ['paid', 'on_hold'],
  on_hold: ['paid', 'cancelled', 'refunded'],
  paid: ['packing', 'cancelled', 'refunded'],
  packing: ['ready_for_dispatch', 'cancelled'],
  ready_for_dispatch: ['out_for_delivery', 'packing'],
  out_for_delivery: ['delivered', 'delivery_failed'],
  delivery_failed: ['ready_for_dispatch', 'refunded', 'cancelled'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}
