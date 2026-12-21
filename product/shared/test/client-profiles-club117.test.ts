import { describe, expect, it } from 'vitest';
import {
  CLIENT_PROFILE_CLUB_REASON117,
  joinClubProblem117,
  splitClubProblem117,
  type ClientProfileClubFacts117,
} from '../src/domain/client-profiles117';
import {
  giftOrderIdFor,
  redemptionId,
  type ClubOrder,
  type ClubPayment,
  type ClubRedemption,
  type ClubWindow,
} from '../src/domain/club-florece';

// Fictitious data only. A has 8 qualifying orders and B has 1; all inside the 2026 campaign.
const A = 'cli-ficticia-a';
const B = 'cli-ficticia-b';
const WINDOW: ClubWindow = { startDate: '2026-03-01', endDate: '2026-12-31' };
const TODAY = '2026-12-14';
const CREATED_AT = '2026-06-10T18:00:00.000Z';

function ordersFor(clientId: string, prefix: string, count: number): ClubOrder[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `ord-${prefix}-${index + 1}`,
    clientId,
    state: 'entregado',
    itemsCents: 60_000,
    totalCents: 60_000,
    createdAt: CREATED_AT,
  }));
}

function paymentFor(order: ClubOrder): ClubPayment {
  return { orderId: order.id, amountCents: order.totalCents };
}

const ORDERS = [...ordersFor(A, 'a', 8), ...ordersFor(B, 'b', 1)];
const PAYMENTS = ORDERS.map(paymentFor);

function activeRedemption(): ClubRedemption {
  const id = redemptionId(A, 1);
  return {
    id,
    clientId: A,
    cardNumber: 1,
    redeemedAt: '2026-10-01T18:00:00.000Z',
    redeemedBy: 'florista-ficticia',
    attempt: 1,
    giftOrderId: giftOrderIdFor(id, 1),
    undoneAt: null,
  };
}

function facts(redemptions: ClubRedemption[] = []): ClientProfileClubFacts117 {
  return { orders: ORDERS, payments: PAYMENTS, redemptions, window: WINDOW, today: TODAY };
}

describe('client profiles Club attribution (#629)', () => {
  it('uses the club attribution reason', () => {
    expect(CLIENT_PROFILE_CLUB_REASON117).toBe('club_attribution_insufficient');
  });

  it('blocks split despite equal numerical balance while the active redemption has no consumed-order attribution', () => {
    // Before: 9 earned - 8 consumed = 1. After: A 8 - 8 = 0, B 1 = 1. Consumed: 1 = 1.
    const result = splitClubProblem117({
      sourceIds: [A, B],
      memberSourceIds: [[A], [B]],
      facts: facts([activeRedemption()]),
    });
    expect(result).toEqual({ ok: false, reason: 'club_attribution_insufficient' });
  });

  it('blocks join with a changed component and the same active redemption', () => {
    const result = joinClubProblem117({
      groupSourceIds: [[A], [B]],
      mergedSourceIds: [A, B],
      facts: facts([activeRedemption()]),
    });
    expect(result).toEqual({ ok: false, reason: 'club_attribution_insufficient' });
  });

  it('allows split and join when there is no active redemption', () => {
    const noRedemptions = facts();
    expect(splitClubProblem117({ sourceIds: [A, B], memberSourceIds: [[A], [B]], facts: noRedemptions }))
      .toEqual({ ok: true, beforePositive: 9, afterPositive: 9, beforeConsumed: 0, afterConsumed: 0 });
    expect(joinClubProblem117({ groupSourceIds: [[A], [B]], mergedSourceIds: [A, B], facts: noRedemptions }))
      .toEqual({ ok: true, beforePositive: 9, afterPositive: 9, beforeConsumed: 0, afterConsumed: 0 });
  });

  it('allows split and join when the redemption is explicitly undone and non-historical', () => {
    const undone = facts([{
      ...activeRedemption(),
      undoneAt: '2026-10-02T18:00:00.000Z',
      historical: false,
    }]);
    expect(splitClubProblem117({ sourceIds: [A, B], memberSourceIds: [[A], [B]], facts: undone }))
      .toEqual({ ok: true, beforePositive: 9, afterPositive: 9, beforeConsumed: 0, afterConsumed: 0 });
    expect(joinClubProblem117({ groupSourceIds: [[A], [B]], mergedSourceIds: [A, B], facts: undone }))
      .toEqual({ ok: true, beforePositive: 9, afterPositive: 9, beforeConsumed: 0, afterConsumed: 0 });
  });

  it('allows split and join when the active redemption component is unchanged', () => {
    const active = facts([activeRedemption()]);
    expect(splitClubProblem117({ sourceIds: [A, B], memberSourceIds: [[A, B]], facts: active }))
      .toEqual({ ok: true, beforePositive: 1, afterPositive: 1, beforeConsumed: 1, afterConsumed: 1 });
    expect(joinClubProblem117({ groupSourceIds: [[A, B]], mergedSourceIds: [A, B], facts: active }))
      .toEqual({ ok: true, beforePositive: 1, afterPositive: 1, beforeConsumed: 1, afterConsumed: 1 });
  });
});
