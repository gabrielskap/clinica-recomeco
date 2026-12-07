import { Plus, Trash2 } from 'lucide-react';
import type { Answer, Pergunta } from '@/data/types';
import { Button, Checkbox, ChoiceGroup, Field, Input, Textarea, cn } from '@/components/ui';

/** Renderiza uma pergunta de formulário com o controle acessível adequado ao tipo. */
export function QuestionField({
  q,
  value,
  onChange,
  invalid,
  prefix,
  large,
}: {
  q: Pergunta;
  value: Answer | undefined;
  onChange: (v: Answer) => void;
  invalid?: boolean;
  prefix: string;
  large?: boolean;
}) {
  const id = `${prefix}-${q.id}`;
  const err = invalid ? 'Resposta obrigatória.' : null;
  const ns = q.naoSei ? ['Não sei'] : [];
  if (q.tipo === 'sn' || q.tipo === 'snna' || q.tipo === 'unica') {
    const opts = q.tipo === 'sn' ? ['Sim', 'Não', ...ns] : q.tipo === 'snna' ? ['Sim', 'Não', 'Não se aplica', ...ns] : [...q.opcoes, ...ns];
    const many = opts.length > 6;
    return (
      <div id={id} tabIndex={-1}>
        <ChoiceGroup legend={q.texto} name={id} type="radio" options={opts} value={value as string} onChange={(v) => onChange(v)} required={q.obrig} error={err} large={large} columns={many} />
      </div>
    );
  }
  if (q.tipo === 'multipla') {
    return (
      <div id={id} tabIndex={-1}>
        <ChoiceGroup
          legend={q.texto}
          hint="Marque quantas quiser."
          name={id}
          type="checkbox"
          options={[...q.opcoes, ...ns]}
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={(v) => onChange(v)}
          required={q.obrig}
          error={err}
          large={large}
        />
      </div>
    );
  }
  if (q.tipo === 'texto') {
    return (
      <Field label={q.texto} id={id} required={q.obrig} error={err}>
        <Textarea rows={3} value={(value as string) || ''} onChange={(e) => onChange(e.target.value)} className={cn(large && 'text-[18px]')} />
      </Field>
    );
  }
  if (q.tipo === 'data') {
    const nao = value === 'Não sei';
    return (
      <div>
        <Field label={q.texto} id={id} required={q.obrig} error={err}>
          <Input type="date" value={value && !nao ? (value as string) : ''} disabled={nao} onChange={(e) => onChange(e.target.value)} className={cn('max-w-60', large && 'min-h-13 text-[18px]')} />
        </Field>
        {q.naoSei && <Checkbox className="mt-2" label="Não sei a data" checked={nao} onChange={(e) => onChange(e.target.checked ? 'Não sei' : '')} />}
      </div>
    );
  }
  // lista repetível
  const rows: string[][] = Array.isArray(value) && value.length ? (value as string[][]) : [q.campos.map(() => '')];
  const setCell = (ri: number, ci: number, v: string) => {
    const n = rows.map((r) => [...r]);
    n[ri][ci] = v;
    onChange(n);
  };
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={invalid ? `${id}-err` : undefined}>
      <legend className="mb-2 text-sm font-bold">
        {q.texto}
        {q.obrig && <span className="ml-1 font-normal text-muted">(obrigatório)</span>}
      </legend>
      <div className="space-y-2">
        {rows.map((r, ri) => (
          <div key={ri} className="rounded-lg border border-line bg-surface p-3">
            <p className="sr-only">Item {ri + 1}</p>
            <div className={cn('grid gap-3', q.campos.length >= 3 ? 'sm:grid-cols-3' : q.campos.length === 2 ? 'sm:grid-cols-2' : '')}>
              {q.campos.map((c, ci) => (
                <Field key={ci} label={`${c}${rows.length > 1 ? ` (item ${ri + 1})` : ''}`} id={`${id}-${ri}-${ci}`}>
                  <Input value={r[ci] || ''} onChange={(e) => setCell(ri, ci, e.target.value)} />
                </Field>
              ))}
            </div>
            {rows.length > 1 && (
              <Button size="sm" variant="ghost" className="mt-2" icon={<Trash2 />} onClick={() => onChange(rows.filter((_, i) => i !== ri))}>
                Remover item {ri + 1}
              </Button>
            )}
          </div>
        ))}
      </div>
      <Button size="sm" className="mt-2" icon={<Plus />} onClick={() => onChange([...rows, q.campos.map(() => '')])}>
        Adicionar {q.campos[0]?.toLowerCase() || 'item'}
      </Button>
      {invalid && (
        <p id={`${id}-err`} className="mt-1.5 text-sm font-bold text-danger">
          Resposta obrigatória.
        </p>
      )}
    </fieldset>
  );
}

export function isEmptyAnswer(q: Pergunta, v: Answer | undefined) {
  return v == null || v === '' || (Array.isArray(v) && (!v.length || (q.tipo === 'lista' && !(v as string[][]).some((row) => row.some(Boolean)))));
}
