import { describe, expect, it } from 'vitest';
import { assistantRequestSchema, assistantSystemPrompt, pageText, replyParts, visitorAddress } from './assistant.ts';

const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

describe('assistantRequestSchema', () => {
  const user = (content: string) => ({ role: 'user' as const, content });
  const bot = (content: string) => ({ role: 'assistant' as const, content });

  it('accepts a conversation that ends with the customer', () => {
    expect(assistantRequestSchema.safeParse({ messages: [user('Hi'), bot('Hello!'), user('Delivery to Kumasi?')] }).success).toBe(true);
  });
  it('rejects an empty conversation, one ending with the assistant, or turns out of order', () => {
    expect(assistantRequestSchema.safeParse({ messages: [] }).success).toBe(false);
    expect(assistantRequestSchema.safeParse({ messages: [user('Hi'), bot('Hello!')] }).success).toBe(false);
    expect(assistantRequestSchema.safeParse({ messages: [user('Hi'), user('Hello?')] }).success).toBe(false);
    expect(assistantRequestSchema.safeParse({ messages: [bot('Hi'), user('Hello')] }).success).toBe(false);
  });
  it('accepts a long answer from the assistant followed by another question', () => {
    expect(assistantRequestSchema.safeParse({ messages: [user('Options?'), bot('x'.repeat(3500)), user('And delivery?')] }).success).toBe(true);
  });
  it('rejects blank, overlong or too many messages', () => {
    expect(assistantRequestSchema.safeParse({ messages: [user('   ')] }).success).toBe(false);
    expect(assistantRequestSchema.safeParse({ messages: [user('x'.repeat(1001))] }).success).toBe(false);
    const long = Array.from({ length: 21 }, (_, i) => (i % 2 ? bot('ok') : user('q')));
    expect(assistantRequestSchema.safeParse({ messages: long }).success).toBe(false);
  });
});

describe('pageText', () => {
  it('turns a page’s rich text blocks into plain text and skips other blocks', () => {
    const blocks = [
      { id: 'b1', type: 'rich_text', props: { doc: doc('Report damage within 48 hours.') } },
      { id: 'b2', type: 'product_grid', props: { collection: 'new' } },
    ];
    expect(pageText(blocks)).toBe('Report damage within 48 hours.');
  });
  it('gives empty text for blocks it cannot read', () => {
    expect(pageText('nonsense')).toBe('');
  });
});

describe('assistantSystemPrompt', () => {
  const input = {
    companyName: 'Direct Source Africa Limited', supportPhone: '+233558346251',
    pages: [{ slug: 'returns', title: 'Returns & refunds', text: 'Change of mind: 7 days.' }],
    faqs: [{ question: 'Do you deliver to Tamale?', answer: 'Yes, by Speedaf or EMS.' }],
  };
  it('includes the policies, FAQs and the contact for a human', () => {
    const prompt = assistantSystemPrompt(input);
    expect(prompt).toContain('Change of mind: 7 days.');
    expect(prompt).toContain('Do you deliver to Tamale?');
    expect(prompt).toContain('+233558346251');
  });
  it('is identical for identical content, so it can be cached', () => {
    expect(assistantSystemPrompt(input)).toBe(assistantSystemPrompt({ ...input }));
  });
});

describe('replyParts', () => {
  it('splits links out of a reply, leaving trailing punctuation as text', () => {
    expect(replyParts('See https://toymigo.com/products/thunder-quad. It is GH₵ 2,800.00')).toEqual([
      { text: 'See ' }, { text: 'https://toymigo.com/products/thunder-quad', href: 'https://toymigo.com/products/thunder-quad' }, { text: '. It is GH₵ 2,800.00' },
    ]);
  });
  it('leaves a malformed address as text', () => {
    expect(replyParts('Go to http://[x now')).toEqual([{ text: 'Go to ' }, { text: 'http://[x' }, { text: ' now' }]);
  });
  it('keeps text without links whole', () => {
    expect(replyParts('No links here.')).toEqual([{ text: 'No links here.' }]);
  });
});

describe('visitorAddress', () => {
  it('trusts the Cloudflare header over x-forwarded-for', () => {
    expect(visitorAddress('197.255.1.2', '1.1.1.1, 197.255.1.2')).toBe('197.255.1.2');
  });
  it('takes the last x-forwarded-for hop, not the first one a client can forge', () => {
    expect(visitorAddress(null, 'forged-by-client, 197.255.1.2')).toBe('197.255.1.2');
  });
  it('groups IPv6 addresses by their /64', () => {
    expect(visitorAddress('2c0f:2a80:10:5::1', null)).toBe(visitorAddress('2c0f:2a80:10:5:abcd::9', null));
  });
  it('falls back to one shared bucket when there is no address', () => {
    expect(visitorAddress(null, null)).toBe('unknown');
  });
});
