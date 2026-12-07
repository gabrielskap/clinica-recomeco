// Estado da demonstração: um único store persistido no localStorage.
// `act(recipe)` aplica mutações no estilo do protótipo original usando immer.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { produce } from 'immer';
import { seed } from '@/data/seed';
import { STORAGE_KEY } from '@/data/constants';
import type { DemoState } from '@/data/types';

interface DemoStore {
  s: DemoState;
  act: (recipe: (draft: DemoState) => void) => void;
  reset: () => void;
}

const memory: Record<string, string> = {};
const safeStorage = createJSONStorage(() => {
  try {
    const k = '__recomeco_test__';
    localStorage.setItem(k, k);
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    // Navegação privada ou armazenamento bloqueado: mantém em memória.
    return {
      getItem: (k: string) => memory[k] ?? null,
      setItem: (k: string, v: string) => void (memory[k] = v),
      removeItem: (k: string) => void delete memory[k],
    };
  }
});

export const useDemo = create<DemoStore>()(
  persist(
    (set) => ({
      s: seed(),
      act: (recipe) => set((st) => ({ s: produce(st.s, recipe) })),
      reset: () => set({ s: seed() }),
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: safeStorage,
      partialize: (st) => ({ s: st.s }),
    },
  ),
);

/** Estado atual (somente leitura) dentro de componentes. */
export const useS = () => useDemo((st) => st.s);
/** Leitura fora de componentes (ações, validações). */
export const getS = () => useDemo.getState().s;
/** Aplica uma mutação ao estado persistido. */
export const act = (recipe: (draft: DemoState) => void) => useDemo.getState().act(recipe);
