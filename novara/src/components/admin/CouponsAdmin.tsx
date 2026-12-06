import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useDb } from '@/store/db';
import { useToasts } from '@/store/client';
import { adminApi } from '@/services/admin';
import { errorMessage } from '@/lib/errors';
import { currency } from '@/lib/money';
import { formatDate } from '@/lib/format';
import type { Coupon, CouponType } from '@/types';
import { Button } from '@/components/ui/Button';
import { Checkbox, SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Media';

interface CouponForm {
  code: string;
  description: string;
  type: CouponType;
  value: string;
  minSubtotal: string;
  expiresAt: string;
  maxUses: string;
  active: boolean;
}

const emptyForm: CouponForm = { code: '', description: '', type: 'percent', value: '', minSubtotal: '0', expiresAt: '', maxUses: '', active: true };

const toForm = (c: Coupon): CouponForm => ({
  code: c.code,
  description: c.description,
  type: c.type,
  value: String(c.value),
  minSubtotal: String(c.minSubtotal),
  expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
  maxUses: c.maxUses !== undefined ? String(c.maxUses) : '',
  active: c.active,
});

function describe(c: Coupon): string {
  return c.type === 'percent' ? `${c.value}% de descuento` : `${currency.format(c.value)} de descuento`;
}

function CouponDialog({ initial, existingUses, onDone }: { initial?: Coupon; existingUses?: number; onDone: () => void }) {
  const notify = useToasts((s) => s.notify);
  const [form, setForm] = useState<CouponForm>(initial ? toForm(initial) : emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof CouponForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const editing = !!initial;

  const set = <K extends keyof CouponForm>(key: K, value: CouponForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const validate = (): Partial<Record<keyof CouponForm, string>> => {
    const e: Partial<Record<keyof CouponForm, string>> = {};
    if (!editing && !/^[A-Za-z0-9]{4,20}$/.test(form.code.trim())) e.code = 'Entre 4 y 20 letras o números, sin espacios.';
    if (form.description.trim().length < 5) e.description = 'Describí la promoción (mínimo 5 caracteres).';
    const value = Number(form.value);
    if (!form.value || Number.isNaN(value) || value <= 0) e.value = 'Ingresá un valor mayor a cero.';
    else if (form.type === 'percent' && value > 100) e.value = 'El porcentaje no puede superar 100.';
    if (Number.isNaN(Number(form.minSubtotal)) || Number(form.minSubtotal) < 0) e.minSubtotal = 'Ingresá un monto mayor o igual a cero.';
    if (form.maxUses && (!Number.isInteger(Number(form.maxUses)) || Number(form.maxUses) < 1)) e.maxUses = 'Debe ser un entero mayor a cero.';
    if (form.maxUses && existingUses !== undefined && Number(form.maxUses) < existingUses) {
      e.maxUses = `Ya fue usado ${existingUses} veces; el límite no puede ser menor.`;
    }
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setSaving(true);
    try {
      const coupon: Coupon = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        type: form.type,
        value: Number(form.value),
        minSubtotal: Number(form.minSubtotal),
        active: form.active,
        expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : undefined,
        maxUses: form.maxUses ? Number(form.maxUses) : undefined,
        uses: initial?.uses ?? 0,
      };
      await adminApi.saveCoupon(coupon);
      notify('success', editing ? 'Cupón actualizado' : 'Cupón creado', coupon.code);
      onDone();
    } catch (err) {
      notify('error', 'No se pudo guardar el cupón', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <TextField label="Código" value={form.code} disabled={editing} onChange={(e) => set('code', e.target.value.toUpperCase())} error={errors.code} hint={editing ? 'El código no se puede cambiar.' : 'Se guarda en mayúsculas.'} />
      <SelectField label="Tipo de descuento" value={form.type} onChange={(e) => set('type', e.target.value as CouponType)} options={[{ value: 'percent', label: 'Porcentaje (%)' }, { value: 'fixed', label: 'Monto fijo ($)' }]} />
      <div className="sm:col-span-2">
        <TextField label="Descripción (visible para el cliente)" value={form.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      </div>
      <TextField label={form.type === 'percent' ? 'Porcentaje' : 'Monto ($)'} type="number" min={0} step="any" inputMode="decimal" value={form.value} onChange={(e) => set('value', e.target.value)} error={errors.value} />
      <TextField label="Compra mínima ($)" type="number" min={0} step="any" inputMode="decimal" value={form.minSubtotal} onChange={(e) => set('minSubtotal', e.target.value)} error={errors.minSubtotal} />
      <TextField label="Vence el (opcional)" type="date" value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
      <TextField label="Límite de usos (opcional)" type="number" min={1} step={1} inputMode="numeric" value={form.maxUses} onChange={(e) => set('maxUses', e.target.value)} error={errors.maxUses} hint="Vacío = sin límite." />
      <div className="sm:col-span-2">
        <Checkbox label="Cupón activo" checked={form.active} onChange={(v) => set('active', v)} />
      </div>
      <div className="flex gap-3 sm:col-span-2">
        <Button type="submit" loading={saving}>{editing ? 'Guardar cambios' : 'Crear cupón'}</Button>
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  );
}

export function CouponsAdmin() {
  const coupons = useDb((s) => s.coupons);
  const notify = useToasts((s) => s.notify);
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);

  const toggle = async (c: Coupon) => {
    try {
      await adminApi.saveCoupon({ ...c, active: !c.active });
      notify('success', c.active ? 'Cupón desactivado' : 'Cupón activado', c.code);
    } catch (err) {
      notify('error', 'No se pudo cambiar el estado', errorMessage(err));
    }
  };

  const remove = async (c: Coupon) => {
    try {
      await adminApi.deleteCoupon(c.code);
      notify('success', 'Cupón eliminado', c.code);
    } catch (err) {
      notify('error', 'No se pudo eliminar', errorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" aria-hidden /> Nuevo cupón
        </Button>
      </div>

      {coupons.length === 0 ? (
        <EmptyState title="No hay cupones" description="Creá un cupón para ofrecer descuentos a tus clientes." />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">Cupones de descuento</caption>
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-4">Código</th>
                <th scope="col" className="px-5 py-4">Beneficio</th>
                <th scope="col" className="px-5 py-4">Condiciones</th>
                <th scope="col" className="px-5 py-4">Usos</th>
                <th scope="col" className="px-5 py-4">Estado</th>
                <th scope="col" className="px-5 py-4 text-right"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {coupons.map((c) => {
                const expired = c.expiresAt ? new Date(c.expiresAt) < new Date() : false;
                const exhausted = c.maxUses !== undefined && c.uses >= c.maxUses;
                return (
                  <tr key={c.code}>
                    <td className="px-5 py-4">
                      <p className="font-mono font-semibold">{c.code}</p>
                      <p className="text-xs text-ink-500">{c.description}</p>
                    </td>
                    <td className="px-5 py-4">{describe(c)}</td>
                    <td className="px-5 py-4 text-ink-600">
                      {c.minSubtotal > 0 ? `Mínimo ${currency.format(c.minSubtotal)}` : 'Sin mínimo'}
                      {c.expiresAt && <p className="text-xs text-ink-500">Vence {formatDate(c.expiresAt)}</p>}
                    </td>
                    <td className="px-5 py-4 tabular-nums">{c.uses}{c.maxUses !== undefined ? ` / ${c.maxUses}` : ''}</td>
                    <td className="px-5 py-4">
                      {!c.active ? <Badge tone="gray">Inactivo</Badge> : expired ? <Badge tone="red">Vencido</Badge> : exhausted ? <Badge tone="red">Agotado</Badge> : <Badge tone="green">Activo</Badge>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="secondary" onClick={() => toggle(c)}>{c.active ? 'Desactivar' : 'Activar'}</Button>
                        <Button size="sm" variant="ghost" aria-label={`Editar ${c.code}`} onClick={() => setEditing(c)}><Pencil className="h-4 w-4" aria-hidden /></Button>
                        <Button size="sm" variant="danger" aria-label={`Eliminar ${c.code}`} onClick={() => remove(c)} disabled={c.uses > 0} title={c.uses > 0 ? 'Con usos registrados: desactivalo en lugar de eliminarlo' : undefined}>
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' || editing === null ? 'Nuevo cupón' : `Editar ${editing.code}`} size="lg">
        {editing !== null && (
          <CouponDialog
            key={editing === 'new' ? 'new' : editing.code}
            initial={editing === 'new' ? undefined : editing}
            existingUses={editing === 'new' ? undefined : editing.uses}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}
