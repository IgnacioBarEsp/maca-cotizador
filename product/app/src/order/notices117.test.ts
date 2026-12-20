import { describe, expect, it, vi } from 'vitest';
import type { AccountEntry } from '../../../shared/src/domain/accounts';
import type { Answer117 } from '../../../shared/src/domain/answer117';
import type { Confirmation117 } from '../../../shared/src/domain/confirmation117';
import type { Dates547 } from '../../../shared/src/domain/dates117';
import { pairedFields117, type Header117, type Origin117 } from '../../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { answerFields117, confirmFields117 } from '../../../shared/src/domain/sent-fields117';
import type { FailedOp } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { QuoteRecord } from '../quote/repository';
import type { Payment } from './payments';
import type { OrderRecord } from './repository';
import {
  activeDismissedNotices117,
  clearDismissals117,
  filterVisibleNotices117,
  lateNoticeCount117,
  noticeQuoteCandidate117,
  noticeRights117,
  noticeVersion117,
  noticesStorageKey117,
  orderNoticeKind117,
  readDismissals117,
  sortNotices117,
  workshopNotices117,
  writeDismissals117,
  type NoticeGroup117,
  type NoticeKind117,
  type StorageLike117,
  type WorkshopNotice117,
} from './notices117';

const bookingAgreement117 = vi.hoisted(() => ({ quoted: [] as Record<string, unknown>[] }));

// El Acuerdo de Agenda se prueba en su propio módulo; aquí se comprueba que Avisos le entrega los campos crudos de la
// cotización (incluidos sent117, draft117, answer117, imageKeys e imageNotes) en vez de una copia reconstruida.
vi.mock('../../../shared/src/domain/booking-fields117', () => ({
  readBooking117: (raw: unknown) => (typeof raw === 'string' && raw.length > 0 ? { raw } : null),
}));

vi.mock('../../../shared/src/domain/booking117', () => ({
  agreedOrder117: (quote: Record<string, unknown>, context: { proposal?: string }) => {
    bookingAgreement117.quoted.push(quote);
    const required = ['sent117', 'draft117', 'answer117', 'imageKeys', 'imageNotes'];
    if (required.some((key) => !(key in quote))) return null;
    if (typeof quote.proposal117 !== 'string' || quote.proposal117 !== context.proposal) return null;
    return { proposal: context.proposal, size: 'mediano' };
  },
  matchesAgreed117: (fields: Record<string, unknown>, agreed: { proposal?: string }) =>
    fields.quoteId === agreed.proposal && typeof fields.booking117 === 'string' && fields.booking117.length > 0,
}));

class MemoryStorage117 implements StorageLike117 {
  values = new Map<string, string>();
  failWrites = false;
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('sin espacio');
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    if (this.failWrites) throw new Error('sin espacio');
    this.values.delete(key);
  }
}

const quote = (id: string, overrides: Record<string, unknown> = {}): QuoteRecord => ({
  id,
  status: 'aceptada',
  title: `Ramo ${id}`,
  finalPriceCents: 120000,
  acceptedAt: '2026-12-19T18:00:00.000Z',
  createdAt: '2026-12-18T18:00:00.000Z',
  closedAt: null,
  lines: [],
  references: [],
  ...overrides,
} as unknown as QuoteRecord);

const person = (uid: string, overrides: Record<string, unknown> = {}): AccountEntry => ({
  uid,
  name: `Persona ${uid}`,
  email: `${uid}@example.com`,
  emailVerified: true,
  role: 'colaboradora',
  status: 'pendiente',
  permissions: [],
  requestedAt: '2026-12-20T10:00:00.000Z',
  ...overrides,
});

const dates = (): Dates547 => ({
  enabled: true,
  annual: [{ id: 'navidad', name: 'Navidad', m: 12, d: 25, lead: 7, on: true }],
  peaks: [],
  promos: [],
} as unknown as Dates547);

const order = (state: string, deliveryDate: string): OrderRecord => ({
  id: `o-${state}-${deliveryDate}`,
  state,
  deliveryDate,
} as unknown as OrderRecord);

