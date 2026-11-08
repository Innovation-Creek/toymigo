'use client';
import { useActionState, type ReactNode } from 'react';
import type { ActionState } from '@/app/orders/actions';

export function ActionForm({ action, children, className }: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>; children: ReactNode; className?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className={className}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {state.error && <p role="alert" className="w-full text-sm text-brand-orange-text">{state.error}</p>}
      {state.ok && !pending && <p role="status" className="w-full text-sm text-success">Saved.</p>}
    </form>
  );
}
