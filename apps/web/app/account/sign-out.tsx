'use client';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';

export function SignOut() {
  const router = useRouter();
  return (
    <button type="button" className="h-11 rounded-full border border-border-strong px-4 text-sm font-semibold"
      onClick={async () => { await browserClient().auth.signOut(); router.replace('/'); router.refresh(); }}>
      Log out
    </button>
  );
}
