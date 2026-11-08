import type { Session } from '@supabase/supabase-js';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

/** Loads data when the screen gains focus; `reload` refetches. */
export function useData<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const loadRef = useRef(load);
  loadRef.current = load;
  const run = useCallback(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    loadRef.current()
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch(() => live && setState((s) => ({ ...s, error: 'Could not load. Check your connection and try again.', loading: false })));
    return () => { live = false; };
  }, deps);
  useFocusEffect(run);
  return { ...state, reload: run };
}

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session; // undefined while loading
}
