import { describe, expect, it } from 'vitest';
import { resetPassword, sendResetCode, signInMessage } from './auth.ts';
import type { Client } from './client.ts';

type Failure = { code?: string; message: string } | null;

/** Stands in for Supabase Auth: records what reached it and fails where told to. */
function fake(fail: { send?: Failure; verify?: Failure; update?: Failure } = {}) {
  const state = { sentTo: null as string | null, verified: null as unknown, password: null as string | null, signedIn: false };
  const auth = {
    resetPasswordForEmail: async (email: string) => {
      state.sentTo = email;
      return { data: {}, error: fail.send ?? null };
    },
    verifyOtp: async (params: unknown) => {
      state.verified = params;
      if (!fail.verify) state.signedIn = true;
      return { data: {}, error: fail.verify ?? null };
    },
    updateUser: async ({ password }: { password: string }) => {
      if (!fail.update) state.password = password;
      return { data: {}, error: fail.update ?? null };
    },
    signOut: async () => {
      state.signedIn = false;
      return { error: null };
    },
  };
  return { client: { auth } as unknown as Client, state };
}

const input = { email: ' ama@example.com ', code: ' 1234 5678 ', password: 'new-password' };

describe('signInMessage', () => {
  it('tells an unconfirmed customer to confirm their email', () => {
    expect(signInMessage({ code: 'email_not_confirmed' })).toMatch(/confirm/i);
  });
  it('does not say which of email or password was wrong', () => {
    expect(signInMessage({ code: 'invalid_credentials' })).toBe('Email or password is not right.');
  });
});

describe('sendResetCode', () => {
  it('sends to the trimmed address', async () => {
    const { client, state } = fake();
    await sendResetCode(client, ' ama@example.com ');
    expect(state.sentTo).toBe('ama@example.com');
  });
  it('hides the per-address wait, which only real accounts hit', async () => {
    const { client } = fake({ send: { code: 'over_email_send_rate_limit', message: 'wait 60 seconds' } });
    await expect(sendResetCode(client, 'ama@example.com')).resolves.toBeUndefined();
  });
  it('reports any other failure in plain English', async () => {
    const { client } = fake({ send: { message: 'fetch failed' } });
    await expect(sendResetCode(client, 'ama@example.com')).rejects.toThrow('We could not send the code. Try again in a few minutes.');
  });
});

describe('resetPassword', () => {
  it('checks the emailed code, saves the new password and leaves the customer signed in', async () => {
    const { client, state } = fake();
    await resetPassword(client, input);
    expect(state).toMatchObject({
      verified: { email: 'ama@example.com', token: '12345678', type: 'recovery' }, password: 'new-password', signedIn: true,
    });
  });
  it('changes nothing when the code is wrong or expired', async () => {
    const { client, state } = fake({ verify: { code: 'otp_expired', message: 'Token has expired or is invalid' } });
    await expect(resetPassword(client, input)).rejects.toThrow('That code is wrong or has expired');
    expect(state).toMatchObject({ password: null, signedIn: false });
  });
  it('does not blame the code when the server could not be reached', async () => {
    const { client } = fake({ verify: { message: 'fetch failed' } });
    await expect(resetPassword(client, input)).rejects.toThrow('We could not check the code. Try again in a few minutes.');
  });
  it('rejects a short password before using up the code', async () => {
    const { client, state } = fake();
    await expect(resetPassword(client, { ...input, password: 'short12' })).rejects.toThrow('at least 8 characters');
    expect(state.verified).toBeNull();
  });
  it('accepts the password the account already had', async () => {
    const { client, state } = fake({ update: { code: 'same_password', message: 'should be different' } });
    await resetPassword(client, input);
    expect(state.signedIn).toBe(true);
  });
  it('signs out again and asks for a new code when the password is not saved', async () => {
    const { client, state } = fake({ update: { message: 'boom' } });
    await expect(resetPassword(client, input)).rejects.toThrow('Request a new code');
    expect(state.signedIn).toBe(false);
  });
  it('does not let an emailed code replace a staff authenticator app', async () => {
    const { client, state } = fake({ update: { code: 'insufficient_aal', message: 'AAL2 session is required' } });
    await expect(resetPassword(client, input)).rejects.toThrow('authenticator app');
    expect(state.signedIn).toBe(false);
  });
});
