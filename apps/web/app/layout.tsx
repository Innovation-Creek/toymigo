import { getHome, getPublicSettings, toContacts } from '@toymigo/api';
import type { Metadata, Viewport } from 'next';
import { Fredoka, Outfit } from 'next/font/google';
import Link from 'next/link';
import { AssistantChat } from '@/components/assistant-chat';
import { CartSync } from '@/components/cart-sync';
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
  const client = publicClient();
  // The shell still renders if content can't load; pages report their own errors.
  const failed = (what: string) => (e: unknown) => { console.error(`layout: ${what} failed`, e instanceof Error ? e.message : e); };
  const [home, settings] = await Promise.all([getHome(client).catch(failed('home')), getPublicSettings(client).catch(failed('settings'))]);
  const announcement = home?.announcement ?? null;
  const contacts = toContacts(settings ?? {});
  return (
    <html lang="en-GH" className={`${fredoka.variable} ${outfit.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
        <CartSync />
        <Header announcement={announcement} />
        <main id="main" className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        <footer className="border-t border-border py-8 text-center text-sm text-ink-subtle">
          <nav aria-label="Footer" className="mb-3 flex flex-wrap justify-center gap-4">
            <Link href="/info/delivery">Delivery</Link><Link href="/info/about">About</Link>
            <Link href="/info/returns">Returns</Link><Link href="/info/terms">Terms</Link><Link href="/info/privacy">Privacy</Link>
          </nav>
          {(contacts.supportPhone || contacts.supportEmail) && (
            <p className="mb-2">
              Need help? {contacts.supportPhone && <a href={`tel:${contacts.supportPhone}`} className="font-semibold">{contacts.supportPhone}</a>}
              {contacts.whatsappUrl && <>{' · '}<a href={contacts.whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold">Chat on WhatsApp</a></>}
              {contacts.supportPhone && contacts.supportEmail && ' · '}
              {contacts.supportEmail && <a href={`mailto:${contacts.supportEmail}`} className="font-semibold">{contacts.supportEmail}</a>}
            </p>
          )}
          ToyMigo is owned and operated by {contacts.companyName ?? 'Direct Source Africa Limited'}.
        </footer>
        <AssistantChat />
      </body>
    </html>
  );
}
