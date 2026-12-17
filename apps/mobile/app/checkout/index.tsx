import { CheckoutError, createAddress, createCheckout, getDeliveryOptions, listAddresses, toE164Ghana } from '@toymigo/api';
import { formatGHS, GHANA_REGIONS, type CarrierCode, type DeliveryOptionsResponse } from '@toymigo/core';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ErrorText, Loading, PrimaryButton } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData, useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { useCartLines } from '@/lib/use-cart-lines';
import { colors, fonts, ui } from '@/lib/theme';

function AddressForm({ onSaved }: { onSaved: () => void }) {
  const [f, setF] = useState({ name: '', phone: '', line1: '', city: '', region: 'Greater Accra' as (typeof GHANA_REGIONS)[number], gps: '' });
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  async function locate() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return setError('Location is off. You can still save the address.');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    setPin({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) });
  }
  async function save() {
    setError(null);
    try {
      await createAddress(supabase, { recipientName: f.name, recipientPhone: toE164Ghana(f.phone), line1: f.line1, city: f.city, region: f.region, ...(f.gps ? { ghanapostGps: f.gps } : {}), ...(pin ?? {}) });
      onSaved();
    } catch { setError('Please check the address details.'); }
  }
  const input = (label: string, k: keyof typeof f, extra: object = {}) => (
    <View><Text style={ui.label}>{label}</Text><TextInput value={f[k]} onChangeText={set(k)} accessibilityLabel={label} style={ui.input} {...extra} /></View>
  );
  return (
    <View style={[ui.card, { gap: 10 }]}>
      {input('Full name', 'name', { autoComplete: 'name' })}
      {input('Phone', 'phone', { keyboardType: 'phone-pad', placeholder: '024 123 4567' })}
      {input('Delivery address', 'line1')}
      {input('City / Town', 'city')}
      <Text style={ui.label}>Region</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {GHANA_REGIONS.map((r) => <Pressable key={r} onPress={() => setF({ ...f, region: r })} accessibilityRole="radio" accessibilityState={{ checked: f.region === r }} style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: f.region === r ? colors.accent : colors.cream }}><Text style={ui.small}>{r}</Text></Pressable>)}
      </ScrollView>
      {input('GhanaPost GPS', 'gps', { autoCapitalize: 'characters', placeholder: 'GA-123-4567' })}
      <Pressable onPress={locate} accessibilityRole="button" style={[ui.secondary, { borderColor: colors.brandBlue }]}><Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>{pin ? `Pinned ${pin.lat}, ${pin.lng}` : 'Pin exact drop-off on map'}</Text></Pressable>
      {error && <ErrorText>{error}</ErrorText>}
      <PrimaryButton label="Save address" onPress={save} disabled={!f.name || !f.phone || !f.line1 || !f.city} />
    </View>
  );
}

