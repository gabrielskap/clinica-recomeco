import { useEffect, useId, useRef, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useMatch, useNavigate } from 'react-router';
import { DropdownMenu } from 'radix-ui';
import { Check, ChevronDown, ListChecks, LogOut, Menu, RotateCcw } from 'lucide-react';
import { useDemo, useS, act, getS } from '@/store';
import { useUI } from '@/store/ui';
import { can, fdLongSafe, initials, log, me, perfil } from './shellUtils';
import { NAV, ROUTE_MOD, SAAS_NAV } from './nav';
import { Logo } from '@/components/layout/Logo';
import { Avatar, Badge, Button, IconButton, Sheet, confirmAction, toast, cn } from '@/components/ui';
import { DemoScript } from '@/features/roteiro/DemoScript';
import { ModalHost } from '@/features/modals';
import '@/features/registry';

export function SkipLink() {
  return (
    <a
      href="#conteudo"
      onClick={(e) => {
        e.preventDefault();
        const el = document.getElementById('conteudo');
        el?.focus();
        el?.scrollIntoView();
      }}
      className="fixed top-2 left-2 z-[100] -translate-y-24 rounded-lg bg-primary px-4 py-3 font-bold text-white no-underline shadow-lg transition-transform focus:translate-y-0 focus:text-white"
    >
      Pular para o conteúdo
    </a>
  );
}

/** Na troca de rota: move o foco para o H1 e anuncia a nova página. */
export function RouteAnnouncer() {
  const { pathname } = useLocation();
  const first = useRef(true);
  const live = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const h = setTimeout(() => {
      const h1 = document.getElementById('page-title') ?? document.getElementById('conteudo');
      h1?.focus({ preventScroll: true });
      if (live.current) live.current.textContent = 'Página carregada: ' + document.title;
    }, 60);
    return () => clearTimeout(h);
  }, [pathname]);
  return <p ref={live} className="sr-only" aria-live="polite" aria-atomic="true" />;
}

function useSwitchUser() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  return (id: string) => {
    act((s) => {
      s.ui.user = id;
    });
    const s = getS();
    const u = me(s);
    useUI.getState().set({ menuOpen: false });
    toast(`Perfil ativo: ${u.nome} · ${perfil(s).nome}`, 'info');
    const seg = pathname.split('/')[1];
    if (u.perfil === 'familiar') nav('/portal');
    else if (u.perfil === 'saas') nav('/saas');
    else if (['l', 'portal', 'saas', ''].includes(seg) || (ROUTE_MOD[seg] && !can(s, ROUTE_MOD[seg]))) nav('/painel');
  };
}

export function useDemoActions() {
  const nav = useNavigate();
  return {
    reset: () =>
      confirmAction({
        title: 'Restaurar a demonstração?',
        message: 'Todos os registros voltam ao estado inicial, com nova data-base igual a hoje. Esta ação não pode ser desfeita.',
        confirmLabel: 'Restaurar',
        danger: true,
        onConfirm: () => {
          useDemo.getState().reset();
          useUI.getState().set({ scriptOpen: false, bot: null });
          nav('/login');
          toast('Demonstração restaurada para a base inicial.');
        },
      }),
    logout: () => {
      act((s) => {
        log(s, 'Saída (demonstração)', me(s).nome);
        s.ui.logged = false;
      });
      useUI.getState().set({ scriptOpen: false, menuOpen: false });
      nav('/login');
    },
  };
}

