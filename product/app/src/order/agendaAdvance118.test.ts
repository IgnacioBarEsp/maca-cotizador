import { describe, expect, it } from 'vitest';
import { agendaAdvancePlan118 } from './agendaAdvance118';
import type { AgendaItem117 } from './orderTypes117';
import type { OrderRecord } from './repository';

function row(
  state: OrderRecord['state'],
  modality: OrderRecord['modality'],
  balance: number,
  patch: Partial<AgendaItem117> = {},
): AgendaItem117 {
  return {
    order: {
      id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio',
      folio: 'D1-0001', folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000,
      state, stateHistory: [], modality, deliveryDate: '2026-12-21', shiftId: null, deliveryTime: '12:00',
      createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false, practice: false, lines: [], fields: {},
    },
    meta: {} as AgendaItem117['meta'], payments: [], paid: 1000 - balance, balance,
    turn: '12:00', stage: state, photoKey: null, blocked: false, ...patch,
  };
}

describe('Agenda avance #657 · guardas reales de saldo', () => {
  it('listo + envio con saldo pendiente abre el cobro existente y nunca ejecuta route directo', () => {
    expect(agendaAdvancePlan118(row('listo', 'envio', 500))).toMatchObject({ kind: 'detail', mode: 'settle' });
    expect(agendaAdvancePlan118(row('listo', 'envio', 0))).toMatchObject({ kind: 'apply', action: 'route' });
  });

  it('preparar y marcar listo conservan el flujo de la comanda aun con saldo pendiente', () => {
    expect(agendaAdvancePlan118(row('confirmado', 'envio', 500))).toMatchObject({ kind: 'apply', action: 'prepare' });
    expect(agendaAdvancePlan118(row('en_produccion', 'envio', 500))).toMatchObject({ kind: 'apply', action: 'ready' });
  });

  it('recolección, entrega y anticipo abren su hoja existente sin cobrar ni entregar en silencio', () => {
    expect(agendaAdvancePlan118(row('listo', 'recoleccion', 0))).toMatchObject({ kind: 'detail', mode: 'deliver' });
    expect(agendaAdvancePlan118(row('en_camino', 'envio', 0))).toMatchObject({ kind: 'detail', mode: 'deliver' });
    expect(agendaAdvancePlan118(row('pendiente_anticipo', 'recoleccion', 500))).toMatchObject({ kind: 'detail', mode: 'pay' });
    expect(agendaAdvancePlan118(row('pendiente_anticipo', 'recoleccion', 0))).toMatchObject({ kind: 'detail', mode: null });
    expect(agendaAdvancePlan118(row('entregado', 'recoleccion', 0))).toMatchObject({ kind: 'closed' });
    expect(agendaAdvancePlan118(row('cancelado', 'recoleccion', 0))).toMatchObject({ kind: 'closed' });
    expect(agendaAdvancePlan118(row('confirmado', 'recoleccion', 0, { blocked: true }))).toMatchObject({ kind: 'blocked' });
  });
});
