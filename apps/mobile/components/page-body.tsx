import { Fragment, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors, fonts, ui } from '@/lib/theme';

// Tiptap JSON from the CMS. Unknown node and block types are skipped so new ones never crash old builds.
type Node = { type: string; text?: string; marks?: { type: string }[]; content?: Node[] };

function Inline({ nodes }: { nodes: Node[] | undefined }) {
  return <>{(nodes ?? []).map((n, i) => n.type === 'text'
    ? <Text key={i} style={n.marks?.some((m) => m.type === 'bold') ? { fontFamily: fonts.semibold, color: colors.ink } : undefined}>{n.text}</Text>
    : <Inline key={i} nodes={n.content} />)}</>;
}

const body = [ui.body, { fontSize: 15, lineHeight: 22, color: colors.inkMuted }];

function NodeView({ node }: { node: Node }): ReactNode {
  switch (node.type) {
    case 'heading': return <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 6 }}><Inline nodes={node.content} /></Text>;
    case 'paragraph': return <Text style={body}><Inline nodes={node.content} /></Text>;
    case 'bulletList': return (
      <View style={{ gap: 6 }}>
        {(node.content ?? []).map((li, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={body}>•</Text>
            <Text style={[body, { flex: 1 }]}>{(li.content ?? []).map((p, j) => <Inline key={j} nodes={p.content} />)}</Text>
          </View>
        ))}
      </View>
    );
    default: return null;
  }
}

/** Splits a doc into the intro (before the first heading) and sections that each start at a heading. */
function sections(doc: Node[]) {
  const out: Node[][] = [[]];
  for (const n of doc) { if (n.type === 'heading') out.push([]); out[out.length - 1]?.push(n); }
  return { intro: out[0] ?? [], rest: out.slice(1) };
}

/** A CMS page's rich-text blocks: intro card, then sections split at headings. */
export function PageBody({ blocks, introTint }: { blocks: unknown; introTint?: string }) {
  const doc = (Array.isArray(blocks) ? blocks as { type: string; props: { doc?: Node } }[] : [])
    .filter((b) => b.type === 'rich_text' && b.props.doc).flatMap((b) => b.props.doc?.content ?? []);
  const { intro, rest } = sections(doc);
  return (
    <>
      {intro.length > 0 && (
        <View style={{ backgroundColor: introTint ?? colors.tintYellow, borderRadius: 20, padding: 16, gap: 8 }}>
          {intro.map((n, i) => <NodeView key={i} node={n} />)}
        </View>
      )}
      {rest.length > 0 && (
        <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 10 }}>
          {rest.map((sec, i) => (
            <Fragment key={i}>
              {i > 0 && <View style={{ height: 1, backgroundColor: '#EFE6D6', marginVertical: 6 }} />}
              {sec.map((n, j) => <NodeView key={j} node={n} />)}
            </Fragment>
          ))}
        </View>
      )}
    </>
  );
}
