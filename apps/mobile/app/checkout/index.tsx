import { CheckoutError, createCheckout, getDeliveryOptions, getPublicSettings, listAddresses, offersWhatsappUpdates, previewPromo } from '@toymigo/api';
import { CARRIER_LABELS, formatGHS, offlineMethods, offlinePaymentsFrom, paystackChannelsText, paystackFrom, type CarrierCode, type DeliveryOptionsResponse, type PaymentMethod } from '@toymigo/core';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AddressForm } from '@/components/address-form';
import { CardIcon, PhoneIcon } from '@/components/icons';
import { Checkbox, ErrorText, IconTile, Loading, PrimaryButton, Screen, ScreenHeader, Segmented } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData, useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { useCartLines } from '@/lib/use-cart-lines';
import { colors, fonts, tiles, ui } from '@/lib/theme';

const Card = ({ children, title, right }: { children: ReactNode; title: string; right?: ReactNode }) => (
  <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 12 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{title}</Text>{right}
    </View>
    {children}
  </View>
);

function Radio({ on }: { on: boolean }) {
  return <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.brandBlue : colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>{on && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brandBlue }} />}</View>;
}

/** Selectable option card: yellow outline and tint when chosen (Deliver now, Speedaf, EMS). */
function OptionCard({ on, onPress, title, sub, fee, note, label }: { on: boolean; onPress?: () => void; title: string; sub: string; fee: string; note?: string; label: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: on }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 2, borderColor: on ? colors.accent : colors.border, backgroundColor: on ? '#FFFBEB' : colors.surface }}>
      <Radio on={on} />
      <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{title}</Text><Text style={ui.small}>{sub}</Text></View>
      <View style={{ alignItems: 'flex-end' }}><Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.ink }}>{fee}</Text>{note && <Text style={ui.small}>{note}</Text>}</View>
    </Pressable>
  );
}

function PayRow({ icon: I, tone, title, sub }: { icon: typeof PhoneIcon; tone: readonly [string, string]; title: string; sub: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconTile tone={tone}>{(c) => <I color={c} size={20} />}</IconTile>
      <View><Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{title}</Text><Text style={ui.small}>{sub}</Text></View>
    </View>
  );
}

