import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: { default: 'ToyMigo Console', template: '%s · ToyMigo Console' }, robots: { index: false } };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return <html lang="en"><body className="min-h-screen">{children}</body></html>;
}