const rawQuoteFields = (id: string): Fields => ({
  entry: 'modelo',
  modelId: 'modelo-1',
  variantId: null,
  clientId: 'cliente-1',
  title: `Ramo real ${id}`,
  lines: JSON.stringify([]),
  useSeasonPrices: false,
  costCents: 50000,
  references: JSON.stringify([]),
  finalPriceCents: 120000,
  manualPriceReferenceCents: null,
  effectiveFactor: null,
  finalReason: null,
  shareImage: false,
  budgetCents: null,
  status: 'aceptada',
  createdBy: 'uid-florista',
  createdAt: '2026-12-18T18:00:00.000Z',
  sentAt: '2026-12-18T19:00:00.000Z',
  validUntil: '2026-12-21',
  shareDescription: null,
  shareDepositPercent: null,
  sharePhotoKey: null,
  acceptedAt: '2026-12-19T18:00:00.000Z',
  closedAt: null,
  proposal117: id,
  sent117: JSON.stringify({ workshop: 'taller-1', session: 's1', proposal: id }),
  draft117: null,
  answer117: JSON.stringify({ accepted: true, size: 'mediano' }),
  imageKeys: JSON.stringify([]),
  imageNotes: null,
});

const realRaw117Fixture = (proposal: string) => {
  const owner: Origin117 = { workshop: 'taller-1', proposal, session: 's1' };
  const scope = (option: string): Scope117 => ({ ...owner, option, revision: 0 });
  const details = {
    job: 'synthetic-job-117',
    channel: 'WhatsApp' as const,
    names: [{ option: 'a', name: 'Synthetic A' }, { option: 'b', name: 'Synthetic B' }],
  };
  const makePart = (id: string, intent: Part117['intent']): Part117 => ({
    id,
    model: null,
    size: `size-${id}`,
    recipe: {
      scope: { ...owner, option: id, revision: 0 },
      rows: [{
        id: `row-${id}`,
        line: {
          type: 'material', measure: 'unidad', qty: '2', materialId: 'x', name: 'Rosa', kind: 'flor',
          recipeUnit: 'pieza', packagePriceCents: 200, unitsPerPackage: 1, applyFactor: true, seasonApplied: false,
        },
      }],
    },
    intent,
    status: 'ready',
    description: `description-${id}`,
    photoKey: null,
  });
  const pair: Pair117 = {
    scope: scope('b'),
    parts: [
      makePart('a', { kind: 'auto' }),
      makePart('b', { kind: 'fixed', cents: 900, source: 'typed', reason: 'reason-private' }),
    ],
    budget: 70000,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
  const header: Header117 = {
    createdBy: 'uid-florista',
    createdAt: '2026-12-01T10:00:00.000Z',
    entry: 'presupuesto',
    useSeasonPrices: false,
  };
  const draft = pairedFields117(pair, pair.scope, header, details);
  if (!draft) throw new Error('expected draft117');
  const legacyDraft = pairedFields117(pair, pair.scope, header);
  if (!legacyDraft) throw new Error('expected legacy draft117');
  const confirmation: Confirmation117 = {
    version: 'v1',
    percent: 30,
    terms: 'synthetic-terms-117',
    how: 'En el mensaje',
    folio: 'D1-0001',
    options: [
      { option: 'a', size: 'size-a', source: 'none', key: null },
      { option: 'b', size: 'size-b', source: 'none', key: null },
    ],
  };
  const sent = confirmFields117(draft, owner, confirmation, '2026-12-10T18:00:00.000Z', '2026-12-17');
  if (!sent) throw new Error('expected sent117');
  const acceptedAnswer: Answer117 = { version: 'v1', option: 'b', kind: 'accepted', at: '2026-12-11T18:00:00.000Z' };
  const accepted = answerFields117(sent, owner, acceptedAnswer);
  if (!accepted) throw new Error('expected accepted117');
  const declined = answerFields117(sent, owner, { ...acceptedAnswer, kind: 'declined' });
  if (!declined) throw new Error('expected declined117');
  return { owner, draft, legacyDraft, sent, accepted, declined, acceptedAnswer, confirmation, details };
};

const realOrder = (id: string, quoteId: string, state: string, deliveryDate: string): OrderRecord => ({
  id,
  quoteId,
  clientId: 'cliente-1',
  modelId: 'modelo-1',
  origin: 'propio',
  description: `Ramo real ${quoteId}`,
  folio: `D1-${id.slice(-4)}`,
  folioReview: false,
  itemsCents: 120000,
  shippingCents: 0,
  totalCents: 120000,
  state,
  stateHistory: [],
  modality: 'recoleccion',
  deliveryDate,
  shiftId: null,
  deliveryTime: '10:00',
  createdAt: '2026-12-18T18:00:00.000Z',
  createdBy: 'uid-florista',
  pending: false,
  practice: false,
  lines: [],
  fields: {
    quoteId,
    booking117: JSON.stringify({ workshop: 'taller-1', session: 's1', proposal: quoteId }),
    folio: `D1-${id.slice(-4)}`,
    description: `Ramo real ${quoteId}`,
    state,
    deliveryDate,
    totalCents: 120000,
  },
} as unknown as OrderRecord);

const realPayment = (id: string, orderId: string, amountCents: number): Payment => ({
  id,
  orderId,
  amountCents,
  method: 'efectivo',
  effectiveDate: '2026-12-19',
  createdAt: '2026-12-19T18:00:00.000Z',
  createdBy: 'uid-florista',
  note: null,
  reverses: null,
  replaces: null,
});

const synthetic = (group: NoticeGroup117, kind: NoticeKind117, late = false): WorkshopNotice117 => ({
  id: `${group}:${kind}`,
  version: 'v1',
  group,
  kind,
  title: kind,
  detail: '',
  target: { kind: 'agenda' },
  late,
});

const reviewFailedPayment = (opId: string, paymentId: string, orderId: string): FailedOp => ({
  localSeq: 1,
  reason: 'rejected',
  record: null,
  op: {
    opId,
    entity: 'payment',
    kind: 'append',
    entityId: paymentId,
    fields: {
      orderId,
      amountCents: 50000,
      method: 'efectivo',
      effectiveDate: '2026-12-19',
      note: null,
      createdAt: '2026-12-19T18:00:00.000Z',
      createdBy: 'uid-florista',
      reverses: null,
    },
  },
} as unknown as FailedOp);

describe('Avisos del taller · permisos existentes', () => {
  it('colaboradora sin pedidos no ve pedidos, cobros, fechas ni solicitudes; sí sus cotizaciones', () => {
    const rights = noticeRights117('uid-colab', { role: 'colaboradora', permissions: [] });
    expect(rights).toEqual({ pedidos: false, quotes: true, admin: false, dates: false, people: false });
  });

  it('pedidos habilita Pedidos y Cobros, pero fechas y solicitudes siguen siendo de administración', () => {
    const rights = noticeRights117('uid-colab', { role: 'colaboradora', permissions: ['pedidos'] });
    expect(rights.pedidos).toBe(true);
    expect(rights.admin).toBe(false);
    expect(rights.dates).toBe(false);
    expect(rights.people).toBe(false);
  });

  it('administración y modo local conservan todo; una cuenta vinculada sin cuenta verificada no ve pedidos ni admin', () => {
    expect(noticeRights117('uid-admin', { role: 'admin', permissions: [] })).toEqual({ pedidos: true, quotes: true, admin: true, dates: true, people: true });
    expect(noticeRights117(null, null)).toEqual({ pedidos: true, quotes: true, admin: true, dates: true, people: true });
    expect(noticeRights117('uid-colab', null)).toEqual({ pedidos: false, quotes: true, admin: false, dates: false, people: false });
  });

  it('la lista aplica los permisos: falta apartar solo con pedidos; fechas y solicitudes solo con administración', () => {
    const input = {
      workshop: 'taller-1',
      sessionKey: 's1',
      today: '2026-12-20',
      linkedCode: 'uid',
      orders: [],
      payments: [],
      quotes: [quote('q1')],
      materials: [],
      dates: dates(),
      people: [person('p1')],
    };
    const none = workshopNotices117({ ...input, account: { role: 'colaboradora', permissions: [] } });
    expect(none.map((notice) => notice.kind)).toEqual([]);

    const pedidos = workshopNotices117({ ...input, account: { role: 'colaboradora', permissions: ['pedidos'] } });
    expect(pedidos.map((notice) => notice.kind)).toEqual(['falta-apartar']);

    const admin = workshopNotices117({ ...input, account: { role: 'admin', permissions: [] } });
    expect(admin.map((notice) => notice.group)).toEqual(['pedidos', 'fechas', 'personas']);
    expect(admin.map((notice) => notice.kind)).toEqual(['falta-apartar', 'fecha', 'solicitud']);
  });
});

describe('Avisos del taller · conteos, exclusión, día y orden v1.17', () => {
  it('excluye cancelados, entregados pagados y pedidos fuera de hoy/mañana/vencidos', () => {
    expect(orderNoticeKind117(order('cancelado', '2026-12-18'), 500, '2026-12-20')).toBeNull();
    expect(orderNoticeKind117(order('entregado', '2026-12-18'), 0, '2026-12-20')).toBeNull();
    expect(orderNoticeKind117(order('entregado', '2026-12-18'), 500, '2026-12-20')).toBe('entregado-por-cobrar');
    expect(orderNoticeKind117(order('confirmado', '2026-12-18'), 500, '2026-12-20')).toBe('vencido');
    expect(orderNoticeKind117(order('confirmado', '2026-12-20'), 500, '2026-12-20')).toBe('hoy');
    expect(orderNoticeKind117(order('confirmado', '2026-12-21'), 500, '2026-12-20')).toBe('manana');
    expect(orderNoticeKind117(order('confirmado', '2026-12-22'), 500, '2026-12-20')).toBeNull();
    expect(orderNoticeKind117(order('pendiente_anticipo', '2026-12-18'), 0, '2026-12-20')).toBe('vencido');
  });

  it('ordena grupos v1.17 y, dentro de Pedidos, vencido → falta apartar → hoy → mañana → resumen', () => {
    const shuffled = [
      synthetic('personas', 'solicitud'),
      synthetic('fechas', 'fecha'),
      synthetic('cobros', 'pago-por-revisar'),
      synthetic('pedidos', 'resumen'),
      synthetic('pedidos', 'manana'),
      synthetic('pedidos', 'hoy'),
      synthetic('pedidos', 'falta-apartar'),
      synthetic('pedidos', 'vencido', true),
      synthetic('cotizaciones', 'borrador-con-cambio'),
      synthetic('cobros', 'entregado-por-cobrar'),
    ];
    expect(sortNotices117(shuffled).map((notice) => notice.kind)).toEqual([
      'vencido', 'falta-apartar', 'hoy', 'manana', 'resumen',
      'entregado-por-cobrar', 'pago-por-revisar', 'borrador-con-cambio', 'fecha', 'solicitud',
    ]);
  });

  it('cuenta solo los atrasados marcados como elegibles y no los demás avisos', () => {
    const notices = [
      synthetic('pedidos', 'vencido', true),
      synthetic('pedidos', 'vencido', true),
      synthetic('pedidos', 'hoy'),
      synthetic('cobros', 'pago-por-revisar'),
    ];
    expect(lateNoticeCount117(notices)).toBe(2);
  });

  it('el día cambia la lectura: una fecha anual aparece dentro de su aviso y desaparece fuera de plazo', () => {
    const base = {
      workshop: 'taller-1', sessionKey: 's1', linkedCode: null, account: null,
      orders: [], payments: [], quotes: [], materials: [], dates: dates(), people: [],
    };
    expect(workshopNotices117({ ...base, today: '2026-12-17' }).some((notice) => notice.kind === 'fecha')).toBe(false);
    expect(workshopNotices117({ ...base, today: '2026-12-20' }).filter((notice) => notice.kind === 'fecha')).toHaveLength(1);
    expect(workshopNotices117({ ...base, today: '2026-12-26' }).some((notice) => notice.kind === 'fecha')).toBe(false);
  });

  it('una fecha y una preparación generan dos avisos de fechas con grupo, tipo e ID exactos', () => {
    const fixture = {
      enabled: true,
      annual: [{ id: 'navidad', name: 'Navidad', m: 12, d: 25, lead: 7, on: true }],
      peaks: [{ id: 'preparacion', name: 'Preparación', from: '2026-12-22', to: '2026-12-24' }],
      promos: [],
    } as unknown as Dates547;
    const base = {
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      orders: [], payments: [], quotes: [], materials: [], people: [],
    };
    const fechas = workshopNotices117({ ...base, dates: fixture }).filter((notice) => notice.group === 'fechas');
    expect(fechas.map((notice) => ({ id: notice.id, group: notice.group, kind: notice.kind }))).toEqual([
      { id: 'fecha:annualnavidad2026-12-25', group: 'fechas', kind: 'fecha' },
      { id: 'fecha:peakpreparacion2026-12-22', group: 'fechas', kind: 'fecha' },
    ]);
  });

  it('un pedido real pareado conserva fechas y cobro usando los campos crudos de su cotización', () => {
    const quotedBeforeCall = bookingAgreement117.quoted.length;
    const todayQuote = 'q-real-hoy';
    const deliveredQuote = 'q-real-entregado';
    const todayOrder = realOrder('order-0001', todayQuote, 'confirmado', '2026-12-20');
    const deliveredOrder = realOrder('order-0002', deliveredQuote, 'entregado', '2026-12-19');
    const notices = workshopNotices117({
      workshop: 'taller-1',
      sessionKey: 's1',
      today: '2026-12-20',
      linkedCode: null,
      account: null,
      orders: [todayOrder, deliveredOrder],
      payments: [
        realPayment('pay-0001', todayOrder.id, 50000),
        realPayment('pay-0002', deliveredOrder.id, 20000),
      ],
      quotes: [
        quote(todayQuote, { status: 'aceptada' }),
        quote(deliveredQuote, { status: 'aceptada' }),
      ],
      quoteFields: new Map([
        [todayQuote, rawQuoteFields(todayQuote)],
        [deliveredQuote, rawQuoteFields(deliveredQuote)],
      ]),
      materials: [],
      dates: null,
      people: [],
    });

    const todayNotice = notices.find((notice) => notice.id === `pedido:hoy:${todayOrder.id}`);
    expect(todayNotice?.group).toBe('pedidos');
    expect(todayNotice?.target).toEqual({ kind: 'order', orderId: todayOrder.id });
    expect(todayNotice?.detail).toContain('Saldo');

    const cobro = notices.find((notice) => notice.id === `cobro:entregado:${deliveredOrder.id}`);
    expect(cobro?.group).toBe('cobros');
    expect(cobro?.kind).toBe('entregado-por-cobrar');
    expect(cobro?.target).toEqual({ kind: 'order', orderId: deliveredOrder.id });
    expect(cobro?.detail).toContain('Saldo');

    const quotedThisCall = bookingAgreement117.quoted.slice(quotedBeforeCall);
    expect(quotedThisCall).toHaveLength(2);
    for (const fields of quotedThisCall) {
      expect(fields).toMatchObject({
        proposal117: expect.any(String),
        imageKeys: JSON.stringify([]),
        imageNotes: null,
      });
      for (const key of ['sent117', 'draft117', 'answer117', 'imageKeys', 'imageNotes']) {
        expect(Object.prototype.hasOwnProperty.call(fields, key)).toBe(true);
      }
    }
  });

  it('los destinos conservan la cotización concreta y la persona concreta', () => {
    const accepted = 'q-falta-apartar';
    const draft = 'q-borrador';
    const notices = workshopNotices117({
      workshop: 'taller-1',
      sessionKey: 's1',
      today: '2026-12-20',
      linkedCode: null,
      account: null,
      orders: [],
      payments: [],
      quotes: [
        quote(accepted, { status: 'aceptada' }),
        quote(draft, {
          status: 'borrador',
          lines: [{ type: 'material', materialId: 'material-que-cambio', name: 'Rosa', kind: 'flor', measure: 'unidad', qty: '1', unitsPerPackage: 1, packagePriceCents: 1000, applyFactor: true, recipeUnit: 'tallo', seasonApplied: false }],
        }),
      ],
      materials: [],
      dates: null,
      people: [person('p-solicitud')],
    });

    expect(notices.find((notice) => notice.id === `pedido:falta-apartar:${accepted}`)?.target).toEqual({
      kind: 'quotes', quoteId: accepted,
    });
    expect(notices.find((notice) => notice.id === `cotizacion:borrador:${draft}`)?.target).toEqual({
      kind: 'quotes', quoteId: draft,
    });
    expect(notices.find((notice) => notice.id === 'persona:solicitud:p-solicitud')?.target).toEqual({
      kind: 'people', uid: 'p-solicitud',
    });
  });

  it('la lista vacía no inventa avisos y una sesión inactiva no publica los del alcance anterior', () => {
    const emptyDates = { enabled: true, annual: [], peaks: [], promos: [] } as unknown as Dates547;
    const input = {
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      orders: [], payments: [], quotes: [], materials: [], dates: emptyDates, people: [],
    };
    expect(workshopNotices117(input)).toEqual([]);
    expect(workshopNotices117({ ...input, dates: null, people: null })).toEqual([]);
    expect(workshopNotices117({ ...input, active: false })).toEqual([]);
  });

  it('pago por revisar usa el mismo ID elegible que Pagos por revisar y omite cancelados e inválidos', () => {
    const validQuote = 'q-review-ok';
    const cancelledQuote = 'q-review-cancelado';
    const validOrder = realOrder('order-review-ok', validQuote, 'confirmado', '2026-12-20');
    const cancelledOrder = realOrder('order-review-cancelado', cancelledQuote, 'cancelado', '2026-12-20');
    const checks = JSON.stringify({
      'pay-check-ok': { issue: 'duplicado', by: 'uid-florista', at: '2026-12-19T18:00:00.000Z' },
      'pay-check-cancelado': { issue: 'duplicado', by: 'uid-florista', at: '2026-12-19T18:00:00.000Z' },
    });
    const validChecked = { ...validOrder, fields: { ...validOrder.fields, paymentChecks117: checks } } as OrderRecord;
    const cancelledChecked = { ...cancelledOrder, fields: { ...cancelledOrder.fields, paymentChecks117: checks } } as OrderRecord;
    const base = {
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      orders: [validChecked, cancelledChecked],
      payments: [
        realPayment('pay-check-ok', validChecked.id, 50000),
        realPayment('pay-check-cancelado', cancelledChecked.id, 50000),
      ],
      quotes: [quote(validQuote), quote(cancelledQuote)],
      quoteFields: new Map([[validQuote, rawQuoteFields(validQuote)], [cancelledQuote, rawQuoteFields(cancelledQuote)]]),
      materials: [], dates: null, people: [],
    };
    const notices = workshopNotices117(base);
    expect(notices.filter((notice) => notice.kind === 'pago-por-revisar').map((notice) => notice.id)).toEqual([
      `cobro:revisar:${validChecked.id}:pay-check-ok`,
    ]);
    expect(notices.find((notice) => notice.kind === 'pago-por-revisar')?.target).toEqual({
      kind: 'review', orderId: validChecked.id, paymentId: 'pay-check-ok',
    });

    const failedCancelled = [reviewFailedPayment('op-cancelado', 'pay-fantasma-cancelado', cancelledChecked.id)];
    expect(workshopNotices117({ ...base, orders: [cancelledChecked], payments: [], failed: failedCancelled })
      .filter((notice) => notice.kind === 'pago-por-revisar')).toEqual([]);

    const failedInvalid = [reviewFailedPayment('op-invalido', 'pay-fantasma', 'order-inexistente')];
    expect(workshopNotices117({ ...base, orders: [], payments: [], failed: failedInvalid })
      .filter((notice) => notice.kind === 'pago-por-revisar')).toEqual([]);

    const brokenOrder = { id: 'order-invalido', state: 'confirmado' } as unknown as OrderRecord;
    expect(workshopNotices117({ ...base, orders: [brokenOrder], payments: [], failed: [reviewFailedPayment('op-roto', 'pay-roto', brokenOrder.id)] })
      .filter((notice) => notice.kind === 'pago-por-revisar')).toEqual([]);

    const failedValid = [reviewFailedPayment('op-ok', 'pay-fantasma-ok', validChecked.id)];
    expect(workshopNotices117({
      ...base, orders: [validChecked], payments: [], quotes: [quote(validQuote)],
      quoteFields: new Map([[validQuote, rawQuoteFields(validQuote)]]), failed: failedValid,
    }).filter((notice) => notice.kind === 'pago-por-revisar')).toEqual([]);
  });

  it('Cobros usa el cálculo exacto de la bandeja: solo pago real positivo con marca vigente y pedido elegible', () => {
    const quoteId = 'q-review-real';
    const order = realOrder('order-review-real', quoteId, 'confirmado', '2026-12-20');
    const checks = JSON.stringify({
      'pay-real': { issue: 'duplicado', by: 'uid-florista', at: '2026-12-19T18:00:00.000Z' },
      'pay-anulado': { issue: 'rechazado', by: 'uid-florista', at: '2026-12-19T18:00:00.000Z' },
      'pay-resuelto': { issue: 'rechazado', by: 'uid-florista', at: '2026-12-19T18:00:00.000Z', result: 'verificado', resolvedAt: '2026-12-19T19:00:00.000Z', resolvedBy: 'uid-florista' },
    });
    const checked = { ...order, fields: { ...order.fields, paymentChecks117: checks } } as OrderRecord;
    const base = {
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      orders: [checked],
      payments: [
        realPayment('pay-real', checked.id, 50000),
        realPayment('pay-anulado', checked.id, 30000),
        realPayment('pay-resuelto', checked.id, 20000),
        { ...realPayment('pay-reverso', checked.id, -30000), reverses: 'pay-anulado' },
      ],
      quotes: [quote(quoteId)],
      quoteFields: new Map([[quoteId, rawQuoteFields(quoteId)]]),
      materials: [], dates: null, people: [],
    };
    const notices = workshopNotices117(base).filter((notice) => notice.kind === 'pago-por-revisar');
    expect(notices.map((notice) => ({ id: notice.id, target: notice.target }))).toEqual([{
      id: `cobro:revisar:${checked.id}:pay-real`,
      target: { kind: 'review', orderId: checked.id, paymentId: 'pay-real' },
    }]);
  });

  it('Falta apartar y Borrador derivan registros crudos v1.17 reales del store sin QuoteRecord legacy', () => {
    const acceptedId = 'q-raw-aceptada';
    const draftId = 'q-raw-borrador';
    const acceptedFixture = realRaw117Fixture(acceptedId);
    const draftFixture = realRaw117Fixture(draftId);
    const accepted = acceptedFixture.accepted;
    const draft = draftFixture.draft;
    expect(accepted.status).toBe('enviada');
    expect(JSON.parse(String(accepted.answer117)).kind).toBe('accepted');
    expect(draft.status).toBe('borrador');
    expect(draft.finalPriceCents).toBe(900);
    const draftSchema = JSON.parse(String(draft.draft117));
    expect(draftSchema.details).toEqual(acceptedFixture.details);

    const base = {
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      author: 'uid-florista',
      orders: [], payments: [],
      quotes: [],
      quoteFields: new Map([[acceptedId, accepted], [draftId, draft]]),
      materials: [], dates: null, people: [],
    };
    const notices = workshopNotices117(base);
    const waiting = notices.find((notice) => notice.id === `pedido:falta-apartar:${acceptedId}`);
    expect(waiting?.target).toEqual({ kind: 'quotes', quoteId: acceptedId });
    expect(notices.find((notice) => notice.id === `cotizacion:borrador:${draftId}`)?.target).toEqual({
      kind: 'quotes', quoteId: draftId,
    });

    const context = { workshop: 'taller-1', sessionKey: 's1', author: 'uid-florista' };
    const candidate = noticeQuoteCandidate117(acceptedId, accepted, context);
    expect(candidate?.status).toBe('aceptada');
    expect(candidate?.finalPriceCents).toBe(900);
    expect(candidate?.acceptedAt).toBe(acceptedFixture.acceptedAnswer.at);
    expect(noticeQuoteCandidate117(draftId, draft, context)?.status).toBe('borrador');
    expect(noticeQuoteCandidate117(draftId, { ...draft, draft117: '{}' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(draftId, { ...draft, status: 'cancelada' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(draftId, { ...draft, finalPriceCents: 901 }, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, accepted, { ...context, author: 'otra-uid' })).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, accepted, { ...context, workshop: 'otro-taller' })).toBeNull();
    expect(noticeQuoteCandidate117('q-otra-propuesta', accepted, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, { ...accepted, status: 'cancelada' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, acceptedFixture.declined, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, acceptedFixture.sent, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, { ...accepted, answer117: JSON.stringify({ accepted: false }) }, context)).toBeNull();
    expect(noticeQuoteCandidate117(acceptedId, { ...accepted, proposal117: 'otra-propuesta' }, context)).toBeNull();
  });
});

describe('Avisos del taller · descarte por identidad y recuperación vigente', () => {
  const keyFor = (workshop: string, account: string) => noticesStorageKey117(workshop, account);

  it('guarda solo ID y versión, por cuenta y taller, sin PII', () => {
    const storage = new MemoryStorage117();
    const a = synthetic('pedidos', 'hoy');
    const entries = [{ id: a.id, version: noticeVersion117(['privado', 'Nombre Secreto', 'correo@example.com']) }];
    expect(writeDismissals117(keyFor('taller-1', 'uid-a'), entries, storage)).toBe(true);
    const raw = storage.values.get(keyFor('taller-1', 'uid-a')) ?? '';
    const parsed = JSON.parse(raw);
    expect(parsed).toEqual([{ id: 'pedidos:hoy', version: entries[0]!.version }]);
    expect(Object.keys(parsed[0])).toEqual(['id', 'version']);
    expect(raw).not.toContain('Nombre Secreto');
    expect(raw).not.toContain('correo@example.com');
    expect(entries[0]!.version).not.toContain('Nombre Secreto');
    expect(entries[0]!.version).not.toContain('correo@example.com');
    expect(readDismissals117(keyFor('taller-1', 'uid-a'), storage)).toEqual(entries);
    expect(readDismissals117(keyFor('taller-1', 'uid-b'), storage)).toEqual([]);
    expect(readDismissals117(keyFor('taller-2', 'uid-a'), storage)).toEqual([]);
  });

  it('un aviso real con ID y datos sensibles guarda el ID exacto y la versión hash no expone la PII', () => {
    const storage = new MemoryStorage117();
    const key = keyFor('taller-1', 'uid-a');
    const sensitiveName = 'Nombre Secreto';
    const sensitiveEmail = 'correo@example.com';
    const sensitiveUid = 'uid-persona-secreta';
    const notices = workshopNotices117({
      workshop: 'taller-1', sessionKey: 's1', today: '2026-12-20', linkedCode: null, account: null,
      orders: [], payments: [], quotes: [], materials: [], dates: null,
      people: [person(sensitiveUid, { name: sensitiveName, email: sensitiveEmail })],
    });
    const notice = notices.find((entry) => entry.id === `persona:solicitud:${sensitiveUid}`);
    expect(notice).toBeDefined();
    expect(writeDismissals117(key, [{ id: notice!.id, version: notice!.version }], storage)).toBe(true);
    const raw = storage.values.get(key) ?? '';
    const parsed = JSON.parse(raw);
    expect(parsed).toEqual([{ id: `persona:solicitud:${sensitiveUid}`, version: notice!.version }]);
    expect(Object.keys(parsed[0])).toEqual(['id', 'version']);
    expect(notice!.version).toMatch(/^[0-9a-z]+$/);
    expect(raw).not.toContain(sensitiveName);
    expect(raw).not.toContain(sensitiveEmail);
    for (const secret of [sensitiveName, sensitiveEmail, sensitiveUid]) {
      expect(notice!.version).not.toContain(secret);
    }
  });

  it('el descarte oculta mientras la versión siga vigente; un cambio relevante lo muestra de nuevo', () => {
    const notice = synthetic('pedidos', 'hoy');
    const entries = [{ id: notice.id, version: notice.version }];
    const same = filterVisibleNotices117([notice], entries);
    expect(same.visible).toEqual([]);
    expect(same.hidden).toEqual([notice]);
    expect(activeDismissedNotices117([notice], entries)).toEqual([notice]);

    const changed = { ...notice, version: noticeVersion117(['otro estado']) };
    expect(filterVisibleNotices117([changed], entries).visible).toEqual([changed]);
    expect(activeDismissedNotices117([changed], entries)).toEqual([]);
  });

  it('si no se puede guardar el descarte, conserva el aviso; recuperar borra solo el alcance actual', () => {
    const storage = new MemoryStorage117();
    const key = keyFor('taller-1', 'uid-a');
    const other = keyFor('taller-1', 'uid-b');
    const notice = synthetic('cobros', 'entregado-por-cobrar');
    const old = [{ id: 'cotizaciones:borrador-con-cambio', version: 'v0' }];
    expect(writeDismissals117(key, old, storage)).toBe(true);
    expect(writeDismissals117(other, old, storage)).toBe(true);

    storage.failWrites = true;
    expect(writeDismissals117(key, [{ id: notice.id, version: notice.version }], storage)).toBe(false);
    expect(readDismissals117(key, storage)).toEqual(old);

    storage.failWrites = false;
    expect(clearDismissals117(key, storage)).toBe(true);
    expect(readDismissals117(key, storage)).toEqual([]);
    expect(readDismissals117(other, storage)).toEqual(old);
  });
});
