import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';

interface FieldCtx {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
}
const Ctx = createContext<FieldCtx | null>(null);

/**
 * Campo de formulário acessível: rótulo visível, dica e erro ligados por aria-describedby,
 * aria-invalid e marcação de obrigatório em texto.
 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
  id: idProp,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const auto = useId();
  const id = idProp ?? 'f' + auto.replace(/:/g, '');
  const hintId = hint ? id + '-hint' : undefined;
  const errId = error ? id + '-err' : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <Ctx.Provider value={{ id, describedBy, invalid: !!error, required: !!required }}>
      <div className={cn('min-w-0', className)}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-ink">
          {label}
          {required && (
            <span className="ml-1 font-normal text-muted">
              <span aria-hidden="true" className="text-danger">*</span> (obrigatório)
            </span>
          )}
        </label>
        {children}
        {error && (
          <p id={errId} className="mt-1.5 flex items-start gap-1.5 text-sm font-bold text-danger">
            <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-.75 4.5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5V13Z" />
            </svg>
            {error}
          </p>
        )}
        {hint && (
          <p id={hintId} className="mt-1.5 text-[13px] text-muted">
            {hint}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}

function useField() {
  return useContext(Ctx);
}

export const controlCls =
  'w-full min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-base text-ink placeholder:text-[#64748b] transition-colors hover:border-ink/60 disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  const f = useField();
  return (
    <input
      ref={ref}
      
      aria-describedby={f?.describedBy}
      aria-invalid={f?.invalid || undefined}
      aria-required={f?.required || undefined}
      className={cn(controlCls, className)}
      {...rest}
      id={f?.id ?? rest.id}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { options?: Array<[string, string]> }>(
  function Select({ className, options, children, ...rest }, ref) {
    const f = useField();
    return (
      <select
        ref={ref}
        
        aria-describedby={f?.describedBy}
        aria-invalid={f?.invalid || undefined}
        aria-required={f?.required || undefined}
        className={cn(
          controlCls,
          'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%23475569%22%3E%3Cpath%20d%3D%22M5.5%207.5%2010%2012l4.5-4.5%22%20stroke%3D%22%23475569%22%20stroke-width%3D%221.8%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_10px_center] bg-no-repeat pr-9',
          className,
        )}
        {...rest}
        id={f?.id ?? rest.id}
      >
        {options?.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
        {children}
      </select>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows = 4, ...rest },
  ref,
) {
  const f = useField();
  return (
    <textarea
      ref={ref}
      
      rows={rows}
      aria-describedby={f?.describedBy}
      aria-invalid={f?.invalid || undefined}
      aria-required={f?.required || undefined}
      className={cn(controlCls, 'py-2.5 leading-normal', className)}
      {...rest}
      id={f?.id ?? rest.id}
    />
  );
});

/** Caixa de seleção com rótulo clicável grande. */
export function Checkbox({
  label,
  description,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: ReactNode }) {
  const id = useId();
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-line-strong accent-primary disabled:cursor-not-allowed"
        {...rest}
      />
      <label htmlFor={id} className="cursor-pointer leading-snug">
        <span>{label}</span>
        {description && <span className="block text-[13px] text-muted">{description}</span>}
      </label>
    </div>
  );
}

/** Grupo de opções (rádio ou caixa) com fieldset/legend. */
export function ChoiceGroup({
  legend,
  name,
  type,
  options,
  value,
  onChange,
  required,
  error,
  hint,
  large,
  columns,
}: {
  legend: ReactNode;
  name: string;
  type: 'radio' | 'checkbox';
  options: Array<string | [string, ReactNode]>;
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
  required?: boolean;
  error?: string | null;
  hint?: ReactNode;
  large?: boolean;
  columns?: boolean;
}) {
  const gid = useId().replace(/:/g, '');
  const errId = error ? gid + '-err' : undefined;
  const hintId = hint ? gid + '-hint' : undefined;
  const arr = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <fieldset
      className="min-w-0"
      aria-describedby={[errId, hintId].filter(Boolean).join(' ') || undefined}
    >
      <legend className="mb-2 block text-sm font-bold text-ink">
        {legend}
        {required && (
          <span className="ml-1 font-normal text-muted">
            <span aria-hidden="true" className="text-danger">*</span> (obrigatório)
          </span>
        )}
      </legend>
      {hint && (
        <p id={hintId} className="-mt-1 mb-2 text-[13px] text-muted">
          {hint}
        </p>
      )}
      <div className={cn('grid gap-2', columns && 'sm:grid-cols-2')}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          const checked = arr.includes(v);
          const id = `${gid}-${v.replace(/\W+/g, '_')}`;
          return (
            <label
              key={v}
              htmlFor={id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border bg-white px-3.5 transition-colors',
                large ? 'min-h-14 text-[17px]' : 'min-h-11',
                checked ? 'border-primary bg-primary-soft' : 'border-line-strong/50 hover:border-line-strong',
              )}
            >
              <input
                id={id}
                type={type}
                name={name}
                value={v}
                checked={checked}
                onChange={(e) => {
                  if (type === 'radio') onChange(v);
                  else onChange(e.target.checked ? [...arr, v] : arr.filter((x) => x !== v));
                }}
                className="size-5 shrink-0 cursor-pointer accent-primary"
              />
              <span>{l}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errId} className="mt-1.5 text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