export default function Checkout() {
  const session = useSession();
  const { lines } = useCartLines();
  const { clear, promoCode } = useCart();
  // null until signed in, so an empty list really means "no saved addresses" (and opens the form).
  const addresses = useData(async () => (session ? listAddresses(supabase) : null), [session?.user.id]);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryOptionsResponse | null>(null);
  const [carrier, setCarrier] = useState<CarrierCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);
  const [chosen, setChosen] = useState<PaymentMethod>('paystack');
  // Optional extras: a failed lookup just hides the WhatsApp box and the offline ways to pay.
  const { data: settings } = useData(() => getPublicSettings(supabase), []);
  const whatsappUpdates = !!settings && offersWhatsappUpdates(settings);
  const offline = settings ? offlinePaymentsFrom(settings) : null;
  const paystack = paystackFrom(settings ?? {});

  useEffect(() => { if (session === null) router.replace('/login'); }, [session]);
  useEffect(() => { if (!addressId && addresses.data?.[0]) setAddressId(addresses.data[0].id); }, [addresses.data, addressId]);
  useEffect(() => { if (addresses.data?.length === 0) setAdding(true); }, [addresses.data]);
  const items = (lines ?? []).map((l) => ({ variantId: l.id, quantity: l.quantity }));
  const key = JSON.stringify(items);
  useEffect(() => {
    const parsed = JSON.parse(key) as typeof items;
    if (!addressId || parsed.length === 0) return;
    let live = true;
    setDelivery(null); setCarrier(null); setError(null);
    getDeliveryOptions(supabase, { items: parsed, addressId })
      .then((d) => { if (live) { setDelivery(d); setCarrier(d.zone === 'accra' ? d.options[0]?.carrierCode ?? null : null); } })
      .catch((e: unknown) => live && setError(e instanceof CheckoutError ? e.message : 'Could not load delivery options.'));
    return () => { live = false; };
  }, [addressId, key]);

  const subtotal = (lines ?? []).reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  // undefined: no code, still checking or couldn't check; null: the code doesn't apply.
  const [discount, setDiscount] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    setDiscount(undefined);
    if (!promoCode || subtotal === 0 || !session) return;
    let live = true;
    previewPromo(supabase, promoCode, subtotal)
      .then((d) => { if (live) setDiscount(d); })
      .catch((e: unknown) => console.warn('promo preview failed', e instanceof Error ? e.message : e));
    return () => { live = false; };
  }, [promoCode, subtotal, session]);

  if (!lines || !addresses.data) return <Screen><Loading /></Screen>;
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const phone = addresses.data.find((a) => a.id === addressId)?.recipient_phone;
  const option = delivery?.options.find((o) => o.carrierCode === carrier);
  const total = subtotal - (discount ?? 0) + (option?.feePesewas ?? 0);
  const methods: PaymentMethod[] = [...(paystack.enabled ? ['paystack' as const] : []), ...offlineMethods(offline, delivery?.zone, total)];
  // Changing the address can take a method away; fall back to the first one left (online, when it's on).
  const method = methods.find((m) => m === chosen) ?? methods[0];

  async function pay() {
    if (!addressId || !carrier || !method) return;
    setPaying(true); setError(null);
    try {
      const returnUrl = Linking.createURL('checkout/complete');
      const res = await createCheckout(supabase, { items, addressId, carrierCode: carrier, channel: 'mobile', returnUrl, whatsappUpdates: whatsapp, paymentMethod: method, ...(promoCode ? { promoCode } : {}) });
      if (!res.authorizationUrl) { clear(); router.replace({ pathname: '/order/[id]', params: { id: res.orderId } }); return; }
      if (Platform.OS === 'web') { clear(); window.location.assign(res.authorizationUrl); return; }
      await WebBrowser.openAuthSessionAsync(res.authorizationUrl, returnUrl);
      clear(); // after the sheet closes, so the screen behind it keeps showing the real total
      // Whatever happened in the browser, the next screen shows the real status (set by the webhook).
      router.replace({ pathname: '/checkout/complete', params: { order: res.orderId } });
    } catch (e: unknown) {
      setError(e instanceof CheckoutError ? e.message : 'Payment could not start. Please try again.');
    } finally { setPaying(false); }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Checkout" backLabel="Back to cart" right={<Text style={[ui.muted, { color: colors.inkSubtle }]}>Step 2 of 3</Text>} />

        <Card title="Delivery details" right={!adding && <Pressable onPress={() => setAdding(true)} accessibilityRole="button" hitSlop={8}><Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>+ New</Text></Pressable>}>
          {adding ? (
            <AddressForm onSaved={(id) => { setAdding(false); setAddressId(id); addresses.reload(); }} onCancel={addresses.data.length ? () => setAdding(false) : undefined} />
          ) : addresses.data.map((a) => (
            <Pressable key={a.id} onPress={() => setAddressId(a.id)} accessibilityRole="radio" accessibilityState={{ checked: a.id === addressId }}
              style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 2, borderColor: a.id === addressId ? colors.brandBlue : colors.border }}>
              <Radio on={a.id === addressId} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{a.label ?? a.recipient_name}</Text>
                <Text style={ui.small}>{a.line1}, {a.city}, {a.region}{a.lat === null ? ' · no map pin' : ''}</Text>
              </View>
            </Pressable>
          ))}
        </Card>

        {!adding && addressId && (
          <Card title="Delivery">
            <Text style={[ui.small, { marginTop: -6 }]}>One courier per order, based on where it&apos;s going.</Text>
            {!delivery && !error && <Loading />}
            {delivery && (<>
              {/* Read-only: the zone follows the address (docs/delivery.md); the customer never picks it. */}
              <Segmented label="Delivering to" value={delivery.zone} options={[{ value: 'accra', label: 'Inside Accra' }, { value: 'outside', label: 'Elsewhere in Ghana' }]} />
              {delivery.zone === 'accra' && option && (<>
                <Text style={[ui.body, { fontFamily: fonts.semibold }]}>Courier: Yango <Text style={[ui.body, { color: colors.inkSubtle }]}>· Accra &amp; Greater Accra</Text></Text>
                <OptionCard on label={`Deliver now, ${formatGHS(option.feePesewas)}`} title="Deliver now" sub="Door delivery · large-item vehicle" fee={formatGHS(option.feePesewas)} note={option.estimate} />
                <Text style={ui.small}>Yango is our third-party courier in Accra. Your name, phone and drop-off pin are shared with Yango to deliver this order, and you can track the courier live.</Text>
              </>)}
              {delivery.zone === 'outside' && (<>
                <Text style={[ui.body, { fontFamily: fonts.semibold }]}>Choose your courier</Text>
                {delivery.options.map((o) => (
                  <OptionCard key={o.carrierCode} on={carrier === o.carrierCode} onPress={() => setCarrier(o.carrierCode)} label={`${o.label}, ${formatGHS(o.feePesewas)}`}
                    title={o.label} sub={o.carrierCode === 'speedaf' ? 'Nationwide courier · tracking number' : 'Ghana Post express · tracking number'} fee={formatGHS(o.feePesewas)} note={o.estimate} />
                ))}
                <Text style={ui.small}>Your name, phone and address are shared only with the courier you choose. We&apos;ll send the tracking number by SMS once your order ships.</Text>
              </>)}
              {delivery.staffQuoteNeeded && <Text style={[ui.muted, { backgroundColor: colors.tintYellow, padding: 14, borderRadius: 16 }]}>This order is too large for our couriers to this region. Please call us and we&apos;ll arrange a delivery quote.</Text>}
            </>)}
          </Card>
        )}

        <Card title="Items bill" right={<Pressable onPress={() => router.back()} accessibilityRole="link" hitSlop={8}><Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>Edit cart</Text></Pressable>}>
          {lines.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{l.productName}</Text>
                <Text style={ui.small}>{[l.model, l.colour, `${formatGHS(l.pricePesewas)} each`].filter(Boolean).join(' · ')}</Text>
              </View>
              <Text style={[ui.body, { width: 28, textAlign: 'center' }]}>{l.quantity}</Text>
              <Text style={[ui.body, { fontFamily: fonts.semibold }]}>{formatGHS(l.pricePesewas * l.quantity)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: '#EFE6D6' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Subtotal ({count} item{count === 1 ? '' : 's'})</Text><Text style={ui.body}>{formatGHS(subtotal)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Delivery{carrier ? ` · ${CARRIER_LABELS[carrier]}` : ''}</Text><Text style={ui.body}>{option ? formatGHS(option.feePesewas) : '—'}</Text></View>
          {!!promoCode && (typeof discount === 'number'
            ? <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Promo {promoCode}</Text><Text style={ui.body}>−{formatGHS(discount)}</Text></View>
            : <Text style={ui.small}>{discount === null ? `Promo ${promoCode} doesn't apply to this order. Remove it in your cart.` : `Promo ${promoCode} is checked and taken off when you pay.`}</Text>)}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.ink }}>Total to pay</Text>
            <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.ink }}>{formatGHS(total)}{promoCode && discount === undefined ? '*' : ''}</Text>
          </View>
        </Card>

        {methods.some((m) => m !== 'paystack') && (
          <Card title="How to pay">
            {methods.includes('paystack') && <OptionCard on={method === 'paystack'} onPress={() => setChosen('paystack')} label="Pay now online" title="Pay now online" sub={`Pay with ${paystackChannelsText(paystack.channels)}, through Paystack`} fee="" />}
            {methods.includes('transfer') && <OptionCard on={method === 'transfer'} onPress={() => setChosen('transfer')} label="Send MoMo or bank transfer" title="Send MoMo or bank transfer"
              sub={`We show you where to send it, and hold your order for ${offline?.holdHours} hours. We send your order once we have the money.`} fee="" />}
            {methods.includes('on_delivery') && <OptionCard on={method === 'on_delivery'} onPress={() => setChosen('on_delivery')} label="Pay on delivery" title="Pay on delivery"
              sub="Pay by Mobile Money when your order arrives, before it is handed over. No cash." fee="" />}
          </Card>
        )}

        {/* Paystack's checkout asks how to pay; this just says what's accepted. */}
        {method === 'paystack' && (<>
        <Card title="Pay with">
          {paystack.channels.includes('mobile_money') && <PayRow icon={PhoneIcon} tone={tiles.yellow} title="Mobile Money" sub="MTN MoMo · Telecel Cash · AT Money" />}
          {paystack.channels.includes('card') && <PayRow icon={CardIcon} tone={tiles.blue} title="Debit or credit card" sub="Visa · Mastercard" />}
        </Card>

        <Text style={ui.small}>You&apos;ll confirm this payment in Paystack&apos;s secure checkout.{paystack.channels.includes('mobile_money') ? ' For Mobile Money, approve the prompt on your phone.' : ''}</Text>
        </>)}
        {whatsappUpdates && phone && !adding && (
          <Checkbox checked={whatsapp} onChange={setWhatsapp}>
            <Text style={[ui.body, { fontSize: 14, lineHeight: 20 }]}>Get updates about this order from ToyMigo on WhatsApp, sent to {phone}.</Text>
          </Checkbox>
        )}
        {option && !method && <ErrorText>We can&apos;t take payment for this order right now. Please contact us.</ErrorText>}
        {error && <ErrorText>{error}</ErrorText>}
        <PrimaryButton label={method === 'paystack' ? `Pay ${formatGHS(total)}` : `Place order · ${formatGHS(total)}`} loading={paying} disabled={!option || !method || adding} onPress={pay} />
        {method === 'paystack' && <Text style={[ui.small, { textAlign: 'center' }]}>Payments secured by Paystack</Text>}
      </ScrollView>
    </Screen>
  );
}
