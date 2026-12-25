// WhatsApp order updates (AD-26): settings and Meta's template message format. Pure; the notify and
// whatsapp-test Edge Functions send it.
import { z } from 'zod';

/** The updates we can send (notifications.kind), with the template name and text to submit to Meta.
 * {{1}} is the order number; Meta refuses a variable at the start or end of the text. */
export const WHATSAPP_UPDATES = [
  { kind: 'order_paid', label: 'Payment received', text: 'We have your payment for order {{1}}. We are getting it ready.' },
  { kind: 'order_out_for_delivery', label: 'Out for delivery', text: 'Your ToyMigo order {{1}} is out for delivery.' },
  { kind: 'order_delivered', label: 'Delivered', text: 'Your ToyMigo order {{1}} was delivered. Enjoy the ride!' },
  { kind: 'order_refunded', label: 'Refund sent', text: 'We refunded your ToyMigo order {{1}}. It can take a few days to reach you.' },
] as const;
export type WhatsappUpdateKind = (typeof WHATSAPP_UPDATES)[number]['kind'];

/** Meta's language codes; must match the language each template was created in. */
export const WHATSAPP_LANGUAGES = { en: 'English', en_GB: 'English (UK)', en_US: 'English (US)' } as const;

const kinds = WHATSAPP_UPDATES.map((u) => u.kind) as [WhatsappUpdateKind, ...WhatsappUpdateKind[]];

/** site_settings.whatsapp_updates. An update without a template name isn't sent. */
export const whatsappConfigSchema = z.object({
  phoneNumberId: z.string().regex(/^\d{5,20}$/),
  language: z.enum(['en', 'en_GB', 'en_US']),
  templates: z.partialRecord(z.enum(kinds), z.string().regex(/^[a-z0-9_]{1,512}$/)),
});
export type WhatsappConfig = z.infer<typeof whatsappConfigSchema>;

export const whatsappTestRequestSchema = z.object({ phone: z.string().regex(/^\+[1-9]\d{7,14}$/) });

/** The body for POST /{phone-number-id}/messages, or null when this update has no template. */
export function whatsappTemplateMessage(config: WhatsappConfig, kind: string, to: string, orderNumber: string) {
  const name = Object.entries(config.templates).find(([k]) => k === kind)?.[1];
  if (!name) return null;
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'template',
    template: {
      name, language: { code: config.language },
      components: [{ type: 'body', parameters: [{ type: 'text', text: orderNumber }] }],
    },
  };
}

// Meta's error codes staff can act on, plus our own (words). https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
const PROBLEMS: Record<string, string> = {
  not_set_up: 'WhatsApp isn\'t set up yet. Save the settings first.',
  no_token: 'The WhatsApp access token hasn\'t been added to the server yet.',
  no_phone: 'The order has no phone number.',
  network: 'We could not reach WhatsApp. Try again in a few minutes.',
  '0': 'WhatsApp refused the access token. Create a new one and replace it on the server.',
  '190': 'The access token has expired. Create a new one and replace it on the server.',
  '10': 'The access token isn\'t allowed to send messages. Give it the whatsapp_business_messaging permission.',
  '100': 'Meta doesn\'t recognise the phone number ID, or the access token can\'t use it.',
  '131005': 'The access token isn\'t allowed to send messages. Give it the whatsapp_business_messaging permission.',
  '131026': 'That number can\'t get WhatsApp messages from us. It may not be on WhatsApp.',
  '131030': 'You are using a Meta test number, and this phone isn\'t on its list of test recipients.',
  '131031': 'Meta has restricted the WhatsApp Business account. Check it in WhatsApp Manager.',
  '131042': 'Meta has a problem with the payment method on the WhatsApp Business account.',
  '132000': 'The template doesn\'t have exactly one variable. It must contain {{1}} once, for the order number.',
  '132001': 'Meta has no approved template with that name in that language.',
  '132015': 'Meta paused the template because of low quality.',
  '132016': 'Meta switched the template off because of low quality. Create a new one.',
  '133010': 'The phone number isn\'t registered for the WhatsApp Business Platform.',
};
export const whatsappProblem = (code: string) => PROBLEMS[code] ?? `WhatsApp refused the message (error ${code}).`;
