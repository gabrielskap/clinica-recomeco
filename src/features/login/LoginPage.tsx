import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowRight, CalendarCheck, HeartPulse, ShieldCheck } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { firstName, initials, log, me } from '@/domain/core';
import { useDocumentTitle } from '@/components/layout/PageHeader';
import { Logo } from '@/components/layout/Logo';
import { Avatar, Badge, Button, Field, FormErrorSummary, Input, toast } from '@/components/ui';
import { SkipLink } from '@/app/AppShell';

export function LoginPage() {
  useDocumentTitle('Entrar');
  const s = useS();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [err, setErr] = useState<{ field: 'lg-email' | 'lg-cod'; message: string } | null>(null);

  if (s.ui.logged) {
    const u = me(s);
    return <Navigate to={u.perfil === 'familiar' ? '/portal' : u.perfil === 'saas' ? '/saas' : '/painel'} replace />;
  }

  const entrar = (id: string) => {
    act((d) => {
      d.ui.user = id;
      d.ui.logged = true;
      log(d, 'Login (demonstração)', me(d).nome);
    });
    const u = me(getS());
    toast(`Bem-vinda(o), ${firstName(u.nome)}.`);
    nav(u.perfil === 'familiar' ? '/portal' : u.perfil === 'saas' ? '/saas' : '/painel');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setErr({ field: 'lg-email', message: 'Informe um e-mail válido, por exemplo helena.prado@example.invalid.' });
    const u = s.usuarios.find((x) => x.email.toLowerCase() === em);
    if (!u) return setErr({ field: 'lg-email', message: 'Nenhum usuário fictício com esse e-mail. Use o acesso rápido para ver os disponíveis.' });
    if (u.status !== 'ativo') return setErr({ field: 'lg-email', message: 'Este usuário está desativado.' });
    if (codigo.trim().toUpperCase() !== 'DEMO') return setErr({ field: 'lg-cod', message: 'Código de acesso incorreto. Na demonstração, use DEMO.' });
    setErr(null);
    entrar(u.id);
  };

  const us = s.usuarios.filter((u) => u.status === 'ativo' && u.perfil !== 'saas');
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <SkipLink />
      <section className="relative hidden overflow-hidden border-r border-line bg-gradient-to-b from-primary-soft to-white px-12 py-12 lg:flex lg:flex-col lg:justify-between" aria-label="Sobre a Clínica Recomeço">
        <Logo />
        <div className="relative z-10 max-w-lg">
          <Badge tone="warning">Ambiente de demonstração</Badge>
          <p className="mt-5 text-[44px] leading-[1.05] font-bold tracking-tight text-ink">Cuidado contínuo depois da alta.</p>
          <p className="mt-4 text-lg text-muted">
            Acompanhamento online de idosos após insuficiência cardíaca, fratura de fêmur e AVC — equipe, família e operação no mesmo lugar.
          </p>
          <ul className="mt-8 space-y-3 text-[15px]">
            {[
              [HeartPulse, 'Três linhas de cuidado com pacotes por especialidade'],
              [CalendarCheck, 'Agenda, teleatendimento e pré-consulta por link'],
              [ShieldCheck, 'Permissões por perfil e histórico de ações'],
            ].map(([Icon, t], i) => {
              const I = Icon as typeof HeartPulse;
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-white text-primary shadow-[var(--shadow-card)]" aria-hidden="true">
                    <I className="size-5" />
                  </span>
                  {t as string}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="relative z-10 text-sm text-muted">Dados sintéticos. Nenhuma informação é enviada; tudo roda neste navegador.</p>
        <svg className="absolute right-[-80px] bottom-24 w-[520px] opacity-60" viewBox="0 0 560 300" aria-hidden="true">
          <path d="M0 220c70 0 90-120 160-120s80 170 150 170 70-110 130-110 70 60 120 60" fill="none" stroke="#1D4ED8" strokeOpacity=".18" strokeWidth="10" strokeLinecap="round" />
          <path d="M0 260c70 0 90-80 160-80s80 120 150 120 70-80 130-80 70 40 120 40" fill="none" stroke="#1D4ED8" strokeOpacity=".1" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </section>

      <main id="conteudo" tabIndex={-1} className="flex flex-col justify-center px-5 py-10 sm:px-10 focus:outline-none">
        <div className="mx-auto w-full max-w-[520px]">
          <div className="mb-8 lg:hidden">
            <Logo />
            <Badge tone="warning" className="mt-4">
              Ambiente de demonstração
            </Badge>
          </div>
          <h1 id="page-title" tabIndex={-1} className="text-[30px] tracking-tight">
            Entrar
          </h1>
          <p className="mt-1.5 mb-6 text-muted">
            Use o e-mail de um usuário fictício e o código <b className="text-ink">DEMO</b>, ou escolha um perfil abaixo.
          </p>
          <form onSubmit={submit} noValidate className="space-y-4">
            <FormErrorSummary errors={err ? [err] : []} />
            <Field label="E-mail" id="lg-email" error={err?.field === 'lg-email' ? err.message : null}>
              <Input type="email" autoComplete="username" placeholder="nome@example.invalid" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Código de acesso da demonstração" id="lg-cod" hint="Na demonstração o código é sempre DEMO." error={err?.field === 'lg-cod' ? err.message : null}>
              <Input autoComplete="off" placeholder="DEMO" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
            </Field>
            <Button type="submit" variant="primary" size="lg" className="w-full" icon={<ArrowRight />}>
              Entrar
            </Button>
          </form>

          <div className="my-7 flex items-center gap-3 text-sm text-muted" role="separator">
            <span className="h-px flex-1 bg-line" />
            ou acesse rapidamente por perfil
            <span className="h-px flex-1 bg-line" />
          </div>
          <h2 className="sr-only">Acesso rápido por perfil</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {us.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => entrar(u.id)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
                >
                  <Avatar name={u.nome} initials={initials(u.nome)} />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[15px] font-bold">{u.nome}</span>
                    <span className="block truncate text-[13px] text-muted">{s.perfis.find((p) => p.id === u.perfil)?.nome}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {s.config.saas && (
            <Button variant="ghost" size="sm" className="mt-4" onClick={() => entrar('U07')}>
              Abrir Visão futura · SaaS
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
