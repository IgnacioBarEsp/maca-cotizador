import { useEffect, useState } from 'react';
import type { ClubRedemption } from '../../../shared/src/domain/club-florece';
import { localDate } from '../../../shared/src/domain/quote';
import { CLUB_META, CLUB_PROBLEMS, clubMotive, clubView, readClubRedemptions, redeemClubCard, undoClubRedemption, type ClubView, type ClubWrite } from '../club/clubFlorece';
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
 * Club Florece de una clienta (#199). Los canjes de este teléfono viven en su meta hasta que exista la entidad (tarea 3.3);
 * los pedidos de regalo que ya llegaron suman los suyos. Solo cuentan los pedidos de esta ficha. `null` sin pedidos.
 */
export function useClubFlorece(api: SessionApi, clientId: string): ClubOfClient | null {
  const store = api.session?.store;
  const [stored, setStored] = useState<ClubRedemption[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void store?.getMeta(CLUB_META).then((raw) => { if (live) setStored(readClubRedemptions(raw)); }).catch(() => { if (live) setStored([]); });
    return () => { live = false; };
  }, [store]);
  const orders = api.orderData?.orders ?? [];
  const payments = api.orderData?.payments ?? [];
  if (!api.ordersEnabled || !store || stored === null) return null;
  const base = { clientIds: [clientId], orders, payments, today: localDate(new Date()), synced: api.pending === 0 };
  const view = clubView({ ...base, stored });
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
  return {
    view, busy, error,
    redeem: () => void write(() => redeemClubCard(store, { ...base, cardNumber: view.cardNumber, now: at(), by: api.session?.author ?? 'local' })),
    undo: (id) => void write(() => undoClubRedemption(store, { ...base, id, now: at() })),
    motive: (orderId) => {
      const order = orders.find((item) => item.id === orderId);
      return order ? clubMotive(order, payments) : null;
    },
  };
}
