'use client';
import { askAssistant, CheckoutError } from '@toymigo/api';
import { replyParts, type AssistantTurn } from '@toymigo/core';
import { useEffect, useRef, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

const GREETING = 'Hi! I can help you choose a ride-on, check prices, stock and delivery, or find your order. What would you like to know?';

/** Only links back to this site are made clickable; anything else stays as text. */
function Reply({ text }: { text: string }) {
  return (
    <>
      {replyParts(text).map((p, i) => (p.href && new URL(p.href).origin === window.location.origin
        ? <a key={i} href={p.href} className="font-semibold text-brand-blue underline">{p.href.replace(window.location.origin, '')}</a>
        : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** "Ask ToyMigo": the shopping assistant (AD-24) in a panel on every page. Chats live only in this tab. */
export function AssistantChat() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns, busy]);

  async function send() {
    const question = draft.trim().slice(0, 1000);
    if (!question || busy) return;
    const asked: AssistantTurn[] = [...turns, { role: 'user', content: question }];
    setTurns(asked);
    setDraft('');
    setError(null);
    setBusy(true);
    try {
      // The server takes up to 20 turns; an odd-length tail of an alternating list starts with the customer.
      const reply = await askAssistant(browserClient(), asked.slice(-19));
      setTurns([...asked, { role: 'assistant', content: reply }]);
    } catch (e) {
      // Take the question back so the conversation still alternates, and let them try again.
      setTurns(turns);
      setDraft(question);
      setError(e instanceof CheckoutError ? e.message : 'Sorry, something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 h-12 rounded-full bg-brand-blue px-5 font-semibold text-white shadow-lg">
        Ask ToyMigo
      </button>
    );
  }

  return (
    <section role="dialog" aria-label="ToyMigo shopping assistant" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
      className="fixed bottom-4 right-4 z-40 flex max-h-[80vh] w-[min(24rem,calc(100vw-2rem))] flex-col rounded-2xl border border-border bg-surface shadow-xl">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-semibold">Ask ToyMigo</h2>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close the assistant" className="h-9 rounded-full px-3 text-sm font-semibold">Close</button>
      </header>
      <div role="log" aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-3 text-sm">
        <p className="self-start whitespace-pre-wrap rounded-2xl bg-cream px-3 py-2">{GREETING}</p>
        {turns.map((t, i) => (
          <p key={i} className={`whitespace-pre-wrap rounded-2xl px-3 py-2 ${t.role === 'user' ? 'self-end bg-brand-blue text-white' : 'self-start bg-cream'}`}>
            {t.role === 'assistant' ? <Reply text={t.content} /> : t.content}
          </p>
        ))}
        {busy && <p className="self-start text-ink-subtle">Checking…</p>}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="px-4 pb-2 text-sm text-brand-orange-text">{error}</p>}
      <form className="flex items-end gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <label htmlFor="assistant-question" className="sr-only">Your question</label>
        <textarea id="assistant-question" ref={input} rows={2} maxLength={1000} value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
          placeholder="e.g. Which ride-on suits a 3-year-old?" className="flex-1 resize-none rounded-xl border border-border p-2 text-sm" />
        <button type="submit" disabled={busy || !draft.trim()} className="h-11 rounded-full bg-brand-blue px-5 font-semibold text-white disabled:opacity-50">Send</button>
      </form>
      <p className="px-4 pb-3 text-xs text-ink-subtle">Answers come from an AI assistant and our catalogue. Please don&apos;t share card numbers or PINs.</p>
    </section>
  );
}
