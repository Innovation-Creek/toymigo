import { describe, expect, it } from 'vitest';
import { docToMarkdown, markdownToDoc, richDocSchema } from './rich-text.ts';

const text = (t: string, marks?: { type: string; attrs?: Record<string, unknown> }[]) => (marks ? { type: 'text', text: t, marks } : { type: 'text', text: t });
const para = (...content: object[]) => ({ type: 'paragraph', content });

describe('markdownToDoc', () => {
  it('turns blank-line separated text into paragraphs', () => {
    expect(markdownToDoc('One\n\nTwo')).toEqual({ type: 'doc', content: [para(text('One')), para(text('Two'))] });
  });

  it('reads headings, bullet and numbered lists', () => {
    expect(markdownToDoc('## Title\n- a\n- b\n\n1. first').content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [text('Title')] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [para(text('a'))] }, { type: 'listItem', content: [para(text('b'))] }] },
      { type: 'orderedList', content: [{ type: 'listItem', content: [para(text('first'))] }] },
    ]);
  });

  it('reads bold, italic and safe links', () => {
    expect(markdownToDoc('**Paid** by *card* via [Paystack](https://paystack.com)').content[0]).toEqual(para(
      text('Paid', [{ type: 'bold' }]), text(' by '), text('card', [{ type: 'italic' }]), text(' via '),
      text('Paystack', [{ type: 'link', attrs: { href: 'https://paystack.com' } }]),
    ));
  });

  it('keeps a lone asterisk and unsafe links as plain text', () => {
    expect(markdownToDoc('5 * 3 [x](javascript:alert(1))').content[0]).toEqual(para(text('5 * 3 [x](javascript:alert(1))')));
  });

  it('turns a single line break into a hard break', () => {
    expect(markdownToDoc('Line one\nLine two').content[0]).toEqual(para(text('Line one'), { type: 'hardBreak' }, text('Line two')));
  });

  it('gives an empty doc for empty input', () => {
    expect(markdownToDoc('  \n ')).toEqual({ type: 'doc', content: [] });
  });
});

describe('docToMarkdown', () => {
  it('round-trips a doc with headings, bold runs, lists and links', () => {
    const doc = { type: 'doc', content: [
      para(text('Owned by '), text('Direct Source Africa Limited', [{ type: 'bold' }]), text(' (“we”).')),
      { type: 'heading', attrs: { level: 2 }, content: [text('1. What we collect')] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [para(text('Account details:', [{ type: 'bold' }]), text(' your name.'))] }] },
      para(text('[Email address] · see '), text('help', [{ type: 'link', attrs: { href: '/info/help' } }])),
      para(text('- not a list, 2 * 3')),
    ] };
    expect(markdownToDoc(docToMarkdown(doc))).toEqual(doc);
  });

  it('returns an empty string for a missing doc', () => {
    expect(docToMarkdown(null)).toBe('');
  });
});

describe('richDocSchema', () => {
  it('accepts what markdownToDoc makes', () => {
    expect(richDocSchema.safeParse(markdownToDoc('## Hi\n- **a** [b](/c)')).success).toBe(true);
  });

  it('rejects node types the apps do not render', () => {
    expect(richDocSchema.safeParse({ type: 'doc', content: [{ type: 'codeBlock', content: [text('x')] }] }).success).toBe(false);
  });

  it('rejects links that are not site paths or https', () => {
    expect(richDocSchema.safeParse({ type: 'doc', content: [para(text('x', [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }]))] }).success).toBe(false);
  });
});
