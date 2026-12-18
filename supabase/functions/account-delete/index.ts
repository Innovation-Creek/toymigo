// "Delete my account" for the signed-in customer. Personal data is erased in SQL (which also
// anonymises and bans the auth user when orders must be kept); otherwise the auth user is deleted.
import { handler, HttpError, json } from '../_shared/http.ts';
import { adminClient, requireUser } from '../_shared/supabase.ts';

const MESSAGES: Record<string, [number, string, string]> = {
  order_in_progress: [409, 'order_in_progress', 'You have an order in progress. You can delete your account once it has been delivered.'],
  staff_account: [403, 'staff_account', 'Staff accounts are closed by an admin.'],
};

Deno.serve(handler(async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Use POST.');
  const { user } = await requireUser(req);
  const admin = adminClient();

  const { data: outcome, error } = await admin.rpc('erase_customer_data', { p_user: user.id });
  if (error) {
    const known = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    if (known) {
      const [status, code, message] = MESSAGES[known];
      throw new HttpError(status, code, message);
    }
    throw error;
  }

  // has_orders: erase_customer_data already anonymised and banned the auth user in SQL.
  if (outcome === 'no_orders') {
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
    if (delErr) throw delErr;
  }
  return json({ deleted: true });
}));
