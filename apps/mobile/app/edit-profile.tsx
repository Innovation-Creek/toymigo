import { CHILD_AGE_GROUPS, getProfile, updateProfile, type ChildAgeGroup } from '@toymigo/api';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Avatar, Chip, ErrorText, Loading, PrimaryButton, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const AGE_LABEL: Record<ChildAgeGroup, string> = { '1-2': '1–2 yrs', '3-5': '3–5 yrs', '6-8': '6–8 yrs', '9+': '9+ yrs' };
const field = { ...ui.input, borderColor: colors.border };

export default function EditProfile() {
  const { data: profile, error } = useData(() => getProfile(supabase));
  const [form, setForm] = useState({ fullName: '', email: '', city: '', ages: [] as ChildAgeGroup[] });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => {
    if (profile) setForm({ fullName: profile.full_name ?? '', email: profile.email ?? '', city: profile.city ?? '',
      ages: profile.child_age_groups.filter((g): g is ChildAgeGroup => (CHILD_AGE_GROUPS as readonly string[]).includes(g)) });
  }, [profile]);

  async function save() {
    setSaving(true); setSaveError(null);
    try {
      await updateProfile(supabase, { fullName: form.fullName, email: form.email, city: form.city, childAgeGroups: form.ages });
      router.back();
    } catch { setSaveError('Please check your details. Your name is required and the email must be valid.'); }
    finally { setSaving(false); }
  }
  const toggleAge = (g: ChildAgeGroup) => setForm((f) => ({ ...f, ages: f.ages.includes(g) ? f.ages.filter((x) => x !== g) : [...f.ages, g] }));

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 48 }]} keyboardShouldPersistTaps="handled">
          <ScreenHeader title="My Profile" backLabel="Back to profile" />
          {error && <ErrorText>{error}</ErrorText>}
          {!profile && !error ? <Loading /> : (<>
            <View style={{ alignItems: 'center', gap: 8 }}>
              <View style={{ borderWidth: 4, borderColor: colors.surface, borderRadius: 60 }}><Avatar name={form.fullName || profile?.email} size={104} /></View>
              {profile && <Text style={ui.small}>Member since {new Date(profile.created_at).toLocaleDateString('en-GH', { month: 'long', year: 'numeric' })}</Text>}
            </View>
            <View><Text style={ui.label}>Full name</Text>
              <TextInput value={form.fullName} onChangeText={(t) => setForm({ ...form, fullName: t })} autoComplete="name" accessibilityLabel="Full name" style={field} /></View>
            <View><Text style={ui.label}>Phone number</Text>
              <View style={[field, { justifyContent: 'center', backgroundColor: '#F1EADC' }]}><Text style={[ui.body, { color: colors.inkSubtle }]}>{profile?.phone ?? 'Not added yet'}</Text></View>
              <Text style={[ui.small, { marginTop: 4 }]}>Signing in by phone comes with SMS codes, soon.</Text></View>
            <View><Text style={[ui.label, { marginBottom: 0 }]}>Email</Text><Text style={[ui.small, { marginBottom: 6 }]}>For receipts</Text>
              <TextInput value={form.email} onChangeText={(t) => setForm({ ...form, email: t })} keyboardType="email-address" autoCapitalize="none" autoComplete="email"
                placeholder="you@example.com" placeholderTextColor={colors.inkSubtle} accessibilityLabel="Email for receipts" style={field} /></View>
            <View><Text style={ui.label}>City or town</Text>
              <TextInput value={form.city} onChangeText={(t) => setForm({ ...form, city: t })} placeholder="e.g. Accra" placeholderTextColor={colors.inkSubtle} accessibilityLabel="City or town" style={field} /></View>
            <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 14, gap: 10 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>My little ones <Text style={[ui.small, { fontFamily: fonts.body }]}>· optional</Text></Text>
              <Text style={ui.small}>Pick their age groups and we&apos;ll suggest rides that fit.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {CHILD_AGE_GROUPS.map((g) => <Chip key={g} label={AGE_LABEL[g]} selected={form.ages.includes(g)} onPress={() => toggleAge(g)} />)}
              </View>
            </View>
            {saveError && <ErrorText>{saveError}</ErrorText>}
            <PrimaryButton label="Save changes" loading={saving} disabled={!form.fullName.trim()} onPress={save} />
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
