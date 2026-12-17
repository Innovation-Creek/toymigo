// Rich text for CMS pages and product descriptions. Stored as Tiptap JSON (docs/cms.md), edited in the
// console as a small Markdown subset that maps 1:1 onto the nodes web and mobile render.
// shortcut: Markdown textarea instead of a Tiptap editor; the stored JSON is the same, so an editor can replace it later.
import { z } from 'zod';

type Mark = { type: 'bold' } | { type: 'italic' } | { type: 'link'; attrs: { href: string } };
type TextNode = { type: 'text'; text: string; marks?: Mark[] };
type Inline = TextNode | { type: 'hardBreak' };
type Paragraph = { type: 'paragraph'; content?: Inline[] };
type ListItem = { type: 'listItem'; content: Paragraph[] };
type Block = Paragraph | { type: 'heading'; attrs: { level: number }; content?: Inline[] }
  | { type: 'bulletList'; content: ListItem[] } | { type: 'orderedList'; content: ListItem[] };
export type RichDoc = { type: 'doc'; content: Block[] };

const SAFE_HREF = /^(\/|https:\/\/)[^\s)]*$/;
const MARK_ORDER = ['bold', 'italic', 'link'];

// ---- validation (trust boundary: what the console saves) ----
const markSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }), z.object({ type: z.literal('italic') }),
  z.object({ type: z.literal('link'), attrs: z.object({ href: z.string().max(500).regex(SAFE_HREF) }) }),
]);
const inlineSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string().min(1).max(5000), marks: z.array(markSchema).max(3).optional() }),
  z.object({ type: z.literal('hardBreak') }),
]);
const paragraphSchema = z.object({ type: z.literal('paragraph'), content: z.array(inlineSchema).max(500).optional() });
const listSchema = z.array(z.object({ type: z.literal('listItem'), content: z.array(paragraphSchema).min(1).max(10) })).min(1).max(200);
export const richDocSchema = z.object({
  type: z.literal('doc'),
  content: z.array(z.discriminatedUnion('type', [
    paragraphSchema,
    z.object({ type: z.literal('heading'), attrs: z.object({ level: z.number().int().min(1).max(3) }), content: z.array(inlineSchema).max(500).optional() }),
    z.object({ type: z.literal('bulletList'), content: listSchema }),
    z.object({ type: z.literal('orderedList'), content: listSchema }),
  ])).max(500),
});

/** Page blocks the storefront renders (apps/web/components/blocks.tsx); mobile shows the rich text. */
export const pageBlocksSchema = z.array(z.discriminatedUnion('type', [
  z.object({ id: z.string().min(1).max(40), type: z.literal('rich_text'), props: z.object({ doc: richDocSchema }) }),
  z.object({ id: z.string().min(1).max(40), type: z.literal('product_grid'), props: z.object({ collectionSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), limit: z.number().int().min(1).max(24) }) }),
  z.object({ id: z.string().min(1).max(40), type: z.literal('faq'), props: z.object({ group: z.string().trim().min(1).max(80) }) }),
  z.object({ id: z.string().min(1).max(40), type: z.literal('cta'), props: z.object({ label: z.string().trim().min(1).max(60), href: z.string().max(300).regex(/^\/[^\s]*$/) }) }),
])).max(50);
export type PageBlock = z.infer<typeof pageBlocksSchema>[number];

// ---- Markdown → doc ----
const isSpace = (c: string | undefined) => c === undefined || /\s/.test(c);

function parseInline(s: string, outer: Mark[] = []): TextNode[] {
  const nodes: TextNode[] = [];
  let buf = '';
  let bold = false;
  let italic = false;
  const active = (): Mark[] => [...outer, ...(bold ? [{ type: 'bold' } as const] : []), ...(italic ? [{ type: 'italic' } as const] : [])];
  const flush = () => { if (buf) nodes.push(withMarks(buf, active())); buf = ''; };

  for (let i = 0; i < s.length;) {
    const c = s[i] ?? '';
    if (c === '\\' && i + 1 < s.length) { buf += s[i + 1]; i += 2; continue; }
    if (c === '[') {
      const m = /^\[([^\]]+)\]\(([^\s)]+)\)/.exec(s.slice(i));
      if (m?.[1] && m[2] && SAFE_HREF.test(m[2])) {
        flush();
        nodes.push(...parseInline(m[1], [...active(), { type: 'link', attrs: { href: m[2] } }]));
        i += m[0].length;
        continue;
      }
    }
    if (s.startsWith('**', i)) {
      const opens = !bold && !isSpace(s[i + 2]) && s.indexOf('**', i + 2) !== -1;
      const closes = bold && !isSpace(s[i - 1]);
      if (opens || closes) { flush(); bold = !bold; i += 2; continue; }
    } else if (c === '*') {
      const opens = !italic && !isSpace(s[i + 1]) && s.indexOf('*', i + 1) !== -1;
      const closes = italic && !isSpace(s[i - 1]);
      if (opens || closes) { flush(); italic = !italic; i += 1; continue; }
    }
    buf += c;
    i += 1;
  }
  flush();
  return merge(nodes);
}

