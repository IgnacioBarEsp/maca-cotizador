import { describe, expect, it } from 'vitest';
import type { DeliveryShift } from '../../../shared/src/domain/delivery';
import type { OrderRecord } from '../order/repository';
import {
  dayContents, dayLines, deliverySummary, equalizedText, equalizeLabel, futureOrdersIn, futureOrdersOn, hoursText,
  keptOrdersText, lossText, noDeliveryDateText, ordersUsing, questionText, readClock, removableShifts, unreplaceKeptText, readNoDeliveryDate, weekdaysText, zonesSummary,
} from './deliveryRules';

// The screens keep «7:00 p. m.» together with no-break spaces; the tests read them as plain spaces.
const flat = (value: unknown): unknown => typeof value === 'string' ? value.replaceAll('\u00A0', ' ')
  : Array.isArray(value) ? value.map(flat) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, flat(entry)])) : value;
const pm = 'p. m.';
const am = 'a. m.';
const shift = (id: string, label: string, start: string, end: string, weekdays: number[], off = false): DeliveryShift =>
  ({ id, label, start, end, weekdays, ...(off ? { off } : {}) });
const shifts = [
  shift('m', 'Mañana', '11:00', '14:00', [2, 3, 4, 5, 6]),
  shift('t', 'Tarde', '16:00', '19:00', [1, 2, 3, 4, 5, 6]),
  shift('ml', 'Mañana de lunes', '12:00', '14:00', [1]),
  shift('x', 'Apagado', '09:00', '10:00', [], true),
];
const order = (id: string, shiftId: string, deliveryDate: string, state: OrderRecord['state'] = 'confirmado') =>
  ({ id, shiftId, deliveryDate, state }) as OrderRecord;