export default function Checkout() {
  const session = useSession();
  const { lines } = useCartLines();
  const { promoCode, clear } = useCart();
  const addresses = useData(async () => (session ? listAddresses(supabase) : []), [session?.user.id]);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryOptionsResponse | null>(null);
  const [carrier, setCarrier] = useState<CarrierCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => { if (session === null) router.replace('/login'); }, [session]);
  useEffect(() => { if (!addressId && addresses.data?.[0]) setAddressId(addresses.data[0].id); }, [addresses.data, addressId]);
  const items = (lines ?? []).map((l) => ({ variantId: l.id, quantity: l.quantity }));
  const key = JSON.stringify(items);
  useEffect(() => {
    const parsed = JSON.parse(key) as typeof items;
    if (!addressId || parsed.length === 0) return;
    let live = true;
    setDelivery(null); setCarrier(null); setError(null);
    getDeliveryOptions(supabase, { items: parsed, addressId })
      .then((d) => { if (live) { setDelivery(d); setCarrier(d.zone === 'accra' ? d.options[0]?.carrierCode ?? null : null); } })
      .catch((e) => live && setError(e instanceof CheckoutError ? e.message : 'Could not load delivery options.'));
    return () => { live = false; };
  }, [addressId, key]);

  if (!lines || !addresses.data) return <Loading />;
  const subtotal = lines.reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  const option = delivery?.options.find((o) => o.carrierCode === carrier);

  async function pay() {
    if (!addressId || !carrier) return;
    setPaying(true); setError(null);
    try {
      const returnUrl = Linking.createURL('checkout/complete');
      const res = await createCheckout(supabase, { items, addressId, carrierCode: carrier, channel: 'mobile', returnUrl, ...(promoCode ? { promoCode } : {}) });
      if (Platform.OS === 'web') { clear(); window.location.assign(res.authorizationUrl); return; }
      await WebBrowser.openAuthSessionAsync(res.authorizationUrl, returnUrl);
      clear(); // after the sheet closes, so the screen behind it keeps showing the real total
      // Whatever happened in the browser, the order screen shows the real status (set by the webhook).
      router.replace(`/order/${res.orderId}`);
    } catch (e) {
      setError(e instanceof CheckoutError ? e.message : 'Payment could not start. Please try again.');
    } finally { setPaying(false); }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={ui.h2}>Delivery details</Text>
      {addresses.data.map((a) => (
        <Pressable key={a.id} onPress={() => setAddressId(a.id)} accessibilityRole="radio" accessibilityState={{ checked: a.id === addressId }}
          style={[ui.card, { borderWidth: 2, borderColor: a.id === addressId ? colors.brandBlue : 'transparent' }]}>
          <Text style={{ fontFamily: fonts.semibold }}>{a.label ?? a.recipient_name}</Text>
          <Text style={ui.small}>{a.line1}, {a.city}, {a.region}{a.lat === null ? ' · no map pin' : ''}</Text>
        </Pressable>
      ))}
      {adding ? <AddressForm onSaved={() => { setAdding(false); addresses.reload(); }} />
        : <Pressable onPress={() => setAdding(true)} accessibilityRole="button"><Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>+ Add a new address</Text></Pressable>}

      <Text accessibilityRole="header" style={ui.h2}>Delivery</Text>
      <Text style={ui.small}>One courier per order, based on where it&apos;s going.</Text>
      {addressId && !delivery && !error && <Loading />}
      {delivery?.zone === 'accra' && option && (
        <View style={[ui.card, { borderWidth: 2, borderColor: colors.brandBlue, gap: 4 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.semibold }}>Yango · Accra same-day</Text><Text style={{ fontFamily: fonts.bold }}>{formatGHS(option.feePesewas)}</Text></View>
          <Text style={ui.small}>Your name, phone and drop-off pin are shared with Yango to deliver this order, and you can track the courier live.</Text>
        </View>
      )}
      {delivery?.zone === 'outside' && delivery.options.map((o) => (
        <Pressable key={o.carrierCode} onPress={() => setCarrier(o.carrierCode)} accessibilityRole="radio" accessibilityState={{ checked: carrier === o.carrierCode }}
          style={[ui.card, { flexDirection: 'row', justifyContent: 'space-between', borderWidth: 2, borderColor: carrier === o.carrierCode ? colors.brandBlue : 'transparent' }]}>
          <View><Text style={{ fontFamily: fonts.semibold }}>{o.label}</Text><Text style={ui.small}>Tracking number by SMS · {o.estimate}</Text></View>
          <Text style={{ fontFamily: fonts.bold }}>{formatGHS(o.feePesewas)}</Text>
        </Pressable>
      ))}
      {delivery?.staffQuoteNeeded && <Text style={[ui.muted, { backgroundColor: colors.tintYellow, padding: 14, borderRadius: 16 }]}>This order is too large for our couriers to this region. Please call us and we&apos;ll arrange a delivery quote.</Text>}

      <View style={[ui.card, { gap: 6 }]}>
        <Text style={ui.h2}>Items bill</Text>
        {lines.map((l) => <View key={l.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={[ui.body, { flex: 1 }]}>{l.productName} × {l.quantity}</Text><Text style={ui.body}>{formatGHS(l.pricePesewas * l.quantity)}</Text></View>)}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Delivery{option ? ` · ${option.label}` : ''}</Text><Text style={ui.muted}>{option ? formatGHS(option.feePesewas) : '—'}</Text></View>
        {!!promoCode && <Text style={ui.small}>Promo {promoCode} is applied at payment.</Text>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.bold, fontSize: 17 }}>Total to pay</Text><Text style={{ fontFamily: fonts.bold, fontSize: 17 }}>{formatGHS(subtotal + (option?.feePesewas ?? 0))}{promoCode ? '*' : ''}</Text></View>
      </View>
      <Text style={ui.small}>You&apos;ll confirm this payment in Paystack&apos;s secure checkout. For Mobile Money, approve the prompt on your phone.</Text>
      {error && <ErrorText>{error}</ErrorText>}
      <PrimaryButton label={`Pay ${formatGHS(subtotal + (option?.feePesewas ?? 0))}`} loading={paying} disabled={!option} onPress={pay} />
      <Text style={[ui.small, { textAlign: 'center' }]}>Payments secured by Paystack</Text>
    </ScrollView>
  );
}
