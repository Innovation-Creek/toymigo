export interface SavedCartLine { variantId: string; quantity: number }

interface CartSyncOptions {
  /** saveCart bound to the signed-in client. */
  save: (lines: SavedCartLine[], merge: boolean) => Promise<SavedCartLine[]>;
  get: () => SavedCartLine[];
  set: (lines: SavedCartLine[]) => void;
  subscribe: (listener: () => void) => () => void;
  debounceMs?: number;
  onError?: (error: Error) => void;
}

/**
 * While a customer is signed in: merge the device cart with the saved one, then save each change
 * once it settles. The device cart stays the working copy, so a failed save loses nothing.
 * Returns a stop function for sign-out.
 */
export function startCartSync({ save, get, set, subscribe, debounceMs = 800, onError }: CartSyncOptions): () => void {
  let stopped = false;
  let merged = false;
  let mergeFailed = false;
  let applying = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const report = (e: unknown) => onError?.(e instanceof Error ? e : new Error(String(e)));

  // Until a merge succeeds, never replace the saved cart: a later change retries the merge.
  const merge = (): void => {
    const sent = get();
    save(sent, true).then((lines) => {
      if (stopped) return;
      if (get() !== sent) { merge(); return; } // changed while saving: merge the newer device cart
      applying = true;
      set(lines);
      applying = false;
      merged = true;
    }, (e: unknown) => { mergeFailed = true; report(e); });
  };

  const unsubscribe = subscribe(() => {
    if (applying || stopped) return;
    if (!merged) {
      if (mergeFailed) { mergeFailed = false; merge(); }
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => { save(get(), false).catch(report); }, debounceMs);
  });

  merge();

  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
  };
}
