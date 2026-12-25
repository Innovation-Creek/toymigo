'use client';
import { PASSWORD_MIN, resetPassword, sendResetCode } from '@toymigo/api';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

const input = 'h-12 rounded-2xl border border-border px-4';

/** Forgot password: email a code, then trade it for a new password. */
export function ResetForm({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (sent) {
        await resetPassword(browserClient(), { email, code, password });
        return onDone();
      }
      await sendResetCode(browserClient(), email);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-3 rounded-[24px] bg-surface p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Reset your password</h2>
      <p role="status" className="text-sm text-ink-subtle">
        {sent ? `If ${email.trim()} has an account, we have emailed it a code. It can take a few minutes; check your spam folder too.` : 'We will email you a code to choose a new password.'}
      </p>
      {sent ? (<>
        <label htmlFor="code" className="text-sm font-semibold">Code from the email</label>
        <input id="code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required className={input} />
        <label htmlFor="new-password" className="text-sm font-semibold">New password (at least {PASSWORD_MIN} characters)</label>
        <input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={PASSWORD_MIN} autoComplete="new-password" required className={input} />
      </>) : (<>
        <label htmlFor="reset-email" className="text-sm font-semibold">Email</label>
        <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className={input} />
      </>)}
      {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
      <button disabled={busy} className="mt-2 h-14 rounded-full bg-accent font-semibold disabled:opacity-60">{sent ? 'Save password and log in' : 'Email me a code'}</button>
      {sent && <button type="button" onClick={() => { setSent(false); setCode(''); setError(null); }} className="text-sm font-semibold text-brand-blue">Request a new code</button>}
      <button type="button" onClick={onBack} className="text-sm font-semibold text-brand-blue">Back to log in</button>
    </form>
  );
}
