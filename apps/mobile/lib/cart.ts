import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// Offline-tolerant device cart: IDs and quantities only; prices come from the server.
export interface CartLine { variantId: string; quantity: number }
interface CartState {
  lines: CartLine[]; promoCode: string;
  add: (variantId: string, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  setPromo: (code: string) => void;
  clear: () => void;
}
const clamp = (n: number) => Math.max(1, Math.min(10, Math.trunc(n)));

export const useCart = create<CartState>()(persist((set) => ({
  lines: [], promoCode: '',
  add: (variantId, quantity = 1) => set((s) => {
    const found = s.lines.find((l) => l.variantId === variantId);
    return { lines: found ? s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(l.quantity + quantity) } : l)) : [...s.lines, { variantId, quantity: clamp(quantity) }].slice(0, 20) };
  }),
  setQuantity: (variantId, quantity) => set((s) => ({ lines: s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clamp(quantity) } : l)) })),
  remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
  setPromo: (promoCode) => set({ promoCode }),
  clear: () => set({ lines: [], promoCode: '' }),
}), { name: 'toymigo-cart', storage: createJSONStorage(() => AsyncStorage) }));

interface PrefsState { onboarded: boolean; finishOnboarding: () => void }
export const usePrefs = create<PrefsState>()(persist((set) => ({
  onboarded: false, finishOnboarding: () => set({ onboarded: true }),
}), { name: 'toymigo-prefs', storage: createJSONStorage(() => AsyncStorage) }));
