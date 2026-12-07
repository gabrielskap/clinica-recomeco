// Gerenciador global de modais: qualquer tela abre um modal pelo nome.
import type { ComponentType } from 'react';
import { create } from 'zustand';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = Record<string, any>;
export interface ModalProps<D extends Data = Data> {
  d: D;
  onClose: () => void;
}

const registry: Record<string, ComponentType<ModalProps>> = {};
const useModal = create<{ k: string | null; d: Data; n: number }>(() => ({ k: null, d: {}, n: 0 }));

/** Registra um componente de modal (chamado no carregamento de cada módulo). */
export function registerModal<D extends Data>(k: string, c: ComponentType<ModalProps<D>>) {
  registry[k] = c as unknown as ComponentType<ModalProps>;
}
export function openModal(k: string, d: Data = {}) {
  useModal.setState((s) => ({ k, d, n: s.n + 1 }));
}
export function closeModal() {
  useModal.setState({ k: null, d: {} });
}

export function ModalHost() {
  const { k, d, n } = useModal();
  if (!k) return null;
  const C = registry[k];
  if (!C) return null;
  return <C key={n} d={d} onClose={closeModal} />;
}
