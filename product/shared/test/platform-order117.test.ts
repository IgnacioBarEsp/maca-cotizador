import { describe, expect, it } from 'vitest';
import {
  assessPlatformCapture117,
  findExactPlatformOrder117,
  findGenericPlatformDuplicate117,
  findPlatformOrderMatch117,
  normalizePlatformReference117,
  parsePlatformAmount117,
  parsePlatformFee117,
  platformAgendaMeta117,
  platformOrderFields117,
  startPlatformDelivery117,
  type PlatformCapture117,
  type PlatformDeliveryRules117,
} from '../src/domain/platform-order117';
import { validateRecord } from '../src/domain/dictionary';
import type { Fields } from '../src/protocol/types';

const rules: PlatformDeliveryRules117 = {
  leadHours: 48,
  delivery: {
    shifts: [
      { id: 's1', label: 'Turno 1', start: '11:30', end: '14:30', weekdays: [1, 2, 3, 4, 5, 6] },
      { id: 's2', label: 'Turno 2', start: '15:00', end: '18:00', weekdays: [2, 3, 4, 5, 6] },
    ],
    zones: [{ id: 'z1', name: 'Centro', suggestedCents: 5000 }],
    noDeliveryDates: ['2026-12-25'],
  },
};

const lines = [{
  type: 'material' as const,
  materialId: 'mat-1',
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  measure: 'unidad' as const,
  qty: '3',
  packagePriceCents: 1500,
  unitsPerPackage: 10,
  applyFactor: true,
  seasonApplied: false,
  presentationId: 'pre-1',
  presentationLabel: 'Ramo ficticio',
  presentationSize: 'Grande',
}];

function capture(patch: Partial<PlatformCapture117> = {}): PlatformCapture117 {
  return {
    description: 'Ramo ficticio',
    lines,
    amount: '500.50',
    buyer: 'Compradora Ficticia',
    reference: '  abc-ñ  12 ',
    day: '2026-12-21',
    ship: false,
    pickup: '12:00',
    shift: '',
    zone: '',
    fee: '0',
    addr: '',
    details: '',
    dest: '',
    phone: '',
    card: 'Para ti',
    reason: '',
    ...patch,
  };
}

