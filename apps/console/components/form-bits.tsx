import Link from 'next/link';
import type { ReactNode } from 'react';
import { toLocalInput } from '@/lib/form';

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 text-sm font-semibold ${className ?? ''}`}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-ink-subtle">{hint}</span>}
    </label>
  );
}

/** Draft / scheduled / published / archived, with the publish time used only when scheduled (Accra time = UTC). */
export function ScheduleFields({ status, publishAt, label }: { status: string; publishAt: string | null; label: string }) {
  return (
    <>
      <Field label="Status">
        <select name="status" defaultValue={status} aria-label={`Status of ${label}`} className="field">
          <option value="draft">Draft (hidden)</option><option value="scheduled">Scheduled</option>
          <option value="published">Published</option><option value="archived">Archived</option>
        </select>
      </Field>
      <Field label="Publish at" hint="Only for Scheduled. Accra time.">
        <input type="datetime-local" name="publishAt" defaultValue={toLocalInput(publishAt)} className="field" />
      </Field>
    </>
  );
}

export function SubNav({ items, current }: { items: { href: string; label: string }[]; current: string }) {
  return (
    <nav aria-label="Section" className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.href === current ? 'page' : undefined}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${i.href === current ? 'bg-brand-blue text-white' : 'bg-surface'}`}>{i.label}</Link>
      ))}
    </nav>
  );
}

export const CATALOGUE_NAV = [
  { href: '/catalogue', label: 'Products' }, { href: '/catalogue/categories', label: 'Categories' }, { href: '/catalogue/collections', label: 'Collections' }, { href: '/catalogue/brands', label: 'Brands' }, { href: '/catalogue/reviews', label: 'Reviews' },
];
export const CONTENT_NAV = [
  { href: '/content', label: 'Home & announcements' }, { href: '/content/banners', label: 'Banners' }, { href: '/content/pages', label: 'Pages' }, { href: '/content/faqs', label: 'FAQs' },
];

export const SETTINGS_NAV = [
  { href: '/settings', label: 'Site & delivery' }, { href: '/settings/zone', label: 'Accra zone' }, { href: '/settings/promotions', label: 'Promo codes' }, { href: '/settings/payments', label: 'Payments' }, { href: '/settings/whatsapp', label: 'WhatsApp' },
];

export const STATUS_TINT: Record<string, string> = {
  draft: 'bg-cream', scheduled: 'bg-tint-blue', published: 'bg-tint-green', archived: 'bg-border',
};
export const StatusPill = ({ status }: { status: string }) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_TINT[status] ?? 'bg-cream'}`}>{status}</span>
);
