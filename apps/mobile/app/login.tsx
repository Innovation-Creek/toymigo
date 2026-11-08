import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ErrorText, PrimaryButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

// Email + password until the SMS gateway (OD-1) enables phone OTP, the design's primary path.
export default function Login() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setError(null);
    const { error: err } = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } });
    setBusy(false);
    if (err) return setError(mode === 'signin' ? 'Email or password is not right.' : err.message);
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingVertical: 24 }]} keyboardShouldPersistTaps="handled">
        <Text style={[ui.h1, { fontSize: 30, textAlign: 'center' }]}>Welcome to <Text style={{ color: colors.brandOrange }}>ToyMigo</Text></Text>
        {mode === 'signup' && (<View><Text style={ui.label}>Full name</Text><TextInput value={name} onChangeText={setName} autoComplete="name" accessibilityLabel="Full name" style={ui.input} /></View>)}
        <View><Text style={ui.label}>Email</Text><TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Email" style={ui.input} /></View>
        <View><Text style={ui.label}>Password</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} accessibilityLabel="Password" style={ui.input} /></View>
        {error && <ErrorText>{error}</ErrorText>}
        <PrimaryButton label={mode === 'signin' ? 'Log in' : 'Create account'} loading={busy} disabled={!email || password.length < 8} onPress={submit} />
        <Pressable accessibilityRole="button" onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')} style={{ padding: 10, alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>{mode === 'signin' ? 'New here? Create an account' : 'Have an account? Log in'}</Text>
        </Pressable>
        <Text style={[ui.small, { textAlign: 'center' }]}>By continuing you agree to the Terms and Privacy Policy of Direct Source Africa Limited, owner of ToyMigo.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
