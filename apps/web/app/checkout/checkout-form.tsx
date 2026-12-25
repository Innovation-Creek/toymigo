'use client';
import { CheckoutError, createCheckout, getDeliveryOptions, previewPromo } from '@toymigo/api';
import { formatGHS, offlineMethods, paystackChannelsText, type DeliveryOptionsResponse, type OfflinePayments, type PaymentMethod, type PaystackConfig } from '@toymigo/core';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCartLines } from '@/components/use-cart-lines';
import { useCart } from '@/lib/cart';
import { browserClient } from '@/lib/supabase/browser';
import { AddressForm } from './address-form';

interface Address { id: string; label: string | null; recipientName: string; phone: string; line1: string; city: string; region: string; hasPin: boolean }

export function CheckoutForm({ addresses, whatsappUpdates, offline, paystack }: { addresses: Address[]; whatsappUpdates: boolean; offline: OfflinePayments | null; paystack: PaystackConfig }) {
  const router = useRouter();
  const { lines } = useCartLines();
  const { promoCode, clear } = useCart();
  const [addressId, setAddressId] = useState(addresses[0]?.id ?? null);
  const [adding, setAdding] = useState(addresses.length === 0);
  const [delivery, setDelivery] = useState<DeliveryOptionsResponse | null>(null);
  const [carrier, setCarrier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);
  const [chosen, setChosen] = useState<PaymentMethod>('paystack');

  const items = (lines ?? []).map((l) => ({ variantId: l.id, quantity: l.quantity }));
  const subtotal = (lines ?? []).reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  // undefined: no code, still checking or couldn't check; null: the code doesn't apply.
  const [discount, setDiscount] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    setDiscount(undefined);
    if (!promoCode || subtotal === 0) return;
    let live = true;
    previewPromo(browserClient(), promoCode, subtotal)
      .then((d) => { if (live) setDiscount(d); })
      .catch((e: unknown) => console.warn('promo preview failed', e instanceof Error ? e.message : e));
    return () => { live = false; };
  }, [promoCode, subtotal]);
  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    const parsed = JSON.parse(itemsKey) as typeof items;
    if (!addressId || parsed.length === 0) return;
    let live = true;
    setDelivery(null);
    setCarrier(null);
    getDeliveryOptions(browserClient(), { items: parsed, addressId })
      .then((d) => { if (!live) return; setDelivery(d); setCarrier(d.zone === 'accra' ? d.options[0]?.carrierCode ?? null : null); })
      .catch((e) => { if (live) setError(e instanceof CheckoutError ? e.message : 'Could not load delivery options.'); });
    return () => { live = false; };
  }, [addressId, itemsKey]);

  if (!lines) return <p className="pt-4 text-ink-subtle">Loading…</p>;
  if (lines.length === 0) { if (!paying) router.replace('/cart'); return null; } // paying: the cart was just ordered

  const phone = addresses.find((a) => a.id === addressId)?.phone;
  const option = delivery?.options.find((o) => o.carrierCode === carrier);
  const total = subtotal - (discount ?? 0) + (option?.feePesewas ?? 0);
  const methods: PaymentMethod[] = [...(paystack.enabled ? ['paystack' as const] : []), ...offlineMethods(offline, delivery?.zone, total)];
  // Changing the address can take a method away; fall back to the first one left (online, when it's on).
  const method = methods.find((m) => m === chosen) ?? methods[0];

  async function pay() {
    if (!addressId || !carrier || !method) return;
    setPaying(true);
    setError(null);
    try {
      const res = await createCheckout(browserClient(), {
        items, addressId, carrierCode: carrier as 'yango' | 'speedaf' | 'ghana_post_ems', channel: 'web',
        ...(promoCode ? { promoCode } : {}), whatsappUpdates: whatsapp, paymentMethod: method, returnUrl: `${window.location.origin}/checkout/complete`,
      });
      clear();
      window.location.assign(res.authorizationUrl ?? `/checkout/complete?order=${res.orderId}`);
    } catch (e) {
      setError(e instanceof CheckoutError ? e.message : 'Payment could not start. Please try again.');
      setPaying(false);
    }
  }

  return (
    <div className="grid gap-6 pt-2 md:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-semibold">Checkout</h1>
        <section aria-labelledby="addr-h" className="flex flex-col gap-3">
          <h2 id="addr-h" className="text-lg font-semibold">Delivery details</h2>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Choose an address</legend>
            {addresses.map((a) => (
              <label key={a.id} className={`flex cursor-pointer gap-3 rounded-[20px] border-2 bg-surface p-4 ${a.id === addressId ? 'border-brand-blue' : 'border-transparent'}`}>
                <input type="radio" name="address" checked={a.id === addressId} onChange={() => setAddressId(a.id)} className="mt-1 accent-[var(--color-brand-blue)]" />
                <span><strong>{a.label ?? a.recipientName}</strong><br /><span className="text-sm text-ink-muted">{a.line1}, {a.city}, {a.region}{a.hasPin ? '' : ' · no map pin'}</span></span>
              </label>
            ))}
          </fieldset>
          {adding ? <AddressForm onSaved={() => { setAdding(false); router.refresh(); }} />
            : <button type="button" onClick={() => setAdding(true)} className="self-start text-sm font-semibold text-brand-blue">+ Add a new address</button>}
        </section>

        <section aria-labelledby="del-h" className="flex flex-col gap-3">
          <h2 id="del-h" className="text-lg font-semibold">Delivery</h2>
          <p className="text-sm text-ink-muted">One courier per order, based on where it&apos;s going.</p>
          {!delivery && addressId && <p className="text-ink-subtle">Getting delivery options…</p>}
          {delivery?.zone === 'accra' && option && (
            <div className="rounded-[20px] border-2 border-brand-blue bg-surface p-4">
              <p className="font-semibold">Yango · Accra same-day <span className="float-right">{formatGHS(option.feePesewas)}</span></p>
              <p className="text-sm text-ink-muted">Door delivery, arrives {option.estimate.toLowerCase()}. Your name, phone and drop-off pin are shared with Yango to deliver this order, and you can track the courier live.</p>
            </div>
          )}
          {delivery?.zone === 'outside' && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">Choose your courier</legend>
              {delivery.options.map((o) => (
                <label key={o.carrierCode} className={`flex cursor-pointer items-center gap-3 rounded-[20px] border-2 bg-surface p-4 ${carrier === o.carrierCode ? 'border-brand-blue' : 'border-transparent'}`}>
                  <input type="radio" name="carrier" checked={carrier === o.carrierCode} onChange={() => setCarrier(o.carrierCode)} />
                  <span className="flex-1"><strong>{o.label}</strong><br /><span className="text-sm text-ink-muted">Tracking number by SMS · {o.estimate}</span></span>
                  <strong>{formatGHS(o.feePesewas)}</strong>
                </label>
              ))}
              {delivery.staffQuoteNeeded && <p className="rounded-2xl bg-tint-yellow p-4 text-sm">This order is too large for our couriers to this region. Please call us and we&apos;ll arrange a delivery quote.</p>}
              {!delivery.staffQuoteNeeded && <p className="text-xs text-ink-subtle">Your name, phone and address are shared only with the courier you choose.</p>}
            </fieldset>
          )}
        </section>

        {methods.some((m) => m !== 'paystack') && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-3 font-display text-lg font-semibold">How to pay</legend>
            {([
              ['paystack', 'Pay now online', `Pay with ${paystackChannelsText(paystack.channels)}, through Paystack.`],
              ['transfer', 'Send MoMo or bank transfer', `We show you where to send it, and hold your order for ${offline?.holdHours} hours. We send your order once we have the money.`],
              ['on_delivery', 'Pay on delivery', 'Pay by Mobile Money when your order arrives, before it is handed over. No cash.'],
            ] as const).filter(([m]) => methods.includes(m)).map(([m, title, sub]) => (
              <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-[20px] border-2 bg-surface p-4 ${method === m ? 'border-brand-blue' : 'border-transparent'}`}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setChosen(m)} />
                <span><strong>{title}</strong><br /><span className="text-sm text-ink-muted">{sub}</span></span>
              </label>
            ))}
          </fieldset>
        )}
      </div>

      <aside className="flex h-fit flex-col gap-3 rounded-[24px] bg-surface p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Items bill</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {lines.map((l) => <li key={l.id} className="flex justify-between gap-2"><span>{l.productName} {l.colour ? `· ${l.colour}` : ''} × {l.quantity}</span><span>{formatGHS(l.pricePesewas * l.quantity)}</span></li>)}
        </ul>
        <dl className="flex flex-col gap-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatGHS(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery{option ? ` · ${option.label}` : ''}</dt><dd>{option ? formatGHS(option.feePesewas) : '—'}</dd></div>
          {promoCode && (
            <div className="flex justify-between">
              <dt>Promo {promoCode}</dt>
              {typeof discount === 'number' ? <dd>−{formatGHS(discount)}</dd>
                : discount === null ? <dd className="text-brand-orange-text">doesn&apos;t apply: remove it in your cart</dd>
                : <dd className="text-ink-subtle">applied at payment</dd>}
            </div>
          )}
          <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatGHS(total)}{promoCode && discount === undefined ? '*' : ''}</dd></div>
        </dl>
        {method === 'paystack' && <p className="text-xs text-ink-subtle">Pay with {[paystack.channels.includes('mobile_money') && 'Mobile Money (MTN MoMo, Telecel Cash, AT Money)', paystack.channels.includes('card') && 'Visa / Mastercard'].filter(Boolean).join(' or ')} in Paystack&apos;s secure checkout.</p>}
        {option && !method && <p role="alert" className="text-sm text-brand-orange-text">We can&apos;t take payment for this order right now. Please contact us.</p>}
        {whatsappUpdates && phone && (
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} className="mt-1 accent-[var(--color-brand-blue)]" />
            <span>Get updates about this order from ToyMigo on WhatsApp, sent to {phone}.</span>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
        <button type="button" onClick={pay} disabled={!option || !method || paying} className="h-14 rounded-full bg-accent font-semibold disabled:opacity-50">
          {method === 'paystack' ? (paying ? 'Opening Paystack…' : 'Pay securely') : paying ? 'Placing your order…' : 'Place order'}
        </button>
      </aside>
    </div>
  );
}
