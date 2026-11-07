'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  async function submit(form: FormData) {
    setError(null);
    const { error: err } = await browserClient().auth.signInWithPassword({
      email: String(form.get('email') ?? ''), password: String(form.get('password') ?? ''),
    });
    if (err) return setError('Email or password is not right.');
    router.replace('/mfa');
  }
  return (
    <main className="mx-auto mt-20 max-w-sm">
      <form action={submit} className="card flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Staff sign in</h1>
        <label className="flex flex-col gap-1 text-sm font-semibold">Email<input name="email" type="email" required autoComplete="username" className="field" /></label>
        <label className="flex flex-col gap-1 text-sm font-semibold">Password<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
        {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
        <button className="btn">Continue</button>
      </form>
    </main>
  );
}
