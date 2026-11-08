'use client';
import { useEffect, useState } from 'react';
import { useCart } from '@/lib/cart';

export function CartCount() {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // cart lives in localStorage; avoid a hydration mismatch
  if (!mounted || count === 0) return null;
  return (
    <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-ink">
      {count}
      <span className="sr-only"> items in cart</span>
    </span>
  );
}
