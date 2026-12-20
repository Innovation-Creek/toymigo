'use client';
import { getMyReview, postReview, ReviewError } from '@toymigo/api';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

type Mine = { rating: number; status: string } | null;

/** Verified buyers rate a ride-on; it shows publicly once staff approve it. */
export function ReviewForm({ productId, slug }: { productId: string; slug: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [mine, setMine] = useState<Mine>(null);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const client = browserClient();
    client.auth.getUser().then(async ({ data }) => {
      setSignedIn(!!data.user);
      if (data.user) setMine(await getMyReview(client, productId));
    }).catch(() => setSignedIn(false));
  }, [productId]);

  if (signedIn === null) return null;
  if (!signedIn) return <p className="text-sm"><Link href={`/login?next=/products/${slug}`} className="font-semibold text-brand-blue underline">Sign in</Link> to review a ride-on you bought.</p>;
  if (mine) return <p className="text-sm text-ink-subtle">You rated this {mine.rating} out of 5{mine.status === 'pending' ? '. Your review shows here once we have checked it.' : '.'}</p>;

  async function submit(form: FormData) {
    setBusy(true);
    setMessage(null);
    try {
      await postReview(browserClient(), { productId, rating, body: String(form.get('body') ?? '') });
      setMine({ rating, status: 'pending' });
    } catch (e) {
      setMessage(e instanceof ReviewError ? e.message : 'Choose a star rating from 1 to 5.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={submit} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <fieldset className="flex items-center gap-1">
        <legend className="mb-1 text-sm font-semibold">Your rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer text-2xl leading-none">
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" required />
            <span aria-hidden className={`peer-focus-visible:outline peer-focus-visible:outline-2 ${n <= rating ? 'text-brand-orange' : 'text-border'}`}>★</span>
            <span className="sr-only">{n} star{n === 1 ? '' : 's'}</span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1 text-sm font-semibold">Your review (optional)
        <textarea name="body" maxLength={2000} rows={3} className="rounded-xl border border-border p-2 font-normal" />
      </label>
      {message && <p role="alert" className="text-sm text-brand-orange-text">{message}</p>}
      <button className="h-11 self-start rounded-full bg-brand-blue px-5 font-semibold text-white disabled:opacity-50" disabled={busy || rating === 0}>{busy ? 'Sending…' : 'Send review'}</button>
    </form>
  );
}
