import type { RichDoc } from '@toymigo/core';
import Link from 'next/link';
import type { ReactNode } from 'react';

type Block = RichDoc['content'][number];
type Inline = NonNullable<Extract<Block, { type: 'paragraph' }>['content']>[number];

function inline(nodes: Inline[] | undefined) {
  return (nodes ?? []).map((n, i) => {
    if (n.type === 'hardBreak') return <br key={i} />;
    let out: ReactNode = n.text;
    for (const m of n.marks ?? []) {
      if (m.type === 'bold') out = <strong>{out}</strong>;
      if (m.type === 'italic') out = <em>{out}</em>;
      if (m.type === 'link') out = <Link href={m.attrs.href} className="font-semibold text-brand-blue underline">{out}</Link>;
    }
    return <span key={i}>{out}</span>;
  });
}

export function HelpBlocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((b, i) => {
    if (b.type === 'paragraph') return <p key={i}>{inline(b.content)}</p>;
    if (b.type === 'heading') return <h3 key={i} className="font-bold">{inline(b.content)}</h3>;
    const items = b.content.map((li, j) => <li key={j}>{li.content.map((p) => inline(p.content))}</li>);
    return b.type === 'orderedList'
      ? <ol key={i} className="flex list-decimal flex-col gap-1 pl-6">{items}</ol>
      : <ul key={i} className="flex list-disc flex-col gap-1 pl-6">{items}</ul>;
  });
}
