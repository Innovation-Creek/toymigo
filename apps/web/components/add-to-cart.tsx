'use client';
import { formatGHS } from '@toymigo/core';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '@/lib/cart';

interface Variant { id: string; colour: string | null; pricePesewas: number; compareAtPesewas: number | null; available: number }

export function AddToCart({ variants }: { variants: Variant[] }) {
  const add = useCart((s) => s.add);
  const router = useRouter();
  const [variantId, setVariantId] = useState(variants.find((v) => v.available > 0)?.id ?? variants[0]?.id);
  const [qty, setQty] = useState(1);
  const variant = variants.find((v) => v.id === variantId);
  if (!variant) return null;
  const soldOut = variant.available === 0;

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-baseline gap-3">
        <span className="text-3xl font-bold">{formatGHS(variant.pricePesewas)}</span>
        {variant.compareAtPesewas && variant.compareAtPesewas > variant.pricePesewas && <s className="text-ink-subtle">{formatGHS(variant.compareAtPesewas)}</s>}
      </p>
      {variants.length > 1 && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-sm font-semibold">Colour</legend>
          {variants.map((v) => (
            <label key={v.id} className={`cursor-pointer rounded-full border-2 px-4 py-2 text-sm font-semibold ${v.id === variantId ? 'border-brand-blue bg-surface' : 'border-border bg-surface'}`}>
              <input type="radio" name="variant" value={v.id} checked={v.id === variantId} onChange={() => setVariantId(v.id)} className="sr-only" />
              {v.colour ?? 'Standard'}{v.available === 0 && ' · sold out'}
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex items-center gap-3">
        <div className="flex h-14 items-center rounded-full bg-surface shadow-sm">
          <button type="button" aria-label="Fewer" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-14 w-12 text-xl">−</button>
          <span aria-live="polite" className="w-8 text-center font-semibold">{qty}</span>
          <button type="button" aria-label="More" onClick={() => setQty((q) => Math.min(Math.max(1, variant.available), 10, q + 1))} className="h-14 w-12 text-xl">+</button>
        </div>
        <button type="button" disabled={soldOut} onClick={() => { add(variant.id, qty); router.push('/cart'); }}
          className="h-14 flex-1 rounded-full bg-accent font-semibold disabled:opacity-50">
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
      {!soldOut && variant.available <= 3 && <p className="text-sm text-brand-orange-text">Only {variant.available} left</p>}
    </div>
  );
}
