import { getPagePreview } from '@toymigo/api';
import type { Metadata } from 'next';
import { Blocks } from '@/components/blocks';
import { uncachedClient } from '@/lib/supabase/public';

// Drafts shown to staff from a console link: never cached, never indexed.
export const dynamic = 'force-dynamic';
// no-referrer: the token is in the path, so links clicked here must not pass it on.
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function PreviewPage({ params }: PageProps<'/preview/[token]'>) {
  const page = await getPagePreview(uncachedClient(), (await params).token);
  if (!page) {
    return (
      <div role="alert" className="mx-auto flex max-w-2xl flex-col gap-2 pt-8">
        <h1 className="text-2xl font-semibold">Preview unavailable</h1>
        <p className="text-ink-muted">This preview link has expired or is not valid. Open a new one from the console.</p>
      </div>
    );
  }
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 pt-2">
      <p className="rounded-full bg-tint-blue px-4 py-2 text-sm font-semibold">Preview of a <span className="lowercase">{page.status}</span> page. Customers see only what is published.</p>
      <h1 className="text-3xl font-semibold text-brand-blue">{page.title}</h1>
      <Blocks blocks={page.blocks} />
    </article>
  );
}
