import { getPage } from '@toymigo/api';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { PageBody } from '@/components/page-body';
import { ErrorText, Loading, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/lib/use-order';
import { ui } from '@/lib/theme';

export default function Info() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error } = useData(() => getPage(supabase, slug), [slug]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
        <ScreenHeader title={data?.title ?? ' '} subtitle={data?.updated_at ? `Last updated ${formatDate(data.updated_at)}` : undefined} />
        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data && <PageBody blocks={data.blocks} introTint={slug === 'privacy' ? '#E3ECF9' : undefined} />}
      </ScrollView>
    </Screen>
  );
}
