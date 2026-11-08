import { getPage } from '@toymigo/api';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Blocks } from '@/components/blocks';
import { publicClient } from '@/lib/supabase/public';

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<'/info/[slug]'>): Promise<Metadata> {
  const page = await getPage(publicClient(), (await params).slug);
  return { title: page?.title ?? 'Page', description: page?.seo_description ?? undefined };
}

export default async function InfoPage({ params }: PageProps<'/info/[slug]'>) {
  const page = await getPage(publicClient(), (await params).slug);
  if (!page) notFound();
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 pt-2">
      <h1 className="text-3xl font-semibold text-brand-blue">{page.title}</h1>
      <Blocks blocks={page.blocks} />
    </article>
  );
}
