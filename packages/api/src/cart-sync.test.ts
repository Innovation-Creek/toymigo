import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startCartSync, type SavedCartLine } from './cart-sync.ts';

type Save = (lines: SavedCartLine[], merge: boolean) => Promise<SavedCartLine[]>;

function harness(saved: SavedCartLine[] = []) {
  let lines: SavedCartLine[] = [{ variantId: 'device', quantity: 1 }];
  const listeners = new Set<() => void>();
  const calls: [SavedCartLine[], boolean][] = [];
  const save = vi.fn<Save>(async (l, merge) => {
    calls.push([l, merge]);
    return merge ? [...saved, ...l] : l;
  });
  const store = {
    get: () => lines,
    set: (next: SavedCartLine[]) => { lines = next; listeners.forEach((f) => f()); },
    subscribe: (f: () => void) => { listeners.add(f); return () => listeners.delete(f); },
  };
  return { store, save, calls, lines: () => lines };
}

describe('startCartSync', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('merges the device cart with the saved cart at sign-in and shows the result', async () => {
    const h = harness([{ variantId: 'saved', quantity: 2 }]);
    startCartSync({ save: h.save, ...h.store, debounceMs: 500 });
    await vi.runAllTimersAsync();
    expect(h.calls).toEqual([[[{ variantId: 'device', quantity: 1 }], true]]);
    expect(h.lines()).toEqual([{ variantId: 'saved', quantity: 2 }, { variantId: 'device', quantity: 1 }]);
  });

  it('saves later changes once, after they settle', async () => {
    const h = harness();
    startCartSync({ save: h.save, ...h.store, debounceMs: 500 });
    await vi.runAllTimersAsync();
    h.store.set([{ variantId: 'a', quantity: 1 }]);
    h.store.set([{ variantId: 'a', quantity: 2 }]);
    await vi.advanceTimersByTimeAsync(499);
    expect(h.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(h.calls.at(-1)).toEqual([[{ variantId: 'a', quantity: 2 }], false]);
  });

  it('does not save the merged cart back as a change', async () => {
    const h = harness([{ variantId: 'saved', quantity: 2 }]);
    startCartSync({ save: h.save, ...h.store, debounceMs: 500 });
    await vi.runAllTimersAsync();
    expect(h.calls).toHaveLength(1);
  });

  it('stops saving after it is stopped (sign-out)', async () => {
    const h = harness();
    const stop = startCartSync({ save: h.save, ...h.store, debounceMs: 500 });
    await vi.runAllTimersAsync();
    stop();
    h.store.set([{ variantId: 'a', quantity: 1 }]);
    await vi.runAllTimersAsync();
    expect(h.calls).toHaveLength(1);
  });

  it('keeps the device cart and reports when saving fails', async () => {
    const h = harness();
    const onError = vi.fn();
    h.save.mockRejectedValueOnce(new Error('offline'));
    startCartSync({ save: h.save, ...h.store, debounceMs: 500, onError });
    await vi.runAllTimersAsync();
    expect(h.lines()).toEqual([{ variantId: 'device', quantity: 1 }]);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'offline' }));
  });

  it('keeps an item added while the sign-in merge is still saving', async () => {
    const h = harness([{ variantId: 'saved', quantity: 2 }]);
    startCartSync({ save: h.save, ...h.store, debounceMs: 500 });
    h.store.set([{ variantId: 'device', quantity: 1 }, { variantId: 'late', quantity: 1 }]);
    await vi.runAllTimersAsync();
    expect(h.lines()).toContainEqual({ variantId: 'late', quantity: 1 });
  });

  it('merges again on the next change after a failed merge, never replacing the saved cart', async () => {
    const h = harness([{ variantId: 'saved', quantity: 2 }]);
    h.save.mockRejectedValueOnce(new Error('offline'));
    startCartSync({ save: h.save, ...h.store, debounceMs: 500, onError: () => {} });
    await vi.runAllTimersAsync();
    h.store.set([{ variantId: 'a', quantity: 1 }]);
    await vi.runAllTimersAsync();
    expect(h.calls.every(([, merge]) => merge)).toBe(true);
    expect(h.lines()).toContainEqual({ variantId: 'saved', quantity: 2 });
  });
});
