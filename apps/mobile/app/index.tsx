import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { usePrefs } from '@/lib/cart';

export default function Index() {
  const onboarded = usePrefs((s) => s.onboarded);
  const [hydrated, setHydrated] = useState(usePrefs.persist.hasHydrated());
  useEffect(() => usePrefs.persist.onFinishHydration(() => setHydrated(true)), []);
  if (!hydrated) return null;
  return <Redirect href={onboarded ? '/(tabs)' : '/onboarding'} />;
}
