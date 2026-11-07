'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

// Email + password for now. Phone OTP turns on once the SMS gateway is chosen (OD-1).
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const supabase = browserClient();
    const { error: err } = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: String(form.get('name') ?? '') } } });
    setBusy(false);
    if (err) return setError(mode === 'signin' ? 'Email or password is not right.' : err.message);
    router.replace(next);
    router.refresh();
  }

  return (
    <form action={submit} className="flex flex-col gap-3 rounded-[24px] bg-surface p-6 shadow-sm">
      {mode === 'signup' && (<><label htmlFor="name" className="text-sm font-semibold">Full name</label>
        <input id="name" name="name" autoComplete="name" required className="h-12 rounded-2xl border border-border px-4" /></>)}
      <label htmlFor="email" className="text-sm font-semibold">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required className="h-12 rounded-2xl border border-border px-4" />
      <label htmlFor="password" className="text-sm font-semibold">Password</label>
      <input id="password" name="password" type="password" minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required className="h-12 rounded-2xl border border-border px-4" />
      {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
      <button disabled={busy} className="mt-2 h-14 rounded-full bg-accent font-semibold disabled:opacity-60">{mode === 'signin' ? 'Log in' : 'Create account'}</button>
      <button type="button" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="text-sm font-semibold text-brand-blue">
        {mode === 'signin' ? 'New here? Create an account' : 'Have an account? Log in'}
      </button>
      <p className="text-center text-xs text-ink-subtle">By continuing you agree to the <Link href="/info/terms" className="underline">Terms</Link> and <Link href="/info/privacy" className="underline">Privacy Policy</Link> of Direct Source Africa Limited.</p>
    </form>
  );
}