export function ProfileMenu({ compact }: { compact?: boolean }) {
  const s = useS();
  const u = me(s);
  const switchUser = useSwitchUser();
  const { logout } = useDemoActions();
  const users = s.usuarios.filter((x) => x.status === 'ativo');
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="flex min-h-11 items-center gap-2.5 rounded-lg border border-transparent px-2 text-left hover:border-line hover:bg-surface"
        >
          <Avatar name={u.nome} initials={initials(u.nome)} size="sm" />
          <span className="sr-only">Perfil ativo: </span>
          <span className={cn('min-w-0 leading-tight', compact ? 'sr-only' : 'sr-only lg:not-sr-only lg:block')}>
            <span className="block max-w-[180px] truncate text-sm font-bold">{u.nome}</span>
            <span className="block max-w-[180px] truncate text-[12px] text-muted">{perfil(s).nome}</span>
          </span>
          <span className="sr-only">, trocar perfil ou sair</span>
          <ChevronDown className="size-4 text-muted" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 w-80 animate-pop-in rounded-xl border border-line bg-white p-1.5 shadow-[var(--shadow-pop)]">
          <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-[12px] font-bold tracking-wide text-muted uppercase">Trocar perfil da demonstração</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={u.id} onValueChange={switchUser}>
            {users.map((x) => (
              <DropdownMenu.RadioItem
                key={x.id}
                value={x.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 outline-none select-none data-[highlighted]:bg-primary-soft"
              >
                <Avatar name={x.nome} initials={initials(x.nome)} size="sm" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-sm font-bold">{x.nome}</span>
                  <span className="block truncate text-[12px] text-muted">{s.perfis.find((p) => p.id === x.perfil)?.nome}</span>
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check className="size-4 text-primary" aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1.5 h-px bg-line" />
          <DropdownMenu.Item
            onSelect={logout}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm font-bold outline-none select-none data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger"
          >
            <LogOut className="size-4" aria-hidden="true" /> Sair
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Topbar({ external, onMenu, painel = false }: { external?: boolean; onMenu?: () => void; painel?: boolean }) {
  const s = useS();
  const setUI = useUI((x) => x.set);
  const { reset } = useDemoActions();
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="flex h-full items-center gap-2 px-3 sm:gap-3 sm:px-5">
        {!external && onMenu && (
          <IconButton label="Abrir menu de navegação" onClick={onMenu} className="text-ink lg:hidden" variant="ghost">
            <Menu className="!size-5" />
          </IconButton>
        )}
        <Logo />
        <span className="ml-1 hidden sm:block">
          <Badge tone="warning">Ambiente de demonstração</Badge>
        </span>
        {!painel && (
          <span className="ml-2 hidden text-sm text-muted xl:inline" title="Data-base da demonstração">
            Hoje: {fdLongSafe(s.baseDate)}
          </span>
        )}
        <span className="flex-1" />
        <Button
          size="sm"
          variant="soft"
          icon={<ListChecks />}
          onClick={() => setUI({ scriptOpen: true })}
          aria-haspopup="dialog"
          className={external ? 'max-sm:w-9 max-sm:px-0 max-sm:pointer-coarse:w-11' : 'max-lg:w-9 max-lg:px-0 max-lg:pointer-coarse:w-11'}
        >
          <span className={external ? 'max-sm:sr-only' : 'max-lg:sr-only'}>Roteiro da demonstração</span>
        </Button>
        <span className="hidden md:block">
          <IconButton label="Restaurar demonstração" size="sm" variant="ghost" className="text-muted" onClick={reset}>
            <RotateCcw />
          </IconButton>
        </span>
        <ProfileMenu />
      </div>
    </header>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const s = useS();
  const u = me(s);
  const { reset } = useDemoActions();
  const navId = useId();
  return (
    <nav aria-label="Navegação principal" className="flex h-full flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-6">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(s, i.mod));
          if (!items.length) return null;
          const groupId = `${navId}-${g.group}`;
          return (
            <div key={g.group}>
              <p className="px-3 pb-2 text-xs font-bold tracking-wider text-muted uppercase" id={groupId}>
                {g.group}
              </p>
              <ul aria-labelledby={groupId} className="space-y-0.5">
                {items.map((i) => (
                  <li key={i.to}>
                    <NavLink
                      to={i.to}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm no-underline transition-colors',
                          isActive
                            ? 'bg-primary-soft font-bold text-primary before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
                            : 'text-muted hover:bg-surface hover:text-ink',
                        )
                      }
                    >
                      <i.icon className="size-[18px] shrink-0" aria-hidden="true" />
                      {i.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {s.config.saas && u.perfil === 'gestora' && (
          <div>
            <p className="px-3 pb-2 text-xs font-bold tracking-wider text-muted uppercase">Opcional</p>
            <SaasLink onNavigate={onNavigate} />
          </div>
        )}
      </div>
      <div className="border-t border-line p-3 md:hidden">
        <Button variant="ghost" size="sm" className="w-full justify-start text-muted" icon={<RotateCcw />} onClick={reset}>
          Restaurar demonstração
        </Button>
      </div>
    </nav>
  );
}

function SaasLink({ onNavigate }: { onNavigate?: () => void }) {
  const nav = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        act((s) => {
          s.ui.user = 'U07';
        });
        onNavigate?.();
        nav('/saas');
      }}
      className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-muted hover:bg-surface hover:text-ink"
    >
      <SAAS_NAV.icon className="size-[18px] shrink-0" aria-hidden="true" />
      {SAAS_NAV.label}
    </button>
  );
}

export function AppShell() {
  const menuOpen = useUI((x) => x.menuOpen);
  const setUI = useUI((x) => x.set);
  const noPainel = useMatch('/painel') !== null;
  return (
    <ShellFrame>
      <Topbar onMenu={() => setUI({ menuOpen: true })} painel={noPainel} />
      <div className="flex min-h-[calc(100dvh-4rem)]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 border-r border-line bg-white lg:block">
          <SideNav />
        </aside>
        <Sheet open={menuOpen} onOpenChange={(o) => setUI({ menuOpen: o })} title="Menu" side="left" width="max-w-xs">
          <div className="-mx-5 -my-4 h-full">
            <SideNav onNavigate={() => setUI({ menuOpen: false })} />
          </div>
        </Sheet>
        <main
          id="conteudo"
          tabIndex={-1}
          className={cn('min-w-0 flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-8 focus:outline-none', noPainel && 'bg-surface')}
        >
          <div className={cn('mx-auto', noPainel ? 'max-w-[1600px]' : 'max-w-[1280px]')}>
            <Outlet />
          </div>
        </main>
      </div>
    </ShellFrame>
  );
}

/** Moldura comum: link de pular, anúncio de rota e o roteiro. */
export function ShellFrame({ children }: { children: ReactNode }) {
  const scriptOpen = useUI((x) => x.scriptOpen);
  const setUI = useUI((x) => x.set);
  return (
    <div className="min-h-dvh bg-white">
      <SkipLink />
      <RouteAnnouncer />
      {children}
      <ModalHost />
      <Sheet
        open={scriptOpen}
        onOpenChange={(o) => setUI({ scriptOpen: o })}
        title="Roteiro da demonstração"
        description="Cada passo troca o perfil e abre a tela certa. Os marcadores ficam verdes quando o registro muda de estado."
        width="max-w-lg"
      >
        <DemoScript />
      </Sheet>
    </div>
  );
}

/** Layout simples (portal da família, SaaS, link externo). */
export function PlainShell({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <ShellFrame>
      <Topbar external />
      <main id="conteudo" tabIndex={-1} className={cn('mx-auto w-full px-4 pt-6 pb-16 sm:px-6 focus:outline-none', narrow ? 'max-w-3xl' : 'max-w-[1280px]')}>
        {children}
      </main>
    </ShellFrame>
  );
}
