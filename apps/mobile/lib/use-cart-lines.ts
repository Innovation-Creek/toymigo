import { getVariants } from '@toymigo/api';
import { useEffect, useState } from 'react';
import { useCart } from './cart';
import { supabase } from './supabase';

export type PricedLine = Awaited<ReturnType<typeof getVariants>>[number] & { quantity: number };

/** Device cart joined with live prices (display only; checkout re-prices on the server). */
export function useCartLines() {
  const lines = useCart((s) => s.lines);
  const [variants, setVariants] = useState<Awaited<ReturnType<typeof getVariants>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = lines.map((l) => l.variantId).sort().join(',');
  useEffect(() => {
    let live = true;
    getVariants(supabase, key ? key.split(',') : [])
      .then((v) => live && setVariants(v))
      .catch(() => live && setError('Could not load prices.'));
    return () => { live = false; };
  }, [key]);
  const priced: PricedLine[] | null = variants && lines.flatMap((l) => {
    const v = variants.find((x) => x.id === l.variantId);
    return v ? [{ ...v, quantity: l.quantity }] : [];
  });
  return { lines: priced, error };
}
