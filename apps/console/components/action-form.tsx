'use client';
import { useActionState, type ReactNode } from 'react';
import type { ActionState } from '@/app/orders/actions';
import { uploadImages, type Bucket } from '@/lib/storage';
import { browserClient } from '@/lib/supabase/browser';

type Action = (s: ActionState, f: FormData) => Promise<ActionState>;

/** Uploads the form's images from the browser first, so the action only receives their paths. */
const withImages = (action: Action, bucket: Bucket): Action => async (state, form) => {
  const client = browserClient();
  const up = await uploadImages(client, bucket, form);
  if ('error' in up) return up;
  const result = await action(state, form);
  // Images the action never used; ones it did use have moved, so this leaves them alone.
  if (result.error && up.paths.length) await client.storage.from(bucket).remove(up.paths);
  return result;
};

/** Set `imagesTo` on any form with file inputs; `done` (or the action's own message) replaces "Saved." */
export function ActionForm({ action, children, className, imagesTo, done = 'Saved.' }: {
  action: Action; children: ReactNode; className?: string; imagesTo?: Bucket; done?: string;
}) {
  const [state, run, pending] = useActionState(imagesTo ? withImages(action, imagesTo) : action, {});
  return (
    <form action={run} className={className}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {state.error && <p role="alert" className="w-full text-sm text-brand-orange-text">{state.error}</p>}
      {state.ok && !pending && <p role="status" className="w-full text-sm text-success">{state.message ?? done}</p>}
    </form>
  );
}
