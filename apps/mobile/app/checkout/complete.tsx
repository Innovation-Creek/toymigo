import { Redirect, useLocalSearchParams } from 'expo-router';

// Paystack returns here (deep link / web redirect); the order screen shows the real status.
export default function CheckoutComplete() {
  const { order } = useLocalSearchParams<{ order?: string }>();
  return <Redirect href={order && /^[0-9a-f-]{36}$/i.test(order) ? `/order/${order}` : '/orders'} />;
}
