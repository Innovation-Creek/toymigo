import { listWishlist, setWishlisted } from '@toymigo/api';
import { router } from 'expo-router';
import { useData, useSession } from './hooks';
import { supabase } from './supabase';

/** Saved product IDs for the signed-in customer, with a toggle that sends guests to log in. */
export function useWishlist() {
  const session = useSession();
  const ids = useData(async (): Promise<string[]> => (session ? listWishlist(supabase) : []), [session?.user.id]);
  async function toggle(productId: string) {
    if (!session) return router.push('/login');
    // On failure the reload snaps the heart back to what the server has, which is the visible signal.
    try { await setWishlisted(supabase, productId, !ids.data?.includes(productId)); } catch { /* shown by the reload */ }
    ids.reload();
  }
  return { ids: ids.data ?? [], has: (id: string) => !!ids.data?.includes(id), toggle, session };
}
