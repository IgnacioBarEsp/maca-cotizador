import { useEffect, useState } from 'react';
import type { ClubRedemption } from '../../../shared/src/domain/club-florece';
import { firstGiftDay, giftCalendar117 } from '../../../shared/src/domain/club-gift-day117';
import { localDate } from '../../../shared/src/domain/quote';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { CLUB_PROBLEMS, GIFT_PICKUP_TIME, clubMotive, clubView, loadClubRedemptions, redeemClubCard, resolveClubClientIds, takeClubNotice, undoClubRedemption, type ClubView, type ClubWrite } from '../club/clubFlorece';
import type { SessionApi } from '../shell/useSession';

export interface ClubOfClient {
  view: ClubView;
  busy: boolean;
  error: string | null;
  redeem: () => void;
  undo: (id: string) => void;
  /** Por qué un pedido sumó o no; `null` si no cuenta para nadie. */
  motive: (orderId: string) => string | null;
}

/**
 * Club Florece de una clienta (#199, #566). Los canjes viven en la entidad sincronizada `redemption` y su regalo en un
 * pedido a $0 de la misma escritura; la meta antigua se sube una vez y se borra tras la confirmación. Solo cuentan
 * los pedidos de esta ficha. `null` sin pedidos.
 */
export function useClubFlorece(api: SessionApi, clientId: string): ClubOfClient | null {
  const store = api.session?.store;
  const engine = api.session?.engine;
  const author = api.session?.author ?? 'local';
  const [stored, setStored] = useState<ClubRedemption[] | null>(null);
  const [clientIds, setClientIds] = useState<string[]>([clientId]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!store || !engine) { setStored([]); setClientIds([clientId]); return; }
    let live = true;
    const deps = { store, engine, author };
    void Promise.all([loadClubRedemptions(deps, () => live), resolveClubClientIds(deps, clientId, () => live)])
      .then(async ([list, group]) => {
        if (!live) return;
        setStored(list);
        setClientIds(group);
        setNotice(await takeClubNotice(store));
      })
      .catch(() => { if (live) { setStored([]); setClientIds([clientId]); } });
    return () => { live = false; };
  }, [store, engine, author, clientId, api.pending]);
  const orders = api.orderData?.orders ?? [];
  const payments = api.orderData?.payments ?? [];
  if (!api.ordersEnabled || !store || !engine || stored === null) return null;
  const base = { clientIds, orders, payments, today: localDate(new Date()), synced: api.pending === 0 };
  const view = clubView({ ...base, stored, notice });
  async function write(action: () => Promise<ClubWrite>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result.ok) setStored(result.stored);
      else setError(CLUB_PROBLEMS[result.reason] ?? 'No se guardó el canje.');
    } catch {
      setError('No se guardó el canje.');
    } finally {
      setBusy(false);
    }
  }
  const at = () => new Date().toISOString();
  const deps = { store, engine, author };
  return {
    view, busy, error,
    redeem: () => void write(async () => {
      const setting = await store.getRecord('setting', SETTING_ID);
      const today = localDate(new Date());
      const calendar = giftCalendar117(setting && !setting.deleted ? setting.fields : {}, today);
      const day = firstGiftDay(today, calendar);
      if (!day) return { ok: false as const, reason: 'dia' };
      // The first day and the pickup time the web proposes (m4); choosing them here waits for the native redesign.
      return await redeemClubCard(deps, { ...base, cardNumber: view.cardNumber, now: at(), by: author, pickup: { date: day, time: GIFT_PICKUP_TIME } });
    }),
    undo: (id) => void write(() => undoClubRedemption(deps, { ...base, id, now: at() })),
    motive: (orderId) => {
      const order = orders.find((item) => item.id === orderId);
      return order ? clubMotive(order, payments) : null;
    },
  };
}
