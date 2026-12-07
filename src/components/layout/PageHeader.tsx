import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { APP_NAME } from '@/data/constants';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}

/**
 * Cabeçalho padrão de página: trilha, H1 único (recebe o foco na troca de rota),
 * descrição e ações principais.
 */
export function PageHeader({
  title,
  docTitle,
  description,
  actions,
  crumbs,
  meta,
}: {
  title: ReactNode;
  docTitle?: string;
  description?: ReactNode;
  actions?: ReactNode;
  crumbs?: Array<[string, string?]>;
  meta?: ReactNode;
}) {
  useDocumentTitle(docTitle ?? (typeof title === 'string' ? title : ''));
  return (
    <header className="mb-6">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Trilha de navegação" className="mb-2">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            {crumbs.map(([label, to], i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden="true" />}
                {to ? (
                  <Link to={to} className="text-muted no-underline hover:text-primary hover:underline">
                    {label}
                  </Link>
                ) : (
                  <span aria-current="page">{label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 id="page-title" tabIndex={-1} className="text-[26px] leading-tight tracking-tight sm:text-[28px]">
            {title}
          </h1>
          {description && <p className="mt-1.5 max-w-3xl text-[15px] text-muted">{description}</p>}
          {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** Barra de filtros acima de listas. */
export function Toolbar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      {children}
      {summary && (
        <p className="ml-auto pb-2.5 text-sm text-muted" aria-live="polite">
          {summary}
        </p>
      )}
    </div>
  );
}