function withMarks(text: string, marks: Mark[]): TextNode {
  const unique = marks.filter((m, i) => marks.findIndex((x) => x.type === m.type) === i)
    .sort((a, b) => MARK_ORDER.indexOf(a.type) - MARK_ORDER.indexOf(b.type));
  return unique.length ? { type: 'text', text, marks: unique } : { type: 'text', text };
}

const sameMarks = (a: TextNode, b: TextNode) => JSON.stringify(a.marks ?? []) === JSON.stringify(b.marks ?? []);
function merge(nodes: TextNode[]): TextNode[] {
  const out: TextNode[] = [];
  for (const n of nodes) {
    const last = out[out.length - 1];
    if (last && sameMarks(last, n)) out[out.length - 1] = { ...last, text: last.text + n.text };
    else out.push(n);
  }
  return out;
}

const paragraph = (lines: string[]): Paragraph => ({
  type: 'paragraph',
  content: lines.flatMap((l, i): Inline[] => [...(i ? [{ type: 'hardBreak' } as const] : []), ...parseInline(l)]),
});

export function markdownToDoc(md: string): RichDoc {
  const content: Block[] = [];
  let lines: string[] = [];
  type List = { type: 'bulletList' | 'orderedList'; content: ListItem[] };
  let list = null as List | null;
  const flush = () => {
    if (lines.length) content.push(paragraph(lines));
    lines = [];
  };
  const endList = () => { if (list) content.push(list); list = null; };

  for (const raw of md.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const item = /^(?:([-*])|\d+\.)\s+(.+)$/.exec(line);
    if (!line.trim()) { flush(); endList(); continue; }
    if (heading?.[1] && heading[2]) {
      flush(); endList();
      content.push({ type: 'heading', attrs: { level: heading[1].length }, content: parseInline(heading[2]) });
      continue;
    }
    if (item?.[2]) {
      flush();
      const type = item[1] ? 'bulletList' : 'orderedList';
      if (!list || list.type !== type) { endList(); list = { type, content: [] }; }
      list.content.push({ type: 'listItem', content: [paragraph([item[2]])] });
      continue;
    }
    endList();
    lines.push(line);
  }
  flush(); endList();
  return { type: 'doc', content };
}

// ---- doc → Markdown ----
type AnyNode = { type?: unknown; text?: unknown; attrs?: { level?: unknown; href?: unknown }; marks?: { type?: unknown; attrs?: { href?: unknown } }[]; content?: AnyNode[] };

const escape = (t: string) => t.replace(/[\\*]/g, '\\$&');

function inlineToMd(nodes: AnyNode[] | undefined): string {
  const texts: (TextNode | 'br')[] = [];
  for (const n of nodes ?? []) {
    if (n.type === 'hardBreak') texts.push('br');
    else if (n.type === 'text' && typeof n.text === 'string') {
      const marks = (n.marks ?? []).flatMap((m): Mark[] => m.type === 'bold' ? [{ type: 'bold' }] : m.type === 'italic' ? [{ type: 'italic' }]
        : m.type === 'link' && typeof m.attrs?.href === 'string' ? [{ type: 'link', attrs: { href: m.attrs.href } }] : []);
      const node = withMarks(n.text, marks);
      const last = texts[texts.length - 1];
      if (last && last !== 'br' && sameMarks(last, node)) texts[texts.length - 1] = { ...last, text: last.text + node.text };
      else texts.push(node);
    }
  }
  return texts.map((t) => {
    if (t === 'br') return '\n';
    // Markers must hug the text, so surrounding spaces move outside them.
    const [, lead = '', core = '', trail = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(t.text) ?? [];
    if (!core) return t.text;
    let out = escape(core);
    for (const m of t.marks ?? []) {
      if (m.type === 'italic') out = `*${out}*`;
      if (m.type === 'bold') out = `**${out}**`;
      if (m.type === 'link') out = `[${out}](${m.attrs.href})`;
    }
    return lead + out + trail;
  }).join('');
}

// A paragraph line that looks like a heading or list item gets a leading backslash.
const guard = (s: string) => s.split('\n').map((l) => (/^(#{1,3}\s|[-*]\s|\d+\.\s)/.test(l) ? `\\${l}` : l)).join('\n');

export function docToMarkdown(doc: unknown): string {
  const blocks = (doc as AnyNode | null)?.content;
  if (!Array.isArray(blocks)) return '';
  return blocks.flatMap((b) => {
    switch (b.type) {
      case 'paragraph': return [guard(inlineToMd(b.content))];
      case 'heading': return [`${'#'.repeat(Math.min(3, Math.max(1, Number(b.attrs?.level) || 2)))} ${inlineToMd(b.content)}`];
      case 'bulletList':
      case 'orderedList':
        return [(b.content ?? []).map((li, i) => `${b.type === 'bulletList' ? '-' : `${i + 1}.`} ${(li.content ?? []).map((p) => inlineToMd(p.content)).join(' ')}`).join('\n')];
      default: return [];
    }
  }).join('\n\n');
}
