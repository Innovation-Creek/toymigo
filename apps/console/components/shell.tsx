import Link from 'next/link';
import type { ReactNode } from 'react';
import { SignOut } from './sign-out';

const NAV = [
  { href: '/', label: 'Dashboard', roles: null },
  { href: '/orders', label: 'Orders', roles: ['support', 'fulfilment'] },
  { href: '/fulfilment', label: 'Fulfilment', roles: ['fulfilment'] },
  { href: '/catalogue', label: 'Catalogue', roles: ['catalogue_manager'] },
  { href: '/content', label: 'Content', roles: ['content_editor'] },
  { href: '/settings', label: 'Settings', roles: ['admin'] },
  { href: '/help', label: 'Help', roles: null },
] as const;

export function Shell({ roles, email, children }: { roles: string[]; email: string | undefined; children: ReactNode }) {
  const can = (r: readonly string[] | null) => !r || roles.includes('admin') || r.some((x) => roles.includes(x));
  return (
    <div className="grid min-h-screen md:grid-cols-[220px_1fr]">
      <aside className="flex flex-col gap-1 bg-surface p-4 md:min-h-screen">
        <Link href="/" className="mb-4 flex items-center gap-2 font-bold">
          <img src="/logo.png" alt="" width={32} height={32} className="rounded-lg" />
          <span><span className="text-brand-blue">Toy</span><span className="text-brand-orange">Migo</span> Console</span>
        </Link>
        <nav aria-label="Console" className="flex flex-row flex-wrap gap-1 md:flex-col">
          {NAV.filter((n) => can(n.roles)).map((n) => <Link key={n.href} href={n.href} className="rounded-xl px-3 py-2 font-semibold hover:bg-cream">{n.label}</Link>)}
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-6 text-xs text-ink-subtle">
          <span>{email}<br />{roles.join(', ')}</span>
          <SignOut />
        </div>
      </aside>
      <main className="flex flex-col gap-6 p-6">{children}</main>
    </div>
  );
}