describe('pedido de plataforma 117 · dominio', () => {
  it('normaliza el folio externo por mayúsculas, acentos y espacios', () => {
    expect(normalizePlatformReference117('  pedido   año-1 ')).toBe('PEDIDO ANO-1');
    expect(normalizePlatformReference117('PEDIDO ANO-1')).toBe('PEDIDO ANO-1');
    expect(normalizePlatformReference117('  abc-ñ   12  ')).toBe('ABC-N 12');
  });

  it('acepta importe positivo con máximo dos decimales y envío no negativo', () => {
    expect(parsePlatformAmount117('500')).toBe(50000);
    expect(parsePlatformAmount117('500.5')).toBe(50050);
    expect(parsePlatformAmount117('500,50')).toBe(50050);
    expect(parsePlatformAmount117('0')).toBeNull();
    expect(parsePlatformAmount117('-1')).toBeNull();
    expect(parsePlatformAmount117('1.234')).toBeNull();
    expect(parsePlatformFee117('')).toBe(0);
    expect(parsePlatformFee117('0')).toBe(0);
    expect(parsePlatformFee117('45.25')).toBe(4525);
    expect(parsePlatformFee117('-1')).toBeNull();
  });

  it('parte de recoge mañana a las 12:00 y permite domicilio con reglas normalizadas', () => {
    const start = startPlatformDelivery117(rules, '2026-12-17T18:00:00Z');
    expect(start).toMatchObject({ day: '2026-12-18', ship: false, pickup: '12:00', fee: '0', shift: 'Turno 1', zone: 'Centro' });

    const ok = assessPlatformCapture117(capture({ day: '2026-12-21', ship: true, shift: 'turno 1', zone: 'CENTRO', fee: '80', addr: 'Calle ficticia 1', dest: 'Destinataria Ficticia' }), rules, '2026-12-17T18:00:00Z');
    expect(ok).toMatchObject({ error: '', warnings: [], itemsCents: 50050, shippingCents: 8000, totalCents: 58050, shiftId: 's1', zoneId: 'z1' });

    const warned = assessPlatformCapture117(capture({ day: '2026-12-21', ship: true, shift: 'Turno 2', zone: 'Centro', fee: '0', addr: 'Calle ficticia 1', dest: 'Destinataria Ficticia' }), rules, '2026-12-17T18:00:00Z');
    expect(warned.error).toBe('Escribe el motivo de la excepción para continuar.');
    expect(warned.warnings).toContain('El turno no opera ese día.');
    const excepted = assessPlatformCapture117(capture({ day: '2026-12-21', ship: true, shift: 'Turno 2', zone: 'Centro', fee: '0', addr: 'Calle ficticia 1', dest: 'Destinataria Ficticia', reason: 'Acuerdo con la plataforma' }), rules, '2026-12-17T18:00:00Z');
    expect(excepted.error).toBe('');
  });

  it('congela receta, presentación e importes sin crear cotización ni pago', () => {
    const input = capture({ ship: true, shift: 'Turno 1', zone: 'Centro', fee: '80', addr: 'Calle ficticia 1', dest: 'Destinataria Ficticia' });
    const assessment = assessPlatformCapture117(input, rules, '2026-12-17T18:00:00Z');
    const fields = platformOrderFields117(input, assessment, 'uid-ficticio', '2026-12-17T18:00:00Z');
    expect(fields).toMatchObject({
      origin: 'plataforma',
      originRef: 'ABC-N 12',
      buyer: 'Compradora Ficticia',
      description: 'Ramo ficticio',
      itemsCents: 50050,
      shippingCents: 8000,
      totalCents: 58050,
      state: 'confirmado',
      stateHistory: '[]',
      modality: 'envio',
      deliveryDate: '2026-12-21',
      shiftId: 's1',
      zoneId: 'z1',
      cardMessage: 'Para ti',
    });
    expect(fields).not.toHaveProperty('quoteId');
    expect(fields).not.toHaveProperty('booking117');
    expect(JSON.parse(String(fields.lines))).toEqual(lines);
    const meta = platformAgendaMeta117(
      { ...fields, createdAt: '2026-12-17T18:00:00Z' },
      rules.delivery.shifts,
      rules.delivery.zones,
    );
    expect(meta).toMatchObject({
      version: 'plataforma',
      buyer: 'Compradora Ficticia',
      option: 'ABC-N 12',
      channel: 'Mostrador',
      shift: 'Turno 1',
      zone: 'Centro',
      paidAt: null,
    });
  });

  it('conserva Solo para el taller en deliveryJob117 sin contaminar la proyección ni aceptar texto excesivo', () => {
    const input = capture({ job: '  Nota interna ficticia  ' });
    const assessment = assessPlatformCapture117(input, rules, '2026-12-17T18:00:00Z');
    expect(assessment.error).toBe('');
    const fields = platformOrderFields117(input, assessment, 'uid-ficticio', '2026-12-17T18:00:00Z');
    expect(fields.deliveryJob117).toBe('Nota interna ficticia');
    expect(fields).not.toHaveProperty('job');
    expect(validateRecord('order', { ...fields, folio: 'D1-0001' }, { create: true })).toBeNull();
    const meta = platformAgendaMeta117(
      { ...fields, createdAt: '2026-12-17T18:00:00Z' },
      rules.delivery.shifts,
      rules.delivery.zones,
    );
    expect(meta?.job).toBe('');
    const tooLong = assessPlatformCapture117(capture({ job: 'x'.repeat(61) }), rules, '2026-12-17T18:00:00Z');
    expect(tooLong.error).toBe('El motivo del pedido es demasiado largo.');
  });

  it('prioriza la coincidencia exacta activa sobre el duplicado genérico', () => {
    const generic: { id: string; fields: Fields } = {
      id: 'ord-generic',
      fields: { origin: 'propio', state: 'confirmado', buyer: 'Compradora Ficticia', deliveryDate: '2026-12-21', totalCents: 50050 },
    };
    const exact: { id: string; fields: Fields } = {
      id: 'ord-exact',
      fields: { origin: 'plataforma', state: 'confirmado', originRef: 'ABC-N 12', buyer: 'Otra Persona', deliveryDate: '2026-12-22', totalCents: 1 },
    };
    const orders = [generic, exact];
    const candidate = { reference: 'abc-ñ 12', buyer: 'compradora ficticia', deliveryDate: '2026-12-21', totalCents: 50050 };
    expect(findExactPlatformOrder117(orders, candidate.reference)?.id).toBe('ord-exact');
    expect(findExactPlatformOrder117(orders, '  abc-ñ   12  ')?.id).toBe('ord-exact');
    expect(findExactPlatformOrder117(orders, 'ABC-N 13')).toBeNull();
    expect(findPlatformOrderMatch117(orders, candidate)).toMatchObject({ kind: 'exact', order: { id: 'ord-exact' } });
  });

  it('acepta leer y editar pedidos de plataforma legados sin comprador ni folio externo, pero los exige al alta', () => {
    const input = capture();
    const assessment = assessPlatformCapture117(input, rules, '2026-12-17T18:00:00Z');
    const created = platformOrderFields117(input, assessment, 'uid-ficticio', '2026-12-17T18:00:00Z');
    const legacy: Fields = { ...created, folio: 'D1-0001' };
    delete legacy.buyer;
    delete legacy.originRef;
    expect(validateRecord('order', legacy)).toBeNull();
    expect(validateRecord('order', legacy, { create: true })).toBe('bad_fields:originRef:obligatorio');
    expect(validateRecord('order', { ...legacy, originRef: 'LEGADO 1' }, { create: true })).toBe('bad_fields:buyer:obligatorio');
    expect(validateRecord('order', { ...legacy, originRef: 'LEGADO 1', buyer: 'Compradora Ficticia' }, { create: true })).toBeNull();
  });

  it('ofrece duplicado genérico sin referencia exacta y los cancelados no bloquean', () => {
    const cancelled: { id: string; fields: Fields } = {
      id: 'ord-cancelled',
      fields: { origin: 'plataforma', state: 'cancelado', originRef: 'ABC-N 12', buyer: 'Compradora Ficticia', deliveryDate: '2026-12-21', totalCents: 50050 },
    };
    const generic: { id: string; fields: Fields } = {
      id: 'ord-own',
      fields: { origin: 'propio', state: 'confirmado', booking117: JSON.stringify({ version: 'v1', option: 'a', answeredAt: '2026-12-01T00:00:00Z', job: '', buyer: 'Compradora Ficticia', channel: 'WhatsApp', zone: '', shift: '', driver: '', surprise: false, paidAt: null, reason: '' }), deliveryDate: '2026-12-21', totalCents: 50050 },
    };
    const orders = [cancelled, generic];
    const match = findPlatformOrderMatch117(orders, { reference: 'abc-ñ 12', buyer: 'compradora  ficticia', deliveryDate: '2026-12-21', totalCents: 50050 });
    expect(findExactPlatformOrder117(orders, 'ABC-N 12')).toBeNull();
    expect(findGenericPlatformDuplicate117(orders, { reference: 'ABC-N 12', buyer: 'Compradora Ficticia', deliveryDate: '2026-12-21', totalCents: 50050 })?.id).toBe('ord-own');
    expect(match).toMatchObject({ kind: 'duplicate', order: { id: 'ord-own' } });
  });
});