describe('textos de días y horas de envío (P-11)', () => {
  it('escribe las horas como el prototipo', () => {
    expect(flat(hoursText('16:00', '19:00'))).toBe(`4:00 a 7:00 ${pm}`);
    expect(flat(hoursText('11:00', '14:00'))).toBe(`11:00 ${am} a 2:00 ${pm}`);
    expect(flat(hoursText('12:00', '14:00'))).toBe(`12:00 a 2:00 ${pm}`);
  });

  it('nombra los días de un turno', () => {
    expect(weekdaysText(shifts[0]!)).toBe('Sale de martes a sábado');
    expect(weekdaysText(shifts[2]!)).toBe('Sale el lunes');
    expect(weekdaysText({ weekdays: [1, 3, 5] })).toBe('Sale lunes, miércoles y viernes');
    expect(weekdaysText({ weekdays: [0, 1, 2, 3, 4, 5, 6] })).toBe('Sale toda la semana');
    expect(weekdaysText({ weekdays: [] })).toBe('No sale ningún día');
    expect(weekdaysText(shifts[3]!)).toBe('Apagado: no se ofrece ningún día');
  });

  it('cada día nombra sus turnos por hora, y un día sin turnos dice «Sin envío»', () => {
    expect(flat(dayLines(shifts, 1))).toEqual([`Mañana de lunes · 12:00 a 2:00 ${pm}`, `Tarde · 4:00 a 7:00 ${pm}`]);
    expect(flat(dayLines(shifts, 0))).toEqual(['Sin envío']);
    expect(dayContents(shifts, 2)).toBe('Mañana y Tarde');
    expect(dayContents(shifts, 0)).toBe('Sin envío');
  });

  it('resume la semana y las zonas en la fila de Reglas', () => {
    const rules = { shifts, zones: [], noDeliveryDates: ['2026-12-25', '2027-01-01', '2026-12-01'] };
    expect(deliverySummary(rules, '2026-12-11')).toBe('Lunes a sábado · 2 fechas sin envío');
    expect(deliverySummary({ ...rules, noDeliveryDates: [] }, '2026-12-11')).toBe('Lunes a sábado');
    expect(deliverySummary({ ...rules, shifts: [] }, '2026-12-11')).toBe('Sin días de envío · 2 fechas sin envío');
    expect(zonesSummary([{ id: 'a', name: 'Centro', suggestedCents: 9000 }, { id: 'b', name: 'Sur', suggestedCents: 25000 }])).toBe('2 zonas, de $90.00 a $250.00');
    expect(zonesSummary([{ id: 'a', name: 'Centro', suggestedCents: 9000 }])).toBe('1 zona, $90.00');
  });

  it('lee una fecha sin envío como la próxima vez que llega ese día', () => {
    expect(readNoDeliveryDate('25 de diciembre', '2026-12-11')).toEqual({ date: '2026-12-25' });
    expect(readNoDeliveryDate('1 de enero', '2026-12-11')).toEqual({ date: '2027-01-01' });
    expect(readNoDeliveryDate('25/12', '2026-12-11')).toEqual({ date: '2026-12-25' });
    expect(readNoDeliveryDate('2 de febrero de 2028', '2026-12-11')).toEqual({ date: '2028-02-02' });
    expect(readNoDeliveryDate('31 de abril', '2026-12-11')).toEqual({ problem: 'Abril no tiene día 31.' });
    expect(readNoDeliveryDate('mañana', '2026-12-11')).toHaveProperty('problem');
    expect(readNoDeliveryDate('1 de enero de 2026', '2026-12-11')).toEqual({ problem: 'Esa fecha ya pasó.' });
    expect(noDeliveryDateText('2026-12-25', '2026-12-11')).toBe('25 de diciembre');
    expect(noDeliveryDateText('2027-01-01', '2026-12-11')).toBe('1 de enero de 2027');
  });

  it('lee la hora como ella la escribe', () => {
    expect(readClock('19:00')).toBe('19:00');
    expect(readClock('7:00 p. m.')).toBe('19:00');
    expect(readClock('7 pm')).toBe('19:00');
    expect(readClock('11:30 a.m.')).toBe('11:30');
    expect(readClock('12 pm')).toBe('12:00');
    expect(readClock('4')).toBe('16:00');
    expect(readClock('11')).toBe('11:00');
    expect(readClock('25:00')).toBeNull();
    expect(readClock('tarde')).toBeNull();
  });

  it('cuenta los pedidos que esperan en un turno y los que solo lo guardan en su recibo', () => {
    const orders = [
      order('a', 't', '2026-12-12'), order('b', 't', '2026-12-19'), order('c', 't', '2026-12-01'),
      order('d', 't', '2026-12-26', 'cancelado'), order('e', 'm', '2026-12-12'),
    ];
    expect(futureOrdersIn(orders, 't', '2026-12-11')).toBe(2);
    // 12 y 19 de diciembre de 2026 son sábado.
    expect(futureOrdersOn(orders, 't', 6, '2026-12-11')).toBe(2);
    expect(futureOrdersOn(orders, 't', 5, '2026-12-11')).toBe(0);
    expect(ordersUsing(orders, 't')).toBe(4);
    expect(ordersUsing(orders, 'ml')).toBe(0);
  });

  it('cuenta los turnos que «Quitar turno» puede quitar: visibles y sin ningún pedido (revisión de #95, M2)', () => {
    const orders = [order('a', 't', '2026-12-12'), order('c', 'viejo', '2026-12-01', 'entregado')];
    const shifts = [
      { id: 't', label: 'Tarde', start: '16:00', end: '20:00', weekdays: [1] },
      { id: 'viejo', label: 'Tarde', start: '16:00', end: '19:00', weekdays: [], off: true, replacedBy: 't' },
      { id: 'sin-uso', label: 'Noche', start: '20:00', end: '21:00', weekdays: [2] },
      { id: 'escondido', label: 'Tarde', start: '16:00', end: '18:00', weekdays: [], off: true, replacedBy: 'viejo' },
    ];
    expect(removableShifts({ shifts }, orders)).toBe(1);
    expect(removableShifts({ shifts: shifts.slice(0, 2) }, orders)).toBe(0);
  });

  it('nombra lo que se pierde al igualar días y lo que quedó', () => {
    expect(lossText(6, 'Sábado temprano', 2)).toBe('El sábado deja de tener Sábado temprano. Sus 2 pedidos apartados lo conservan.');
    expect(lossText(6, 'Sábado temprano', 1)).toBe('El sábado deja de tener Sábado temprano. Su pedido apartado lo conserva.');
    expect(lossText(1, 'Mañana', 0)).toBe('El lunes deja de tener Mañana.');
    expect(equalizedText(2, [3, 4, 5, 6])).toBe('Miércoles a sábado quedaron igual que el martes.');
    expect(equalizedText(2, [5])).toBe('El viernes quedó igual que el martes.');
    expect(equalizeLabel(4)).toBe('Igualar 4 días');
    expect(equalizeLabel(1)).toBe('Igualar 1 día');
    expect(flat(keptOrdersText(4, shifts[1]!))).toBe(`4 pedidos ya apartados en Tarde conservan 4:00 a 7:00 ${pm}`);
    expect(unreplaceKeptText('Tarde', '4:00 a 7:00 p. m.', '4:00 a 8:00 p. m.', 1))
      .toBe('Tarde volvió a 4:00 a 7:00 p. m. El turno de 4:00 a 8:00 p. m. queda apagado: 1 pedido ya lo usa.');
  });

  it('pone en palabras la pregunta entre dos teléfonos', () => {
    const op = { kind: 'shift-edit' as const, id: 't', to: { label: 'Tarde', start: '16:00', end: '20:00' }, was: { label: 'Tarde', start: '16:00', end: '19:00' } };
    // Both values, as Orquestador asked: what stayed on the other phone and what she wrote.
    expect(flat(questionText({ kind: 'changed', op, id: 'n', label: 'Noche', theirs: { label: 'Noche', start: '19:00', end: '22:00' },
      mine: { label: 'Noche', start: '19:00', end: '21:00' } })))
      .toEqual({ text: 'En el otro teléfono dejaron Noche en 7:00 a 10:00 p. m. Tú pusiste 7:00 a 9:00 p. m.', theirs: 'Conservar la otra', mine: 'Usar la mía' });
    expect(questionText({ kind: 'removed', op, id: 't', label: 'Tarde' }))
      .toEqual({ text: 'En el otro teléfono quitaron Tarde.', theirs: 'Dejarlo quitado', mine: 'Volver a ponerlo' });
    const zoneOp = { kind: 'zone-edit' as const, id: 'z', to: { name: 'Centro', suggestedCents: 9000 }, was: { name: 'Centro', suggestedCents: 8000 } };
    expect(questionText({ kind: 'removed', op: zoneOp, id: 'z', label: 'Centro' }).mine).toBe('Volver a ponerla');
    expect(flat(questionText({ kind: 'changed', op: zoneOp, id: 'z', label: 'Centro', theirs: { name: 'Centro', suggestedCents: 12000 }, mine: zoneOp.to })))
      .toMatchObject({ text: 'En el otro teléfono dejaron Centro en $120.00. Tú pusiste $90.00.' });
    expect(flat(questionText({ kind: 'changed', op: zoneOp, id: 'z', label: 'Centro', theirs: { name: 'Centro histórico', suggestedCents: 9000 }, mine: zoneOp.to })))
      .toMatchObject({ text: 'En el otro teléfono dejaron Centro como Centro histórico, $90.00. Tú pusiste Centro, $90.00.' });
    expect(questionText({ kind: 'full', op: { kind: 'date-add', date: '2027-01-01' }, list: 'noDeliveryDates' }))
      .toEqual({ text: 'En el otro teléfono llenaron la lista de fechas sin envío y tu cambio no cupo.', theirs: 'Entendido', mine: '' });
    const promo = { id: 'promo-p', name: 'Promo P', from: '2026-12-01', to: '2026-12-31', pct: '10' };
    expect(questionText({ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P', theirs: null, mine: promo }))
      .toEqual({ text: 'En el otro teléfono se quitó Promo P.', theirs: 'Quitarla también', mine: 'Conservarla' });
    expect(questionText({ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P', theirs: promo, mine: null }))
      .toEqual({ text: 'En el otro teléfono cambió Promo P. Tú la quitaste.', theirs: 'Conservarla', mine: 'Dejarla quitada' });
    expect(questionText({ kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío', theirs: null, mine: JSON.stringify(['2026-12-24']) }))
      .toEqual({ text: 'En el otro teléfono se quitaron los días sin envío.', theirs: 'Quitarlos también', mine: 'Conservarlos' });
    expect(questionText({ kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío', theirs: JSON.stringify(['2026-12-24']), mine: null }))
      .toEqual({ text: 'En el otro teléfono cambiaron los días sin envío. Tú los quitaste.', theirs: 'Conservarlos', mine: 'Dejarlos quitados' });
    expect(questionText({ kind: 'full', list: 'noDeliveryDates', dates: ['2026-12-24', '2026-12-25'] }))
      .toEqual({ text: 'No cupieron: 24 dic y 25 dic. Quita días pasados para agregarlos.', theirs: 'Entendido', mine: '' });
    expect(questionText({ kind: 'full', list: 'noDeliveryDates', dates: ['2027-01-01'] }).text)
      .toBe('No cupo: 1 ene. Quita días pasados para agregarlo.');
    expect(questionText({ kind: 'full', list: 'annual', names: ['Aniversario'] }))
      .toEqual({ text: 'No cupo en fechas propias: Aniversario. Quita una para agregarla.', theirs: 'Entendido', mine: '' });
    expect(questionText({ kind: 'full', list: 'promos', names: ['Promo A', 'Promo B'] }).text)
      .toBe('No cupieron en promociones: Promo A y Promo B. Quita una para agregar cada una.');
  });

  it('sin base no dice quién quitó o agregó: dice lo que hay en cada teléfono (re-revisión #581)', () => {
    const promo = { id: 'promo-p', name: 'Promo P', from: '2026-12-01', to: '2026-12-31', pct: '10' };
    const row = { kind: 'dates' as const, field: 'dates117' as const, list: 'promos' as const, id: 'promo-p', label: 'Promo P', noBase: true as const };
    expect(questionText({ ...row, theirs: null, mine: promo }))
      .toEqual({ text: 'Promo P se guardó en este teléfono y no está en el otro.', theirs: 'Dejarla fuera', mine: 'Agregarla' });
    expect(questionText({ ...row, theirs: promo, mine: null }))
      .toEqual({ text: 'Promo P está en el otro teléfono y no se guardó en este.', theirs: 'Conservarla', mine: 'Quitarla' });
    expect(questionText({ ...row, theirs: promo, mine: { ...promo, pct: '20' } }))
      .toEqual({ text: 'Promo P quedó distinta en cada teléfono.', theirs: 'Conservar la otra', mine: 'Usar la mía' });
    expect(questionText({ kind: 'dates', field: 'dates117', list: 'enabled', id: 'enabled', label: 'Avisos anuales', theirs: true, mine: false, noBase: true }))
      .toEqual({ text: 'Los avisos anuales están encendidos en el otro teléfono y apagados en este.', theirs: 'Dejarlos encendidos', mine: 'Dejarlos apagados' });
    const day = { kind: 'dates' as const, field: 'noDeliveryDates' as const, id: '2027-01-05', label: '2027-01-05', noBase: true as const };
    expect(questionText({ ...day, theirs: true, mine: false }))
      .toEqual({ text: 'El 5 de enero es día sin envío en el otro teléfono y en este no.', theirs: 'Dejarlo sin envío', mine: 'Dejarlo con envío' });
    expect(questionText({ ...day, theirs: false, mine: true }))
      .toEqual({ text: 'El 5 de enero es día sin envío en este teléfono y en el otro no.', theirs: 'Dejarlo con envío', mine: 'Dejarlo sin envío' });
    expect(questionText({ kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío', theirs: '[', mine: '[]', noBase: true }).text)
      .toBe('Los días sin envío son distintos en cada teléfono.');
  });

  it('nombra las preguntas que ya no aplican', async () => {
    const rules = await import('./deliveryRules');
    const promo = { id: 'promo-p', name: 'Promo P', from: '2026-12-01', to: '2026-12-31', pct: '10' };
    expect(rules.expiredQuestionsText([{ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P', theirs: promo, mine: null }]))
      .toBe('Ya no aplica la pregunta sobre Promo P: la lista cambió.');
    expect(rules.expiredQuestionsText([
      { kind: 'dates', field: 'noDeliveryDates', id: '2027-01-05', label: '2027-01-05', theirs: true, mine: false },
      { kind: 'full', list: 'peaks', names: ['Fuerte'] },
    ])).toBe('Ya no aplican las preguntas sobre el 5 de enero y la lista de fechas fuertes: la lista cambió.');
    expect(rules.newQuestionsText(3)).toBe('3 preguntas del otro teléfono esperan tu respuesta.');
  });
});

describe('avisos de lo que se conserva (P-11)', () => {
  it('dice qué pasa con los pedidos al apagar un turno o cerrar una fecha', async () => {
    const rules = await import('./deliveryRules');
    expect(rules.offOrdersText('Tarde', 3)).toBe('Apagaste Tarde. Sus 3 pedidos apartados lo conservan; ya no se ofrece en pedidos nuevos.');
    expect(rules.offOrdersText('Tarde', 0)).toBe('Apagaste Tarde. Ya no se ofrece en pedidos nuevos.');
    expect(rules.dayWithoutShiftsText(0)).toBe('El domingo queda sin envío. Ese día solo se recoge en tienda.');
    expect(rules.waitingText(1)).toBe('1 pedido apartado lo usa.');
    expect(rules.dateOrdersText('2026-12-25', '2026-12-11', 2)).toBe('El 25 de diciembre ya tiene 2 pedidos: conservan lo que se les prometió.');
    expect(rules.futureOrdersOnDate([order('a', 't', '2026-12-25'), order('b', 't', '2026-12-25', 'entregado')], '2026-12-25', '2026-12-11')).toBe(1);
  });
});

describe('re-revisión en la nube de #95: «Deshacer» de unas horas que trajeron de vuelta una fila anterior', () => {
  const back = { replacementId: 'tarde', label: 'Tarde', was: '4:00 a 8:00 p. m.', now: '4:00 a 7:00 p. m.' };
  // La fila de 4:00 a 7:00 ya tenía 12 pedidos, entregados hace meses: por ellos existía.
  const old = Array.from({ length: 12 }, (_, index) => order(`viejo-${index}`, 'tarde', '2026-08-01', 'entregado'));

  it('m-N1: no cuenta como recién tomados los pedidos que la fila ya tenía antes del cambio', async () => {
    const { unreplaceOutcome } = await import('./deliveryRules');
    // Nadie tomó el turno desde el cambio: vuelve a quedar escondida como estaba, sin aviso.
    expect(unreplaceOutcome(old, { ...back, reused: true, before: 12 })).toEqual({ used: 12, text: null });
    // Uno lo tomó desde el cambio: el aviso cuenta solo ese.
    const taken = [...old, order('nuevo', 'tarde', '2026-12-20')];
    expect(flat(unreplaceOutcome(taken, { ...back, reused: true, before: 12 })))
      .toEqual({ used: 13, text: 'Tarde volvió a 4:00 a 8:00 p. m. El turno de 4:00 a 7:00 p. m. queda apagado: 1 pedido ya lo usa.' });
    // Una fila nueva no tenía pedidos antes: todos los que la usan la tomaron desde el cambio, como hasta ahora.
    expect(flat(unreplaceOutcome([order('a', 'tarde-2', '2026-12-20'), order('b', 'tarde-2', '2026-12-21')],
      { ...back, replacementId: 'tarde-2', before: 0 }).text)).toBe('Tarde volvió a 4:00 a 8:00 p. m. El turno de 4:00 a 7:00 p. m. queda apagado: 2 pedidos ya lo usan.');
  });
});
