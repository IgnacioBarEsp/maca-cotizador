// Pruebas locales de la vista DiscountSheet117.web (privadas, datos ficticios).
// Cubren estados canónicos v2: motivo opcional, Por qué, monto precargado,
// quitar normal/legacy con importe real y ausencia de CTA sin contrato real.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DiscountSheet117, type DiscountSheet117WebProps } from './DiscountSheet117.web';

const base: DiscountSheet117WebProps = {
  locked: false,
  night: false,
  textScale: 1,
  price: 42900,
  reason: '',
  onClose: () => undefined,
  onApply: () => true,
};

function draw(extra: Partial<DiscountSheet117WebProps> = {}): string {
  return renderToStaticMarkup(createElement(DiscountSheet117, { ...base, ...extra }));
}

function checked(html: string, option: string): string | null {
  const escaped = option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`aria-checked="(true|false)"[^>]*data-k="dd-reason-${escaped}"`).exec(html);
  return match?.[1] ?? null;
}

describe('DiscountSheet117.web (v2)', () => {
  it('sin motivo ni descuento muestra las tres radios canónicas sin input libre ni CTA de quitar', () => {
    const html = draw();
    expect(html).toContain('data-testid="discount-sheet"');
    expect(html).toContain('Por qué');
    expect(html).toContain('Clienta de casa');
    expect(html).toContain('Promoción');
    expect(html).toContain('Otro');
    expect(checked(html, 'Clienta de casa')).toBe('false');
    expect(checked(html, 'Promoción')).toBe('false');
    expect(checked(html, 'Otro')).toBe('false');
    expect(html).not.toContain('data-testid="discount-reason"');
    expect(html).not.toContain('data-testid="discount-clear"');
    expect(html).toContain('Aplicar descuento');
  });

  it('un motivo canónico queda marcado y no abre el campo libre', () => {
    const html = draw({ reason: 'Promoción' });
    expect(checked(html, 'Promoción')).toBe('true');
    expect(checked(html, 'Clienta de casa')).toBe('false');
    expect(html).not.toContain('data-testid="discount-reason"');
  });

  it('un motivo anterior personalizado se conserva en Otro con discount-reason', () => {
    const html = draw({ reason: 'Ajuste de la dueña' });
    expect(checked(html, 'Otro')).toBe('true');
    expect(html).toContain('data-testid="discount-reason"');
    expect(html).toContain('value="Ajuste de la dueña"');
  });

  it('precarga el monto separado real al editar y permite motivo opcional', () => {
    const html = draw({ discountAmount: '50.00' });
    expect(html).toContain('data-testid="discount-amount"');
    expect(html).toContain('value="50.00"');
    expect(html).toContain('Aplicar descuento');
    expect(html).not.toContain('data-testid="discount-reason"');
    expect(html).not.toContain('disabled=""');
  });

  it('con descuento real y quitar normal ofrece Guardar y Quitar descuento sin confirmación', () => {
    const html = draw({
      discounted: true,
      reason: 'Clienta de casa',
      discountAmount: '12.50',
      remove: { kind: 'normal', onRemove: () => true },
    });
    expect(html).toContain('data-testid="discount-clear"');
    expect(html).toContain('Quitar descuento');
    expect(html).toContain('Guardar descuento');
    expect(html).not.toContain('confirmar');
  });

  it('legacy sin base usa el importe real del margen en «Quitar y dejar en $...»', () => {
    const html = draw({
      discounted: true,
      remove: { kind: 'legacy', leaveCents: 85000, onRemove: () => true },
    });
    expect(html).toContain('data-testid="discount-clear"');
    expect(html).toContain('Quitar y dejar en $850');
    expect(html).not.toContain('Quitar descuento');
    const conCentavos = draw({
      discounted: true,
      remove: { kind: 'legacy', leaveCents: 85050, onRemove: () => true },
    });
    expect(conCentavos).toContain('Quitar y dejar en $850.50');
  });

  it('canApply false (legacy congelado) deshabilita aplicar y conserva Quitar real', () => {
    const html = draw({
      discounted: true,
      canApply: false,
      reason: 'Ajuste previo',
      remove: { kind: 'legacy', leaveCents: 85000, onRemove: () => true },
    });
    expect(html).toMatch(/data-testid="discount-amount"[^>]*disabled=""/);
    expect(html).toMatch(/data-testid="discount-reason"[^>]*disabled=""/);
    expect(html).toMatch(/data-testid="discount-apply"[^>]*disabled=""/);
    expect(html).toMatch(/data-testid="discount-apply"[^>]*aria-disabled="true"/);
    const clearTag = /<button[^>]*data-testid="discount-clear"[^>]*>/.exec(html)?.[0] ?? '';
    expect(html).toContain('Quitar y dejar en $850');
    expect(clearTag).not.toContain('disabled');
  });

  it('no pinta quitar si falta el callback real, si no hay descuento o si legacy no trae importe válido', () => {
    expect(draw({ discounted: true })).not.toContain('data-testid="discount-clear"');
    expect(draw({ remove: { kind: 'normal', onRemove: () => true } })).not.toContain('data-testid="discount-clear"');
    expect(draw({
      discounted: true,
      remove: { kind: 'legacy', leaveCents: Number.NaN, onRemove: () => true },
    })).not.toContain('data-testid="discount-clear"');
  });

  it('conserva el estado missing y locked como el contrato Android', () => {
    const missing = draw({ missing: 2 });
    expect(missing).toContain('Falta un detalle');
    expect(missing).toContain('Escribe el motivo del descuento.');
    expect(missing).toContain('Volver a la opción 2');
    expect(missing).toContain('data-testid="discount-return"');
    expect(missing).not.toContain('data-testid="discount-amount"');
    expect(draw({ locked: true })).toBe('');
  });
});
