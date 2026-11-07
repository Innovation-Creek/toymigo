'use client';
import { createAddress, toE164Ghana } from '@toymigo/api';
import { GHANA_REGIONS } from '@toymigo/core';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

export function AddressForm({ onSaved }: { onSaved: () => void }) {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function locate() {
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => setPin({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) }),
      () => setError('We could not get your location. You can still save the address.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function save(form: FormData) {
    setBusy(true);
    setError(null);
    const get = (k: string) => String(form.get(k) ?? '').trim() || undefined;
    try {
      await createAddress(browserClient(), {
        recipientName: get('name') ?? '', recipientPhone: toE164Ghana(get('phone') ?? ''), line1: get('line1') ?? '',
        landmark: get('landmark'), city: get('city') ?? '', region: (get('region') ?? 'Greater Accra') as (typeof GHANA_REGIONS)[number],
        ghanapostGps: get('gps'), ...(pin ?? {}),
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error && e.message.includes('format') ? e.message : 'Please check the address details.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'h-12 rounded-2xl border border-border bg-surface px-4';
  return (
    <form action={save} className="grid gap-3 rounded-[20px] bg-cream p-4 sm:grid-cols-2">
      <label className="flex flex-col gap-1 text-sm font-semibold">Full name<input name="name" required autoComplete="name" className={field} /></label>
      <label className="flex flex-col gap-1 text-sm font-semibold">Phone<input name="phone" required type="tel" autoComplete="tel" placeholder="024 123 4567" className={field} /></label>
      <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">Street address<input name="line1" required autoComplete="street-address" className={field} /></label>
      <label className="flex flex-col gap-1 text-sm font-semibold">Landmark<input name="landmark" className={field} /></label>
      <label className="flex flex-col gap-1 text-sm font-semibold">City / Town<input name="city" required className={field} /></label>
      <label className="flex flex-col gap-1 text-sm font-semibold">Region
        <select name="region" defaultValue="Greater Accra" className={field}>{GHANA_REGIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
      <label className="flex flex-col gap-1 text-sm font-semibold">GhanaPost GPS<input name="gps" placeholder="GA-123-4567" className={`${field} uppercase`} /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="button" onClick={locate} className="h-11 rounded-full border-2 border-brand-blue px-4 text-sm font-semibold text-brand-blue">Pin my exact drop-off</button>
        <span className="text-sm text-ink-subtle">{pin ? `Pinned at ${pin.lat}, ${pin.lng}` : 'A pin lets Yango deliver inside Accra.'}</span>
      </div>
      {error && <p role="alert" className="text-sm text-brand-orange-text sm:col-span-2">{error}</p>}
      <button disabled={busy} className="h-12 rounded-full bg-brand-blue font-semibold text-white sm:col-span-2">Save address</button>
    </form>
  );
}
