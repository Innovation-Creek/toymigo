// Email login for the customer apps. Resets use a code from the email, not a link, so they work
// the same on web and in the app (supabase/templates/recovery.html puts the code in the email).
import type { Client } from './client.ts';

export const PASSWORD_MIN = 8;
export const CONFIRM_EMAIL = 'Check your email to confirm your account, then log in.';

/** Supabase reports an unconfirmed email only after the password matched, so this reveals nothing to strangers. */
export function signInMessage(error: { code?: string | undefined }): string {
  return error.code === 'email_not_confirmed' ? CONFIRM_EMAIL : 'Email or password is not right.';
}

/** Emails a reset code. Never says whether the address has an account. */
export async function sendResetCode(client: Client, email: string): Promise<void> {
  const { error } = await client.auth.resetPasswordForEmail(email.trim());
  // Only addresses with an account hit the resend wait, so reporting it would reveal them.
  if (error && error.code !== 'over_email_send_rate_limit') throw new Error('We could not send the code. Try again in a few minutes.');
}

/** Sets a new password with the emailed code and signs the customer in. Throws readable messages. */
export async function resetPassword(client: Client, input: { email: string; code: string; password: string }): Promise<void> {
  if (input.password.length < PASSWORD_MIN) throw new Error(`Use at least ${PASSWORD_MIN} characters for the new password.`);
  const { error: codeError } = await client.auth.verifyOtp({ email: input.email.trim(), token: input.code.replace(/\s/g, ''), type: 'recovery' });
  if (codeError) {
    throw new Error(codeError.code === 'otp_expired'
      ? 'That code is wrong or has expired. Check it, or request a new one.'
      : 'We could not check the code. Try again in a few minutes.');
  }
  const { error } = await client.auth.updateUser({ password: input.password });
  if (!error || error.code === 'same_password') return;
  // The code is used up and has signed them in: undo that, so a failed reset is not a login.
  await client.auth.signOut({ scope: 'local' });
  throw new Error(error.code === 'insufficient_aal'
    ? 'This account uses an authenticator app. Ask a ToyMigo admin to reset the password.'
    : 'We could not save the new password. Request a new code and try again.');
}
