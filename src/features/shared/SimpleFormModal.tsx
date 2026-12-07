import { useState } from 'react';
import { Button, Field, FormErrorSummary, Input, Modal, Select, Textarea } from '@/components/ui';

export interface SimpleField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'select' | 'textarea' | 'color';
  options?: Array<[string, string]>;
  required?: boolean;
  hint?: string;
  half?: boolean;
}
type D = Record<string, string>;

/** Modal de formulário simples e acessível (rótulos, obrigatórios, resumo de erros). */
export function SimpleFormModal({
  title,
  description,
  fields,
  initial,
  validate,
  onSubmit,
  submitLabel = 'Salvar',
  onClose,
}: {
  title: string;
  description?: string;
  fields: SimpleField[];
  initial: D;
  validate?: (d: D) => Array<{ field: string; message: string }>;
  onSubmit: (d: D) => void;
  submitLabel?: string;
  onClose: () => void;
}) {
  const [d, setD] = useState<D>(initial);
  const [errs, setErrs] = useState<Array<{ field: string; message: string }>>([]);
  const fid = (n: string) => `sf-${n}`;
  const submit = () => {
    const req = fields.filter((f) => f.required && !(d[f.name] || '').trim()).map((f) => ({ field: f.name, message: `Informe: ${f.label.toLowerCase()}.` }));
    const e = [...req, ...(validate?.(d) ?? [])];
    if (e.length) return setErrs(e);
    onSubmit(d);
  };
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={submit}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={errs.map((e) => ({ field: fid(e.field), message: e.message }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const err = errs.find((e) => e.field === f.name)?.message ?? null;
          const v = d[f.name] ?? '';
          const set = (x: string) => setD((o) => ({ ...o, [f.name]: x }));
          return (
            <Field key={f.name} label={f.label} id={fid(f.name)} required={f.required} hint={f.hint} error={err} className={f.half ? '' : 'sm:col-span-2'}>
              {f.type === 'select' ? (
                <Select value={v} onChange={(e) => set(e.target.value)} options={f.options} />
              ) : f.type === 'textarea' ? (
                <Textarea rows={3} value={v} onChange={(e) => set(e.target.value)} />
              ) : (
                <Input type={f.type || 'text'} value={v} onChange={(e) => set(e.target.value)} className={f.type === 'color' ? 'h-11 max-w-24 p-1' : ''} />
              )}
            </Field>
          );
        })}
      </div>
    </Modal>
  );
}
