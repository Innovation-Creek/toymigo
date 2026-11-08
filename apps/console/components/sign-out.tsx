'use client';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase/browser';

export function SignOut() {
  const router = useRouter();
  return <button type="button" className="btn btn-secondary" onClick={async () => { await browserClient().auth.signOut(); router.replace('/login'); }}>Log out</button>;
}
