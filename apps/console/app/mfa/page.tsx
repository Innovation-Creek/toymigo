'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

// Staff must pass TOTP every session (aal2). First visit enrols an authenticator app.
export default function Mfa() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [enrol, setEnrol] = useState<{ qr: string; secret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = browserClient();
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace('/login');
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp.find((f) => f.status === 'verified');
      if (verified) return setFactorId(verified.id);
      // Drop half-finished enrolments so a fresh QR can be issued.
      for (const f of data?.all ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: created, error: err } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'ToyMigo console' });
      if (err || !created) return setError('Could not start MFA setup.');
      setFactorId(created.id);
      setEnrol({ qr: created.totp.qr_code, secret: created.totp.secret });
    })();
  }, [router]);

  async function verify(form: FormData) {
    if (!factorId) return;
    setError(null);
    const { error: err } = await browserClient().auth.mfa.challengeAndVerify({ factorId, code: String(form.get('code') ?? '').trim() });
    if (err) return setError('That code did not work. Check the time on your phone and try again.');
    router.replace('/');
    router.refresh();
  }

  return (
    <main className="mx-auto mt-20 max-w-sm">
      <form action={verify} className="card flex flex-col gap-3">
        <h1 className="text-2xl font-bold">{enrol ? 'Set up two-step sign-in' : 'Enter your code'}</h1>
        {enrol && (<>
          <p className="text-sm text-ink-muted">Scan with Google Authenticator, Microsoft Authenticator or 1Password, then enter the 6-digit code.</p>
          <img src={enrol.qr} alt="QR code for your authenticator app" width={200} height={200} className="self-center" />
          <p className="break-all text-xs text-ink-subtle">Can&apos;t scan? Key: <code data-testid="totp-secret">{enrol.secret}</code></p>
        </>)}
        <label className="flex flex-col gap-1 text-sm font-semibold">6-digit code
          <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required className="field tracking-widest" /></label>
        {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
        <button className="btn" disabled={!factorId}>Verify</button>
      </form>
    </main>
  );
}
