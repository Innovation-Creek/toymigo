// CMS block renderer (docs/cms.md). Unknown block types are skipped so new blocks never break old code.
import { listCollection, listFaqs } from '@toymigo/api';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { publicClient } from '@/lib/supabase/public';
import { ProductGrid } from './product-card';

type TiptapNode = { type: string; text?: string; attrs?: Record<string, unknown>; content?: TiptapNode[]; marks?: { type: string; attrs?: Record<string, unknown> }[] };

function renderNode(node: TiptapNode, key: number): ReactNode {
  const kids = node.content?.map(renderNode);
  switch (node.type) {
    case 'doc': return <div key={key} className="flex flex-col gap-3">{kids}</div>;
    case 'paragraph': return <p key={key} className="leading-relaxed text-ink-muted">{kids}</p>;
    case 'heading': return <h2 key={key} className="font-display text-xl font-semibold">{kids}</h2>;
    case 'bulletList': return <ul key={key} className="list-disc pl-6">{kids}</ul>;
    case 'orderedList': return <ol key={key} className="list-decimal pl-6">{kids}</ol>;
    case 'listItem': return <li key={key}>{kids}</li>;
    case 'hardBreak': return <br key={key} />;
    case 'text': {
      let out: ReactNode = node.text ?? '';
      for (const m of node.marks ?? []) {
        if (m.type === 'bold') out = <strong>{out}</strong>;
        if (m.type === 'italic') out = <em>{out}</em>;
        const href = m.attrs?.href;
        if (m.type === 'link' && typeof href === 'string' && /^(\/|https:\/\/)/.test(href)) out = <a href={href} className="text-brand-blue underline">{out}</a>;
      }
      return <span key={key}>{out}</span>;
    }
    default: return null;
  }
}

type Block = { id: string; type: string; props: Record<string, unknown> };

export async function Blocks({ blocks }: { blocks: unknown }) {
  if (!Array.isArray(blocks)) return null;
  const client = publicClient();
  const rendered = await Promise.all((blocks as Block[]).map(async (b) => {
    switch (b.type) {
      case 'rich_text': return <div key={b.id}>{renderNode(b.props.doc as TiptapNode, 0)}</div>;
      case 'cta': {
        const href = String(b.props.href ?? '/');
        return <Link key={b.id} href={href.startsWith('/') ? href : '/'} className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold">{String(b.props.label ?? 'Shop now')}</Link>;
      }
      case 'product_grid': {
        const slug = typeof b.props.collectionSlug === 'string' ? b.props.collectionSlug : null;
        return slug ? <ProductGrid key={b.id} products={await listCollection(client, slug, Number(b.props.limit ?? 8))} /> : null;
      }
      case 'faq': {
        const faqs = await listFaqs(client, typeof b.props.group === 'string' ? b.props.group : undefined);
        return (
          <div key={b.id} className="flex flex-col gap-2">
            {faqs.map((f) => (
              <details key={f.id} className="rounded-2xl bg-surface p-4">
                <summary className="cursor-pointer font-semibold">{f.question}</summary>
                <p className="mt-2 text-ink-muted">{f.answer}</p>
              </details>
            ))}
          </div>
        );
      }
      default: return null;
    }
  }));
  return <div className="flex flex-col gap-6">{rendered}</div>;
}
