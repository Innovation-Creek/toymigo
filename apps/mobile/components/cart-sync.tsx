import { saveCart, startCartSync } from '@toymigo/api';
import { useEffect } from 'react';
import { useCart } from '@/lib/cart';
import { useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';

/** Keeps a signed-in customer's cart saved to their account (merged at sign-in). */
export function CartSync() {
  const userId = useSession()?.user.id;
  useEffect(() => {
    if (!userId) return;
    let stop: (() => void) | null = null;
    // The device cart loads from AsyncStorage asynchronously; merge only once it has.
    const begin = () => {
      stop = startCartSync({
        save: (lines, merge) => saveCart(supabase, lines, merge),
        get: () => useCart.getState().lines,
        set: (lines) => useCart.setState({ lines }),
        subscribe: (f) => useCart.subscribe((s, prev) => { if (s.lines !== prev.lines) f(); }),
        onError: (e) => console.warn('cart sync failed', e.message),
      });
    };
    const unhydrated = useCart.persist.hasHydrated() ? (begin(), undefined) : useCart.persist.onFinishHydration(begin);
    return () => { unhydrated?.(); stop?.(); };
  }, [userId]);
  return null;
}
