import { useRef, type ReactNode } from 'react';
import { Dialog as D } from 'radix-ui';
import { X } from 'lucide-react';
import { create } from 'zustand';
import { Button, IconButton } from './Button';
import { cn } from './cn';

/**
 * O Radix só devolve o foco a um Dialog.Trigger. Como nossos modais abrem por estado,
 * guardamos o elemento focado na abertura e devolvemos o foco a ele ao fechar.
 */
function useReturnFocus(open: boolean) {
  const target = useRef<HTMLElement | null>(null);
  const was = useRef(false);
  if (open && !was.current && typeof document !== 'undefined') target.current = document.activeElement as HTMLElement | null;
  was.current = open;
  return (e: Event) => {
    e.preventDefault();
    const el = target.current;
    const dest = el && el.isConnected && el !== document.body ? el : document.getElementById('page-title');
    dest?.focus();
  };
}

const sizes = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

/**
 * Modal acessível (Radix): prende o foco, fecha com Esc, devolve o foco a quem abriu
 * e liga título/descrição por aria-labelledby/aria-describedby.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocus,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof sizes;
  /** seletor do elemento que recebe o foco ao abrir */
  initialFocus?: string;
}) {
  const onCloseAutoFocus = useReturnFocus(open);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-fade-in bg-ink/40 backdrop-blur-[2px]" />
        <D.Content
          onCloseAutoFocus={onCloseAutoFocus}
          onOpenAutoFocus={(e) => {
            if (!initialFocus) return;
            const el = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(initialFocus);
            if (el) {
              e.preventDefault();
              el.focus();
            }
          }}
          className={cn(
            'fixed inset-x-3 top-[4vh] z-50 mx-auto flex max-h-[92vh] animate-pop-in flex-col rounded-2xl bg-white shadow-[var(--shadow-pop)] focus:outline-none',
            sizes[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div className="min-w-0">
              <D.Title className="text-xl font-bold">{title}</D.Title>
              {description ? (
                <D.Description className="mt-1 text-[15px] text-muted">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">Janela de diálogo</D.Description>
              )}
            </div>
            <D.Close asChild>
              <IconButton label="Fechar" variant="ghost" className="-mr-2 text-muted">
                <X />
              </IconButton>
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface px-6 py-4 rounded-b-2xl">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Painel lateral (gaveta) com o mesmo comportamento de foco do modal. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  side = 'right',
  width = 'max-w-md',
  footer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  side?: 'left' | 'right';
  width?: string;
  footer?: ReactNode;
}) {
  const onCloseAutoFocus = useReturnFocus(open);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-fade-in bg-ink/30" />
        <D.Content
          onCloseAutoFocus={onCloseAutoFocus}
          className={cn(
            'fixed inset-y-0 z-50 flex w-full animate-slide-in flex-col bg-white shadow-[var(--shadow-pop)] focus:outline-none',
            width,
            side === 'right' ? 'right-0 border-l border-line' : 'left-0 border-r border-line',
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <D.Title className="text-lg font-bold">{title}</D.Title>
              {description ? (
                <D.Description className="mt-0.5 text-sm text-muted">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">Painel lateral</D.Description>
              )}
            </div>
            <D.Close asChild>
              <IconButton label="Fechar painel" variant="ghost" className="-mr-2 text-muted">
                <X />
              </IconButton>
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

// ---------- Confirmação global ----------
interface ConfirmReq {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}
const useConfirm = create<{ req: ConfirmReq | null }>(() => ({ req: null }));

/** Pede confirmação antes de uma ação (ex.: destrutiva). */
export function confirmAction(req: ConfirmReq) {
  useConfirm.setState({ req });
}

export function ConfirmHost() {
  const req = useConfirm((s) => s.req);
  const close = () => useConfirm.setState({ req: null });
  return (
    <Modal
      open={!!req}
      onOpenChange={(o) => !o && close()}
      size="sm"
      title={req?.title ?? ''}
      initialFocus="[data-confirm-cancel]"
      footer={
        <>
          <Button data-confirm-cancel onClick={close}>
            Voltar
          </Button>
          <Button
            variant={req?.danger ? 'danger-solid' : 'primary'}
            onClick={() => {
              const fn = req?.onConfirm;
              close();
              fn?.();
            }}
          >
            {req?.confirmLabel ?? 'Confirmar'}
          </Button>
        </>
      }
    >
      <div className="text-[15px] leading-relaxed">{req?.message}</div>
    </Modal>
  );
}
