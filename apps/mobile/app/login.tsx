import { updateProfile } from '@toymigo/api';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BackIcon, MailIcon } from '@/components/icons';
import { Checkbox, CircleButton, ErrorText, PrimaryButton, Screen } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, shadow, ui } from '@/lib/theme';
import logo from '../assets/logo.png';

// Email + password until an SMS provider (OD-1) enables phone codes, the design's primary path.
const field = { ...ui.input, borderColor: colors.border };
const focused = { borderColor: colors.brandBlue, borderWidth: 2 };

function Field({ label, hint, ...props }: React.ComponentProps<typeof TextInput> & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      <Text style={[ui.label, hint ? { marginBottom: 0 } : null]}>{label}</Text>
      {hint && <Text style={[ui.small, { marginBottom: 6 }]}>{hint}</Text>}
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.inkSubtle} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[field, focus && focused]} {...props} />
    </View>
  );
}

const Legal = () => (
  <Text style={[ui.small, { textAlign: 'center', lineHeight: 18 }]}>
    By continuing you agree to the <Text accessibilityRole="link" onPress={() => router.push('/info/terms')} style={{ color: colors.brandBlue, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>Terms</Text> and <Text accessibilityRole="link" onPress={() => router.push('/info/privacy')} style={{ color: colors.brandBlue, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>Privacy Policy</Text> of Direct Source Africa Limited, owner of ToyMigo.
  </Text>
);

export default function Login() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [f, setF] = useState({ email: '', password: '', name: '', city: '' });
  const [agree, setAgree] = useState(false);
  const [offers, setOffers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const ready = !!f.email.trim() && f.password.length >= 8 && (mode === 'signin' || (!!f.name.trim() && agree));

  async function submit() {
    if (!ready || busy) return;
    setBusy(true); setError(null);
    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
      setBusy(false);
      if (err) return setError('Email or password is not right.');
      return leave();
    }
    const { data, error: err } = await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { full_name: f.name.trim() } } });
    if (err) { setBusy(false); return setError(err.message); }
    // City and the offers choice live on the profile, which exists once the account is signed in.
    // Non-fatal if it fails: both can be set later in My Profile and Settings.
    if (data.session) await updateProfile(supabase, { city: f.city, marketingOptIn: offers }).catch(() => undefined);
    setBusy(false);
    if (!data.session) return setError('Check your email to confirm your account, then log in.');
    leave();
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 32, flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
          {mode === 'signin' ? (<>
            <View style={{ alignItems: 'center', gap: 14, paddingTop: 24 }}>
              <View style={[shadow, { width: 104, height: 104, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }]}>
                <Image source={logo} accessibilityIgnoresInvertColors style={{ width: 92, height: 92, borderRadius: 24 }} />
              </View>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 30, color: colors.brandBlue, textAlign: 'center' }}>Welcome to <Text style={{ color: colors.brandOrange }}>ToyMigo</Text></Text>
              <Text style={[ui.body, { color: colors.inkMuted, textAlign: 'center', lineHeight: 22 }]}>Log in or create an account with your email.</Text>
            </View>
            <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"
              placeholder="you@example.com" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
            <Field ref={passwordRef} label="Password" value={f.password} onChangeText={set('password')} secureTextEntry autoComplete="current-password" textContentType="password"
              returnKeyType="go" onSubmitEditing={submit} />
            {error && <ErrorText>{error}</ErrorText>}
            <PrimaryButton label="Continue" arrow loading={busy} disabled={!ready} onPress={submit} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /><Text style={ui.small}>or</Text><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            </View>
            <Pressable onPress={() => { setMode('signup'); setError(null); }} accessibilityRole="button"
              style={{ height: 56, borderRadius: 28, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <MailIcon color={colors.ink} size={20} /><Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>Create an account with email</Text>
            </Pressable>
            <Pressable onPress={() => router.replace('/(tabs)')} accessibilityRole="link" style={{ alignItems: 'center', padding: 8 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.brandBlue, textDecorationLine: 'underline' }}>Browse as a guest</Text>
            </Pressable>
            <View style={{ marginTop: 'auto' }}><Legal /></View>
          </>) : (<>
            <CircleButton label="Back to log in" onPress={() => { setMode('signin'); setError(null); }}><BackIcon color={colors.ink} size={20} /></CircleButton>
            <View style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 30, color: colors.brandBlue }}>Almost there!</Text>
              <Text style={[ui.body, { color: colors.inkMuted, lineHeight: 22 }]}>Tell us a little about you so we can send receipts and book your deliveries.</Text>
            </View>
            <Field label="Full name" value={f.name} onChangeText={set('name')} autoComplete="name" placeholder="e.g. Ama Mensah" />
            <Field label="Email" hint="For your login and receipts" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" />
            <Field label="Password" hint="At least 8 characters" value={f.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
            <Field label="City or town" value={f.city} onChangeText={set('city')} placeholder="e.g. Accra" />
            <Checkbox checked={agree} onChange={setAgree}>
              <Text style={[ui.body, { fontSize: 14, lineHeight: 20 }]}>I agree to the <Text onPress={() => router.push('/info/terms')} style={{ color: colors.brandBlue, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>Terms</Text> and <Text onPress={() => router.push('/info/privacy')} style={{ color: colors.brandBlue, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>Privacy Policy</Text>, including sharing my delivery details with the courier for my order (Yango in Accra, or Speedaf or EMS Ghana Post elsewhere).</Text>
            </Checkbox>
            <Checkbox checked={offers} onChange={setOffers}>
              <Text style={[ui.body, { fontSize: 14, lineHeight: 20 }]}>Send me new arrivals and offers (you can stop any time).</Text>
            </Checkbox>
            {error && <ErrorText>{error}</ErrorText>}
            <View style={{ marginTop: 'auto' }}><PrimaryButton label="Create account & start shopping" loading={busy} disabled={!ready} onPress={submit} /></View>
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
