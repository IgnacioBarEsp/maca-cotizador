import { useState } from 'react';
import { NEW_RESERVE, type ReserveDraft } from '../ui/orderReserveView';

export function useReserveDrafts() {
  const [drafts, setDrafts] = useState(() => new Map<string, ReserveDraft>());
  return {
    get: (quoteId: string) => drafts.get(quoteId) ?? NEW_RESERVE,
    update: (quoteId: string, change: Partial<ReserveDraft>) =>
      setDrafts((old) => new Map(old).set(quoteId, { ...(old.get(quoteId) ?? NEW_RESERVE), ...change })),
    forget: (quoteId: string) => setDrafts((old) => {
      if (!old.has(quoteId)) return old;
      const next = new Map(old);
      next.delete(quoteId);
      return next;
    }),
  };
}
