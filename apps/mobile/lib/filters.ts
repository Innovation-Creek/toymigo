import type { ProductFilters, ProductSort } from '@toymigo/api';
import { toPesewas } from '@toymigo/core';
import { create } from 'zustand';

// Filters shared by Search, Category and the Filters sheet. Session-only (not persisted).
export interface FilterState {
  category?: string; seats: number[]; batteryVoltages: number[]; features: string[]; colours: string[];
  minCedis: string; maxCedis: string; sort: ProductSort;
}
export const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'popular', label: 'Popular' }, { value: 'newest', label: 'Newest' }, { value: 'price', label: 'Price' },
];

const EMPTY: FilterState = { seats: [], batteryVoltages: [], features: [], colours: [], minCedis: '', maxCedis: '', sort: 'popular' };

interface FilterStore extends FilterState {
  set: (patch: Partial<FilterState>) => void;
  toggle: <K extends 'seats' | 'batteryVoltages' | 'features' | 'colours'>(key: K, value: FilterState[K][number]) => void;
  reset: () => void;
}
export const useFilters = create<FilterStore>()((set) => ({
  ...EMPTY,
  set: (patch) => set(patch),
  toggle: (key, value) => set((s) => {
    const list = s[key] as unknown[];
    return { [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] } as Partial<FilterState>;
  }),
  reset: () => set({ ...EMPTY }),
}));

const cedis = (v: string) => {
  if (!v.trim()) return undefined;
  try { return toPesewas(v); } catch { return undefined; } // half-typed amounts are ignored, not an error
};

/** Store state → API filters; blank or malformed prices are ignored. */
export function toProductFilters(s: FilterState, overrides: Partial<ProductFilters> = {}): ProductFilters {
  const min = cedis(s.minCedis); const max = cedis(s.maxCedis);
  return {
    sort: s.sort,
    ...(s.category ? { categorySlug: s.category } : {}),
    ...(s.seats.length ? { seats: s.seats } : {}),
    ...(s.batteryVoltages.length ? { batteryVoltages: s.batteryVoltages } : {}),
    ...(s.features.length ? { features: s.features } : {}),
    ...(s.colours.length ? { colours: s.colours } : {}),
    ...(min !== undefined ? { minPesewas: min } : {}),
    ...(max !== undefined ? { maxPesewas: max } : {}),
    ...overrides,
  };
}

/** Number of active filters (category and sort excluded), for the badge on filter buttons. */
export const activeFilterCount = (s: FilterState) =>
  s.seats.length + s.batteryVoltages.length + s.features.length + s.colours.length + (s.minCedis.trim() ? 1 : 0) + (s.maxCedis.trim() ? 1 : 0);
