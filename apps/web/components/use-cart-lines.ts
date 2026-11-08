'use client';
import { getVariants } from '@toymigo/api';
import { useEffect, useState } from 'react';
import { useCart } from '@/lib/cart';
import { browserClient } from '@/lib/supabase/browser';

export type PricedLine = Awaited<ReturnType<typeof getVariants>>[number] & { quantity: number };

/** Cart lines joined with current server prices (display only; checkout re-prices). */
export function useCartLines() {
  const lines = useCart((s) => s.lines);
  const [priced, setPriced] = useState<PricedLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = lines.map((l) => l.variantId).join(',');
  useEffect(() => {
    let live = true;
    getVariants(browserClient(), key ? key.split(',') : [])
      .then((vs) => { if (live) setPriced(vs.map((v) => ({ ...v, quantity: 0 }))); })
      .catch(() => { if (live) setError('Could not load prices. Check your connection.'); });
    return () => { live = false; };
  }, [key]);
  const merged = priced?.flatMap((v) => {
    const line = lines.find((l) => l.variantId === v.id);
    return line ? [{ ...v, quantity: line.quantity }] : [];
  }) ?? null;
  return { lines: merged, error };
}
