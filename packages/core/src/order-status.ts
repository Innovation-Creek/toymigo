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
  // packing: pay on delivery only (AD-27)
  pending_payment: ['paid', 'payment_failed', 'cancelled', 'on_hold', 'packing'],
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

// Steps staff may take by hand in the console (must match order_transition_manual() in SQL).
// Paid, on_hold and refunded, and packing an unpaid pay-on-delivery order, are only reached through server functions.
export const STAFF_TRANSITIONS: Readonly<Partial<Record<OrderStatus, readonly OrderStatus[]>>> = {
  pending_payment: ['cancelled'],
  paid: ['packing', 'cancelled'],
  packing: ['ready_for_dispatch', 'cancelled'],
  ready_for_dispatch: ['out_for_delivery', 'packing'],
  out_for_delivery: ['delivered', 'delivery_failed'],
  delivery_failed: ['ready_for_dispatch', 'cancelled'],
  on_hold: ['cancelled'],
};

export function canStaffTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STAFF_TRANSITIONS[from]?.includes(to) ?? false;
}

export const ORDER_STATUS_LABELS: Readonly<Record<OrderStatus, string>> = {
  pending_payment: 'Awaiting payment', paid: 'Paid', payment_failed: 'Payment failed', on_hold: 'On hold',
  packing: 'Packing', ready_for_dispatch: 'Ready for dispatch', out_for_delivery: 'Out for delivery',
  delivered: 'Delivered', delivery_failed: 'Delivery failed', cancelled: 'Cancelled', refunded: 'Refunded',
};
