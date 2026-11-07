import { getHome } from '@toymigo/api';
import type { Metadata, Viewport } from 'next';
import { Fredoka, Outfit } from 'next/font/google';
import Link from 'next/link';
import { Header } from '@/components/header';
import { env } from '@/lib/env';
import { publicClient } from '@/lib/supabase/public';
import './globals.css';

const fredoka = Fredoka({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-fredoka' });
const outfit = Outfit({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-outfit' });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: 'ToyMigo · Ride-on toys in Ghana', template: '%s · ToyMigo' },
  description: "Your Little One's Playtime Friend. Ride-on cars, quads and buggies delivered across Ghana.",
};
export const viewport: Viewport = { themeColor: '#FFCD1F' };

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const { announcement } = await getHome(publicClient()).catch(() => ({ announcement: null }));
  return (
    <html lang="en-GH" className={`${fredoka.variable} ${outfit.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
        <Header announcement={announcement} />
        <main id="main" className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        <footer className="border-t border-border py-8 text-center text-sm text-ink-subtle">
          <nav aria-label="Footer" className="mb-3 flex flex-wrap justify-center gap-4">
            <Link href="/info/delivery">Delivery</Link><Link href="/info/about">About</Link>
            <Link href="/info/terms">Terms</Link><Link href="/info/privacy">Privacy</Link>
          </nav>
          ToyMigo is owned and operated by Direct Source Africa Limited.
        </footer>
      </body>
    </html>
  );
}
