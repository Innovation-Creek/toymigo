import { createAddress, toE164Ghana } from '@toymigo/api';
import { GHANA_REGIONS } from '@toymigo/core';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { PinIcon } from '@/components/icons';
import { ErrorText, PrimaryButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const field = { ...ui.input, backgroundColor: '#F7F0E2', borderColor: '#EADFCB' };

/** New delivery address: recipient, phone, address or GhanaPost GPS, city, region and an optional map pin. */
export function AddressForm({ onSaved, onCancel }: { onSaved: (id: string) => void; onCancel?: () => void }) {
  const [f, setF] = useState({ name: '', phone: '', line1: '', city: '', region: 'Greater Accra' as (typeof GHANA_REGIONS)[number], gps: '' });
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  async function locate() {
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setError('Location is off. You can still save the address.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setPin({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) });
    } catch { setError('Could not get your location. You can still save the address.'); }
  }
  async function save() {
    setError(null); setBusy(true);
    try {
      const { id } = await createAddress(supabase, { recipientName: f.name, recipientPhone: toE164Ghana(f.phone), line1: f.line1, city: f.city, region: f.region, ...(f.gps ? { ghanapostGps: f.gps } : {}), ...(pin ?? {}) });
      onSaved(id);
    } catch { setError('Please check the address details.'); } finally { setBusy(false); }
  }
  const input = (label: string, k: keyof typeof f, extra: object = {}) => (
    <View style={{ flex: 1 }}><Text style={[ui.small, { marginBottom: 6 }]}>{label}</Text><TextInput value={f[k]} onChangeText={set(k)} accessibilityLabel={label} placeholderTextColor={colors.inkSubtle} style={field} {...extra} /></View>
  );
  return (
    <View style={{ gap: 12 }}>
      {input('Full name', 'name', { autoComplete: 'name', placeholder: 'e.g. Ama Mensah' })}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {input('Phone', 'phone', { keyboardType: 'phone-pad', placeholder: '0XX XXX XXXX', autoComplete: 'tel' })}
        {input('City / Town', 'city', { placeholder: 'e.g. Accra' })}
      </View>
      {input('Delivery address', 'line1', { placeholder: 'House number, street, landmark' })}
      {input('GhanaPost GPS (optional)', 'gps', { autoCapitalize: 'characters', placeholder: 'e.g. GA-123-4567' })}
      <Text style={ui.small}>Region</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {GHANA_REGIONS.map((r) => (
          <Pressable key={r} onPress={() => setF({ ...f, region: r })} accessibilityRole="radio" accessibilityState={{ checked: f.region === r }}
            style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, justifyContent: 'center', backgroundColor: f.region === r ? colors.accent : colors.cream }}>
            <Text style={[ui.small, { color: colors.ink }]}>{r}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Pressable onPress={locate} accessibilityRole="button"
        style={{ height: 48, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.brandBlue, backgroundColor: '#EEF4FD', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <PinIcon color={colors.brandBlue} size={18} />
        <Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>{pin ? `Pinned ${pin.lat}, ${pin.lng}` : 'Pin exact drop-off on map'}</Text>
      </Pressable>
      {error && <ErrorText>{error}</ErrorText>}
      <PrimaryButton label="Save address" loading={busy} onPress={save} disabled={!f.name || !f.phone || !f.line1 || !f.city} />
      {onCancel && <Pressable onPress={onCancel} accessibilityRole="button" style={{ alignItems: 'center', padding: 8 }}><Text style={{ fontFamily: fonts.semibold, color: colors.inkSubtle }}>Cancel</Text></Pressable>}
    </View>
  );
}
