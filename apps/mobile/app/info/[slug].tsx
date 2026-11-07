import { getPage } from '@toymigo/api';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { ErrorText, Loading } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { ui } from '@/lib/theme';

type Node = { type: string; text?: string; content?: Node[] };
const text = (n: Node): string => n.text ?? (n.content ?? []).map(text).join('');

// CMS page: renders rich_text blocks; other block types are skipped so new ones never crash old builds.
export default function Info() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error } = useData(() => getPage(supabase, slug), [slug]);
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <Loading />;
  const paragraphs = (Array.isArray(data.blocks) ? data.blocks as { type: string; props: { doc?: Node } }[] : [])
    .filter((b) => b.type === 'rich_text' && b.props.doc).flatMap((b) => (b.props.doc?.content ?? []).map(text));
  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { gap: 12, paddingBottom: 48 }]}>
      <Stack.Screen options={{ title: data.title }} />
      {paragraphs.map((p, i) => <Text key={i} style={[ui.body, { lineHeight: 22 }]}>{p}</Text>)}
    </ScrollView>
  );
}
