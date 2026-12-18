import 'server-only';
import { signPreviewToken, type PreviewTarget, type StaffRole } from '@toymigo/core';
import { redirect } from 'next/navigation';
import { serverClient } from './supabase/server';

/**
 * Gate for every console page and action: signed in, staff, MFA (aal2), and the role.
 * RLS + public.can() enforce the same on the database; this only keeps the UI honest.
 */
export async function requireStaff(role?: StaffRole) {
  const client = await serverClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/login');
  const { data: aal } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== 'aal2') redirect('/mfa');
  const { data: roles } = await client.from('staff_roles').select('role').eq('user_id', user.id);
  const held = (roles ?? []).map((r) => r.role);
  if (held.length === 0) redirect('/login?error=not-staff');
  if (role && !held.includes(role) && !held.includes('admin')) redirect('/?error=forbidden');
  return { client, user, roles: held };
}

/** Ask the storefront to drop cached catalogue/content after a publish. */
export async function revalidateStorefront(tags: ('catalogue' | 'content')[]) {
  const url = process.env.WEB_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) return;
  await fetch(`${url}/api/revalidate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
    body: JSON.stringify({ tags }),
  }).catch((e) => console.error('storefront revalidate failed', e instanceof Error ? e.message : e));
}

/**
 * A 15-minute link showing the saved draft: on the website, or in the app (toymigo://, for staff
 * opening the console on their phone). Null when preview isn't configured.
 */
export async function previewUrl(target: PreviewTarget, where: 'web' | 'app' = 'web') {
  const base = where === 'app' ? 'toymigo:/' : process.env.WEB_URL;
  const secret = process.env.PREVIEW_SECRET;
  if (!base || !secret) return null;
  try {
    return `${base}/preview/${await signPreviewToken(secret, target, new Date())}`;
  } catch (e) {
    // A misconfigured secret hides the button rather than breaking the editor.
    console.error('preview link unavailable', e instanceof Error ? e.message : e);
    return null;
  }
}
