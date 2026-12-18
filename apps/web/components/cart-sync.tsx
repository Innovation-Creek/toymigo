'use client';
import { saveCart, startCartSync } from '@toymigo/api';
import { useEffect } from 'react';
import { useCart } from '@/lib/cart';
import { browserClient } from '@/lib/supabase/browser';

/** Keeps a signed-in customer's cart saved to their account (merged at sign-in). */
export function CartSync() {
  useEffect(() => {
    const client = browserClient();
    let stop: (() => void) | null = null;
    const begin = () => {
      stop ??= startCartSync({
        save: (lines, merge) => saveCart(client, lines, merge),
        get: () => useCart.getState().lines,
        set: (lines) => useCart.setState({ lines }),
        subscribe: (f) => useCart.subscribe((s, prev) => { if (s.lines !== prev.lines) f(); }),
        onError: (e) => console.error('cart sync failed', e.message),
      });
    };
    const end = () => { stop?.(); stop = null; };
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) end();
      else if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') begin();
    });
    return () => { data.subscription.unsubscribe(); end(); };
  }, []);
  return null;
}
