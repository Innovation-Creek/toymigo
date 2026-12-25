// Console (admin, MFA): which mode the server's Paystack key is in, and whether Paystack accepts it.
import type { PaystackCheck } from '@toymigo/core';
import { handler, HttpError, json } from '../_shared/http.ts';
import { checkConnection } from '../_shared/paystack.ts';
import { requireStaff } from '../_shared/supabase.ts';

const PROBLEMS = {
  no_key: 'The Paystack secret key hasn\'t been added to the server yet.',
  bad_key: 'Paystack refused the secret key. Replace it on the server.',
  network: 'We could not reach Paystack. Try again in a few minutes.',
};

Deno.serve(handler(async (req) => {
  await requireStaff(req, 'admin');
  const result = await checkConnection();
  if ('problem' in result) throw new HttpError(409, 'paystack_not_connected', PROBLEMS[result.problem]);
  const response: PaystackCheck = result;
  return json(response);
}));
