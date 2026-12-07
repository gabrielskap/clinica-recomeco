// Estado de interface que não precisa persistir (painéis abertos, assistente do WhatsApp).
import { create } from 'zustand';

export interface BotState {
  conv: string;
  step: number;
  d: { nome?: string; papel?: string; servico?: string; venda?: string | null; prof?: string; data?: string; hora?: string };
}

interface UIStore {
  scriptOpen: boolean;
  menuOpen: boolean;
  bot: BotState | null;
  set: (p: Partial<Omit<UIStore, 'set'>>) => void;
}
export const useUI = create<UIStore>((set) => ({
  scriptOpen: false,
  menuOpen: false,
  bot: null,
  set: (p) => set(p),
}));
