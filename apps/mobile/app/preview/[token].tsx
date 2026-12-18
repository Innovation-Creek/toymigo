import { getPagePreview } from '@toymigo/api';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { PageBody } from '@/components/page-body';
import { ErrorText, Loading, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, ui } from '@/lib/theme';

/** Staff preview of a saved draft (toymigo://preview/<token>, from the console). Never cached. */
export default function Preview() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data: page, error, loading } = useData(() => getPagePreview(supabase, token ?? ''), [token]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
        <ScreenHeader title={page?.title ?? 'Preview'} />
        {error && <ErrorText>{error}</ErrorText>}
        {loading && <Loading />}
        {!loading && !error && !page && (
          <ErrorText>This preview link has expired or is not valid. Open a new one from the console.</ErrorText>
        )}
        {page && (
          <>
            <View accessibilityRole="alert" style={{ backgroundColor: colors.tintYellow, borderRadius: 14, padding: 12 }}>
              <Text style={ui.body}>Preview of a {page.status} page. Customers see only what is published.</Text>
            </View>
            <PageBody blocks={page.blocks} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
