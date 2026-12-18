import { getMyReview, postReview, ReviewError, reviewSummary } from '@toymigo/api';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { PrimaryButton } from '@/components/ui';
import { useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

type Review = { rating: number; body: string | null; created_at: string };

const Stars = ({ n }: { n: number }) => (
  <Text accessibilityLabel={`${n} out of 5`} style={{ color: colors.brandOrange, fontSize: 14 }}>{'★'.repeat(n)}<Text style={{ color: colors.border }}>{'★'.repeat(5 - n)}</Text></Text>
);

/** Approved reviews, plus a form for customers who bought this ride-on (RLS checks the purchase). */
export function Reviews({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const userId = useSession()?.user.id;
  const summary = reviewSummary(reviews);
  const [mine, setMine] = useState<{ rating: number; status: string } | null>(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    getMyReview(supabase, productId).then(setMine).catch((e: unknown) => console.warn('could not load your review', e instanceof Error ? e.message : e));
  }, [userId, productId]);

  const send = () => {
    setBusy(true);
    setMessage(null);
    postReview(supabase, { productId, rating, body })
      .then(() => setMine({ rating, status: 'pending' }))
      .catch((e: unknown) => setMessage(e instanceof ReviewError ? e.message : 'Choose a star rating from 1 to 5.'))
      .finally(() => setBusy(false));
  };

  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>
        Reviews{summary.average !== null ? `  ${summary.average}/5 · ${summary.count}` : ''}
      </Text>
      {reviews.length === 0 && <Text style={ui.muted}>No reviews yet.</Text>}
      {reviews.map((r, i) => (
        <View key={i} style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 12, gap: 4 }}>
          <Text style={ui.small}><Stars n={r.rating} />  Verified buyer · {new Date(r.created_at).toLocaleDateString('en-GH')}</Text>
          {r.body ? <Text style={ui.body}>{r.body}</Text> : null}
        </View>
      ))}
      {userId && mine && (
        <Text style={ui.muted}>You rated this {mine.rating} out of 5{mine.status === 'pending' ? '. It shows here once we have checked it.' : '.'}</Text>
      )}
      {userId && !mine && (
        <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 12, gap: 8 }}>
          <Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>Bought this? Rate it</Text>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 4 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: rating === n }} accessibilityLabel={`${n} star${n === 1 ? '' : 's'}`}
                onPress={() => setRating(n)} hitSlop={6} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 28, color: n <= rating ? colors.brandOrange : colors.border }}>★</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={body} onChangeText={setBody} maxLength={2000} multiline placeholder="Your review (optional)" accessibilityLabel="Your review"
            style={[ui.body, { minHeight: 70, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 10, textAlignVertical: 'top' }]} />
          {message && <Text accessibilityRole="alert" style={{ color: colors.brandOrangeText }}>{message}</Text>}
          <PrimaryButton label={busy ? 'Sending…' : 'Send review'} disabled={busy || rating === 0} onPress={send} />
        </View>
      )}
    </View>
  );
}
