'use client';
import { docToMarkdown, markdownToDoc } from '@toymigo/core';
import { useState } from 'react';
import { savePage } from '@/app/content/actions';
import { ActionForm } from './action-form';
import { Field, ScheduleFields } from './form-bits';

type Draft =
  | { id: string; type: 'rich_text'; md: string }
  | { id: string; type: 'product_grid'; collectionSlug: string; limit: number }
  | { id: string; type: 'faq'; group: string }
  | { id: string; type: 'cta'; label: string; href: string };

const LABEL: Record<Draft['type'], string> = { rich_text: 'Text', product_grid: 'Product grid', faq: 'FAQ list', cta: 'Button' };
const newId = () => `b${Math.random().toString(36).slice(2, 9)}`;

function toDraft(b: { id?: unknown; type?: unknown; props?: Record<string, unknown> }): Draft | null {
  const id = typeof b.id === 'string' ? b.id : newId();
  const p = b.props ?? {};
  switch (b.type) {
    case 'rich_text': return { id, type: 'rich_text', md: docToMarkdown(p.doc) };
    case 'product_grid': return { id, type: 'product_grid', collectionSlug: String(p.collectionSlug ?? ''), limit: Number(p.limit ?? 8) };
    case 'faq': return { id, type: 'faq', group: String(p.group ?? '') };
    case 'cta': return { id, type: 'cta', label: String(p.label ?? ''), href: String(p.href ?? '/') };
    default: return null;
  }
}

function toBlock(d: Draft) {
  switch (d.type) {
    case 'rich_text': return { id: d.id, type: d.type, props: { doc: markdownToDoc(d.md) } };
    case 'product_grid': return { id: d.id, type: d.type, props: { collectionSlug: d.collectionSlug, limit: d.limit } };
    case 'faq': return { id: d.id, type: d.type, props: { group: d.group } };
    case 'cta': return { id: d.id, type: d.type, props: { label: d.label, href: d.href } };
  }
}

const BLANK: { [K in Draft['type']]: () => Draft } = {
  rich_text: () => ({ id: newId(), type: 'rich_text', md: '' }),
  product_grid: () => ({ id: newId(), type: 'product_grid', collectionSlug: '', limit: 8 }),
  faq: () => ({ id: newId(), type: 'faq', group: '' }),
  cta: () => ({ id: newId(), type: 'cta', label: 'Shop now', href: '/search' }),
};

export function PageEditor({ page, collections, faqGroups }: {
  page: { id: string; slug: string; title: string; seo_description: string | null; status: string; publish_at: string | null; blocks: unknown };
  collections: { slug: string; name: string }[];
  faqGroups: string[];
}) {
  const raw = Array.isArray(page.blocks) ? (page.blocks as Parameters<typeof toDraft>[0][]) : [];
  const [blocks, setBlocks] = useState<Draft[]>(() => raw.flatMap((b) => toDraft(b) ?? []));
  const dropped = raw.length - blocks.length;
  const update = (i: number, patch: Partial<Draft>) => setBlocks((bs) => bs.map((b, j) => (j === i ? ({ ...b, ...patch } as Draft) : b)));
  const move = (i: number, by: -1 | 1) => setBlocks((bs) => {
    const next = [...bs];
    const [b] = next.splice(i, 1);
    if (b) next.splice(i + by, 0, b);
    return next;
  });

  return (
    <ActionForm action={savePage} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={page.id} />
      <input type="hidden" name="blocks" value={JSON.stringify(blocks.map(toBlock))} />
      <section className="card grid gap-4 md:grid-cols-4">
        <Field label="Title" className="md:col-span-2"><input name="title" required maxLength={120} defaultValue={page.title} className="field" /></Field>
        <ScheduleFields status={page.status} publishAt={page.publish_at} label={page.title} />
        <Field label="Search summary" className="md:col-span-4" hint="Shown by Google under the page title. Up to 300 characters.">
          <input name="seoDescription" maxLength={300} defaultValue={page.seo_description ?? ''} className="field" />
        </Field>
      </section>

      {dropped > 0 && <p role="status" className="rounded-xl bg-tint-peach p-3 text-sm">{dropped} block(s) of a type this editor does not support will be removed when you save.</p>}

      {blocks.map((b, i) => (
        <section key={b.id} className="card flex flex-col gap-3" aria-label={`Block ${i + 1}: ${LABEL[b.type]}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 font-bold">{i + 1}. {LABEL[b.type]}</h2>
            <button type="button" className="btn btn-secondary" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move block ${i + 1} up`}>↑</button>
            <button type="button" className="btn btn-secondary" disabled={i === blocks.length - 1} onClick={() => move(i, 1)} aria-label={`Move block ${i + 1} down`}>↓</button>
            <button type="button" className="btn btn-secondary" onClick={() => setBlocks((bs) => bs.filter((_, j) => j !== i))}>Remove</button>
          </div>
          {b.type === 'rich_text' && (
            <Field label="Text" hint="Blank line = new paragraph. ## Heading, - bullet, 1. numbered, **bold**, *italic*, [link](/info/delivery). The app shows each ## heading as its own card.">
              <textarea rows={Math.min(30, Math.max(6, b.md.split('\n').length + 2))} value={b.md} onChange={(e) => update(i, { md: e.target.value })} className="rounded-xl border border-border p-3 font-mono text-sm font-normal" />
            </Field>
          )}
          {b.type === 'product_grid' && (
            <div className="flex flex-wrap gap-3">
              <Field label="Collection">
                <select value={b.collectionSlug} onChange={(e) => update(i, { collectionSlug: e.target.value })} className="field" required>
                  <option value="" disabled>Pick one</option>{collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Show up to"><input type="number" min={1} max={24} value={b.limit} onChange={(e) => update(i, { limit: Number(e.target.value) })} className="field w-24" /></Field>
            </div>
          )}
          {b.type === 'faq' && (
            <Field label="FAQ group" hint="Shows every active FAQ in this group.">
              <input list="faq-groups" value={b.group} onChange={(e) => update(i, { group: e.target.value })} required className="field" />
            </Field>
          )}
          {b.type === 'cta' && (
            <div className="flex flex-wrap gap-3">
              <Field label="Button text"><input value={b.label} maxLength={60} onChange={(e) => update(i, { label: e.target.value })} required className="field" /></Field>
              <Field label="Goes to" hint="A page on the site, e.g. /search"><input value={b.href} onChange={(e) => update(i, { href: e.target.value })} required pattern="/\S*" className="field" /></Field>
            </div>
          )}
        </section>
      ))}
      <datalist id="faq-groups">{faqGroups.map((g) => <option key={g} value={g} />)}</datalist>

      <div className="card flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">Add block:</span>
        {(Object.keys(BLANK) as Draft['type'][]).map((t) => (
          <button key={t} type="button" className="btn btn-secondary" onClick={() => setBlocks((bs) => [...bs, BLANK[t]()])}>{LABEL[t]}</button>
        ))}
        <span className="flex-1" />
        <button className="btn">Save page</button>
      </div>
      <p className="text-xs text-ink-subtle">The mobile app shows the Text blocks; the website shows every block.</p>
    </ActionForm>
  );
}
