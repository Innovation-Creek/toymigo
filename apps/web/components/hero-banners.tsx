import Link from 'next/link';
import type { listBanners } from '@toymigo/api';
import { contentImage } from '@/lib/media';

type Banner = Awaited<ReturnType<typeof listBanners>>[number];

/** Swipeable row of hero banners; CSS scroll-snap, no script. */
export function HeroBanners({ banners, label }: { banners: Banner[]; label: string }) {
  if (!banners.length) return null;
  return (
    <section aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
      {banners.map((b, i) => {
        const picture = (
          <picture>
            {b.image_desktop_path && <source media="(min-width: 768px)" srcSet={contentImage(b.image_desktop_path)} />}
            <img src={contentImage(b.image_mobile_path)} alt={b.alt ?? b.title ?? ''} loading={i === 0 ? 'eager' : 'lazy'}
              className="aspect-[2/1] w-full rounded-[18px] bg-surface object-cover md:aspect-[3/1]" />
          </picture>
        );
        return (
          <div key={b.id} className="w-full shrink-0 snap-center">
            {b.link_url ? <Link href={b.link_url}>{picture}</Link> : picture}
          </div>
        );
      })}
    </section>
  );
}
