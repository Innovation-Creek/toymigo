import { getPage, getPublicSettings, toContacts } from '@toymigo/api';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView } from 'react-native';
import { PageBody } from '@/components/page-body';
import { ErrorText, Loading, PrimaryButton, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/lib/use-order';
import { ui } from '@/lib/theme';

export default function Info() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error } = useData(() => getPage(supabase, slug), [slug]);
  // Help also offers a WhatsApp chat with the support number; a failed lookup just hides the button.
  const { data: whatsappUrl } = useData(async () => (slug === 'help' ? toContacts(await getPublicSettings(supabase)).whatsappUrl : null), [slug]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
        <ScreenHeader title={data?.title ?? ' '} subtitle={data?.updated_at ? `Last updated ${formatDate(data.updated_at)}` : undefined} />
        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data && <PageBody blocks={data.blocks} introTint={slug === 'privacy' ? '#E3ECF9' : undefined} />}
        {data && slug === 'help' && <PrimaryButton label="Ask ToyMigo, our shopping assistant" variant="blue" onPress={() => router.push('/assistant')} />}
        {data && whatsappUrl && <PrimaryButton label="Chat with us on WhatsApp" onPress={() => void Linking.openURL(whatsappUrl)} />}
      </ScrollView>
    </Screen>
  );
}
