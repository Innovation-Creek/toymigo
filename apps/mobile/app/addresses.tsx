import { listAddresses } from '@toymigo/api';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { AddressForm } from '@/components/address-form';
import { PinIcon } from '@/components/icons';
import { ErrorText, IconTile, Loading, PrimaryButton, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, tiles, ui } from '@/lib/theme';

export default function Addresses() {
  const { data, error, reload } = useData(() => listAddresses(supabase));
  const [adding, setAdding] = useState(false);
  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 12, paddingBottom: 48 }]} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Delivery addresses" subtitle="Saved addresses & map pins" />
        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data?.length === 0 && !adding && <Text style={ui.muted}>No saved addresses yet. Add one for faster checkout.</Text>}
        {data?.map((a) => (
          <View key={a.id} style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 14, flexDirection: 'row', gap: 12 }}>
            <IconTile tone={tiles.peach}>{(c) => <PinIcon color={c} size={20} />}</IconTile>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{a.label ?? a.recipient_name}</Text>
              <Text style={ui.small}>{a.line1}, {a.city}, {a.region}</Text>
              <Text style={ui.small}>{[a.recipient_name, a.ghanapost_gps, a.lat === null ? 'No map pin' : 'Map pin saved'].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
        ))}
        {adding ? (
          <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16 }}>
            <AddressForm onSaved={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />
          </View>
        ) : data && <PrimaryButton label="Add a new address" variant="outline" onPress={() => setAdding(true)} />}
      </ScrollView>
    </Screen>
  );
}
