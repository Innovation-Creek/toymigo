import { describe, expect, it } from 'vitest';
import { WHATSAPP_UPDATES, whatsappConfigSchema, whatsappProblem, whatsappTemplateMessage } from './whatsapp.ts';

const config = { phoneNumberId: '102290129340398', language: 'en' as const, templates: { order_paid: 'order_paid' } };

describe('whatsappConfigSchema', () => {
  it('accepts a phone number ID, a language and templates for some updates only', () => {
    expect(whatsappConfigSchema.parse(config)).toEqual(config);
  });

  it.each([
    ['a phone number instead of its ID', { ...config, phoneNumberId: '+233241234567' }],
    ['an ID that would change the address called', { ...config, phoneNumberId: '1/../2' }],
    ['a template name Meta would refuse', { ...config, templates: { order_paid: 'Order Paid' } }],
    ['an update that does not exist', { ...config, templates: { order_lost: 'order_lost' } }],
    ['an unknown language', { ...config, language: 'tw' }],
  ])('refuses %s', (_, value) => {
    expect(whatsappConfigSchema.safeParse(value).success).toBe(false);
  });
});

describe('whatsappTemplateMessage', () => {
  it('fills the approved template with the order number', () => {
    expect(whatsappTemplateMessage(config, 'order_paid', '+233241234567', 'TM-1001')).toEqual({
      messaging_product: 'whatsapp', recipient_type: 'individual', to: '+233241234567', type: 'template',
      template: {
        name: 'order_paid', language: { code: 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: 'TM-1001' }] }],
      },
    });
  });

  it('gives nothing for an update that is switched off or unknown', () => {
    expect(whatsappTemplateMessage(config, 'order_delivered', '+233241234567', 'TM-1001')).toBeNull();
    expect(whatsappTemplateMessage(config, 'thank_you_code', '+233241234567', 'TM-1001')).toBeNull();
  });
});

describe('WHATSAPP_UPDATES', () => {
  it('suggests template texts Meta accepts: one variable, not at the start or end', () => {
    for (const u of WHATSAPP_UPDATES) expect(u.text).toMatch(/^[^{]+\{\{1\}\}[^{]*[^{}\s.][^{]*$/);
  });
});

describe('whatsappProblem', () => {
  it('explains a known code and still names an unknown one', () => {
    expect(whatsappProblem('190')).toContain('access token');
    expect(whatsappProblem('424242')).toContain('424242');
  });
});
