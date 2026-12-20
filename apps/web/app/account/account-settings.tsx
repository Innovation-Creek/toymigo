'use client';
import { CHILD_AGE_GROUPS, CHILD_AGE_LABELS, deleteAccount, updateProfile, type ChildAgeGroup } from '@toymigo/api';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { browserClient } from '@/lib/supabase/browser';

/** Children's age groups (for suggestions) and account deletion, matching the app's settings. */
export function AccountSettings({ ages }: { ages: ChildAgeGroup[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState(ages);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveAges() {
    setSaved(null);
    try {
      await updateProfile(browserClient(), { childAgeGroups: picked });
      setSaved('Saved.');
    } catch {
      setSaved('Could not save. Please try again.');
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const client = browserClient();
    try {
      await deleteAccount(client);
      useCart.getState().clear();
      await client.auth.signOut();
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your account was not deleted. Please try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <section aria-labelledby="kids-h" className="flex flex-col gap-3">
        <h2 id="kids-h" className="text-xl font-semibold">Your little ones</h2>
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm text-ink-muted">Pick their ages and we&apos;ll suggest ride-ons that fit. We only keep age ranges, never birthdays.</legend>
          <div className="flex flex-wrap gap-2">
            {CHILD_AGE_GROUPS.map((g) => (
              <label key={g} className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-border-strong px-4 text-sm font-semibold has-[:checked]:bg-tint-yellow">
                <input type="checkbox" checked={picked.includes(g)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, g] : p.filter((x) => x !== g)))} />
                {CHILD_AGE_LABELS[g]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-3">
          <button type="button" className="h-11 rounded-full bg-brand-blue px-5 font-semibold text-white" onClick={saveAges}>Save ages</button>
          {saved && <p role="status" className="text-sm text-ink-muted">{saved}</p>}
        </div>
      </section>

      <section aria-labelledby="delete-h" className="flex flex-col gap-3">
        <h2 id="delete-h" className="text-xl font-semibold">Delete my account</h2>
        <p className="text-sm text-ink-muted">Your profile, addresses, wishlist and reviews are deleted now. Past orders are kept for our tax records. This cannot be undone.</p>
        {!confirming ? (
          <button type="button" className="h-11 self-start rounded-full border border-border-strong px-4 text-sm font-semibold" onClick={() => setConfirming(true)}>
            Delete my account
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="h-11 rounded-full bg-brand-orange-text px-4 text-sm font-semibold text-white" disabled={busy} onClick={remove}>
              {busy ? 'Deleting…' : 'Yes, delete it'}
            </button>
            <button type="button" className="h-11 rounded-full border border-border-strong px-4 text-sm font-semibold" disabled={busy} onClick={() => setConfirming(false)}>
              Keep my account
            </button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-brand-orange-text">{error}</p>}
      </section>
    </>
  );
}
