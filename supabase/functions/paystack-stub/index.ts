// Demo-only payment page (PAYSTACK_MODE=stub). Stands in for Paystack's hosted checkout: on
// "Pay" it sends a signed charge.success to paystack-webhook, exactly as Paystack would.
import { formatGHS } from '@toymigo/core';
import { isAllowedReturnUrl } from '../_shared/http.ts';
import { sign } from '../_shared/paystack.ts';
import { adminClient } from '../_shared/supabase.ts';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

Deno.serve(async (req) => {
  if (Deno.env.get('PAYSTACK_MODE') !== 'stub') return new Response('Not found', { status: 404 });
  const url = new URL(req.url);
  const form = req.method === 'POST' ? await req.formData() : null;
  const reference = String(form?.get('reference') ?? url.searchParams.get('reference') ?? '');
  const callbackUrl = String(form?.get('callback_url') ?? url.searchParams.get('callback_url') ?? '');
  const { data: payment } = await adminClient().from('payments')
    .select('amount_pesewas, status, order_id').eq('reference', reference).maybeSingle();
  if (!payment || !isAllowedReturnUrl(callbackUrl)) return new Response('Unknown payment', { status: 404 });

  if (req.method === 'POST') {
    if (form?.get('outcome') === 'pay') {
      const body = JSON.stringify({ event: 'charge.success', data: { id: Date.now(), reference, amount: payment.amount_pesewas, currency: 'GHS' } });
      const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/paystack-webhook`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': await sign(body) }, body,
      });
      if (!res.ok) return new Response('Webhook failed', { status: 502 });
    }
    return Response.redirect(callbackUrl, 303);
  }

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Demo checkout</title><style>body{font-family:system-ui,sans-serif;background:#FBF6EC;color:#2B2620;display:grid;place-items:center;min-height:100vh;margin:0}
main{background:#fff;border-radius:24px;padding:28px;max-width:360px;width:calc(100% - 32px);box-shadow:0 10px 30px rgba(120,95,50,.16)}
button{width:100%;height:52px;border-radius:26px;border:0;font:inherit;font-weight:600;font-size:16px;margin-top:12px;cursor:pointer}
.pay{background:#FFCD1F;color:#2B2620}.cancel{background:#fff;border:1.5px solid #D9CDB6;color:#2B2620}p{color:#4A433B}</style></head>
<body><main><p><strong>Demo payment</strong>: no money moves. This page stands in for Paystack checkout.</p>
<h1 style="font-size:28px;margin:8px 0">${esc(formatGHS(payment.amount_pesewas))}</h1><p>Reference ${esc(reference)}</p>
<form method="post"><input type="hidden" name="reference" value="${esc(reference)}"><input type="hidden" name="callback_url" value="${esc(callbackUrl)}">
<button class="pay" name="outcome" value="pay">Approve Mobile Money payment</button>
<button class="cancel" name="outcome" value="cancel">Cancel</button></form></main></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
});
