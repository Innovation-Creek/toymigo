import { askAssistant, CheckoutError } from '@toymigo/api';
import { appPathForLink, replyParts, type AssistantTurn } from '@toymigo/core';
import { router, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { ErrorText, PrimaryButton, Screen, ScreenHeader } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const GREETING = 'Hi! I can help you choose a ride-on, check prices, stock and delivery, or find your order. What would you like to know?';

/** Links to ToyMigo pages open the matching app screen; other links stay as text. */
function Reply({ text }: { text: string }) {
  return (
    <Text style={ui.body}>
      {replyParts(text).map((p, i) => {
        const route = p.href ? appPathForLink(new URL(p.href).pathname) : null;
        return route
          ? <Text key={i} accessibilityRole="link" onPress={() => router.push(route as Href)} style={{ color: colors.brandBlue, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>{new URL(p.href ?? '').pathname}</Text>
          : <Text key={i}>{p.text}</Text>;
      })}
    </Text>
  );
}

/** Shopping assistant (AD-24). The chat lives only on this screen; nothing is stored. */
export default function Assistant() {
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  async function send() {
    const question = draft.trim().slice(0, 1000);
    if (!question || busy) return;
    const asked: AssistantTurn[] = [...turns, { role: 'user', content: question }];
    setTurns(asked);
    setDraft('');
    setError(null);
    setBusy(true);
    try {
      // Up to 20 turns: an odd-length tail of an alternating list starts with the customer.
      const reply = await askAssistant(supabase, asked.slice(-19));
      setTurns([...asked, { role: 'assistant', content: reply }]);
    } catch (e) {
      // Take the question back so the conversation still alternates, and let them try again.
      setTurns(turns);
      setDraft(question);
      setError(e instanceof CheckoutError ? e.message : 'Sorry, something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const bubble = (mine: boolean) => ({
    alignSelf: mine ? 'flex-end' as const : 'flex-start' as const, maxWidth: '85%' as const, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: mine ? colors.brandBlue : colors.surface,
  });

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={ui.pad}><ScreenHeader title="Ask ToyMigo" subtitle="Ride-ons, prices, delivery and your orders" /></View>
        <ScrollView ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={[ui.pad, { gap: 10, paddingBottom: 16 }]} accessibilityLiveRegion="polite">
          <View style={bubble(false)}><Text style={ui.body}>{GREETING}</Text></View>
          {turns.map((t, i) => (
            <View key={i} style={bubble(t.role === 'user')}>
              {t.role === 'user' ? <Text style={[ui.body, { color: '#FFFFFF' }]}>{t.content}</Text> : <Reply text={t.content} />}
            </View>
          ))}
          {busy && <Text style={ui.small}>Checking…</Text>}
          {error && <ErrorText>{error}</ErrorText>}
        </ScrollView>
        <View style={[ui.pad, { gap: 8, paddingBottom: 16 }]}>
          <TextInput value={draft} onChangeText={setDraft} maxLength={1000} multiline placeholder="e.g. Which ride-on suits a 3-year-old?"
            placeholderTextColor={colors.inkSubtle} accessibilityLabel="Your question" style={[ui.input, { height: 72, paddingTop: 12, textAlignVertical: 'top' }]} />
          <PrimaryButton label="Send" variant="blue" onPress={() => void send()} disabled={busy || !draft.trim()} loading={busy} />
          <Text style={ui.small}>Answers come from an AI assistant and our catalogue. Please don&apos;t share card numbers or PINs.</Text>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
