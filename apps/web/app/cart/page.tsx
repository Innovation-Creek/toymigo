'use client';
import { formatGHS } from '@toymigo/core';
import Link from 'next/link';
import { useCartLines } from '@/components/use-cart-lines';
import { useCart } from '@/lib/cart';
import { productImage } from '@/lib/media';

export default function CartPage() {
  const { lines, error } = useCartLines();
  const { setQuantity, remove, promoCode, setPromo } = useCart();
  if (error) return <p role="alert" className="pt-4">{error}</p>;
  if (!lines) return <p className="pt-4 text-ink-subtle">Loading your cart…</p>;
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 pt-4">
        <h1 className="text-3xl font-semibold">Your cart is empty</h1>
        <Link href="/" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold">Find a ride-on</Link>
      </div>
    );
  }
  const subtotal = lines.reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  return (
    <div className="grid gap-6 pt-2 md:grid-cols-[1fr_340px]">
      <section aria-labelledby="cart-h" className="flex flex-col gap-3">
        <h1 id="cart-h" className="text-3xl font-semibold">My Cart <span className="text-base font-normal text-ink-subtle">{lines.length} item{lines.length > 1 ? 's' : ''}</span></h1>
        <ul className="flex flex-col gap-3">
          {lines.map((l) => (
            <li key={l.id} className="flex items-center gap-4 rounded-[20px] bg-surface p-3 shadow-sm">
              <div className="grid h-20 w-24 shrink-0 place-items-center rounded-2xl bg-tint-blue">
                {l.image && <img src={productImage(l.image.path)} alt="" className="h-full w-full object-contain mix-blend-multiply" />}
              </div>
              <div className="flex flex-1 flex-col">
                <Link href={`/products/${l.productSlug}`} className="font-semibold">{l.productName}</Link>
                <span className="text-xs text-ink-subtle">{[l.model, l.colour].filter(Boolean).join(' · ')}</span>
                <span className="font-bold">{formatGHS(l.pricePesewas)}</span>
                {l.available < l.quantity && <span className="text-xs text-brand-orange-text">Only {l.available} available</span>}
              </div>
              <label className="sr-only" htmlFor={`q-${l.id}`}>Quantity for {l.productName}</label>
              <select id={`q-${l.id}`} value={l.quantity} onChange={(e) => setQuantity(l.id, Number(e.target.value))} className="h-11 rounded-full bg-cream px-3">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <button type="button" onClick={() => remove(l.id)} className="h-11 px-2 text-sm text-ink-subtle underline">Remove</button>
            </li>
          ))}
        </ul>
      </section>
      <aside className="flex h-fit flex-col gap-3 rounded-[24px] bg-surface p-5 shadow-sm">
        <label htmlFor="promo" className="text-sm font-semibold">Promo code</label>
        <input id="promo" value={promoCode} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="e.g. DEMO10" className="h-11 rounded-full bg-cream px-4 uppercase" />
        <p className="text-xs text-ink-subtle">Applied and checked at checkout.</p>
        <dl className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatGHS(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd className="text-ink-subtle">Quoted at checkout</dd></div>
        </dl>
        <Link href="/checkout" className="flex h-14 items-center justify-center rounded-full bg-accent font-semibold">Checkout</Link>
      </aside>
    </div>
  );
}
