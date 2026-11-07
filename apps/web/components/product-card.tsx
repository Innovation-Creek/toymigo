import { formatGHS } from '@toymigo/core';
import type { ProductCard as Card } from '@toymigo/api';
import Link from 'next/link';
import { productImage } from '@/lib/media';

const tints = ['bg-tint-blue', 'bg-tint-yellow', 'bg-tint-green', 'bg-tint-peach'];

export function ProductCard({ product, index }: { product: Card; index: number }) {
  return (
    <Link href={`/products/${product.slug}`} className="group flex flex-col gap-2 rounded-[20px] bg-surface p-2.5 shadow-sm transition hover:shadow-md">
      <div className={`grid aspect-[4/3] place-items-center overflow-hidden rounded-[14px] ${tints[index % tints.length]}`}>
        {product.image && (
          <img src={productImage(product.image.path)} alt={product.image.alt} loading="lazy" className="h-full w-full object-contain mix-blend-multiply transition group-hover:scale-105" />
        )}
      </div>
      <div className="flex flex-col px-1 pb-1">
        <span className="font-semibold">{product.name}</span>
        {product.model && <span className="text-xs text-ink-subtle">{product.model}</span>}
        <span className="mt-1 flex items-baseline gap-2">
          <span className="font-bold">{formatGHS(product.pricePesewas)}</span>
          {product.compareAtPesewas && product.compareAtPesewas > product.pricePesewas && (
            <s className="text-xs text-ink-subtle">{formatGHS(product.compareAtPesewas)}</s>
          )}
        </span>
        {!product.inStock && <span className="text-xs font-semibold text-brand-orange-text">Sold out</span>}
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: Card[] }) {
  if (products.length === 0) return <p className="text-ink-muted">No ride-ons here yet.</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => <li key={p.id}><ProductCard product={p} index={i} /></li>)}
    </ul>
  );
}
