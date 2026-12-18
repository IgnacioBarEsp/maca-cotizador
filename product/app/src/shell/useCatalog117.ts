import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import type { SessionApi } from './useSession';
import type { Catalog117 } from '../quote/openEditor117';
import { buildSessionCatalog117 } from './sessionCatalog117';
import { localDate } from '../../../shared/src/domain/quote';

type Slot = {
  session: SessionApi['session'] | null | undefined;
  workshop: string;
  fingerprint?: string;
  ctx?: Catalog117 | null;
};

export function useCatalog117(api: SessionApi, workshop: string, retry: number, editing = false): Catalog117 | null | undefined {
  const { session, catalog, phase, viewStale } = api;
  const [slot, setSlot] = useState<Slot>({ session: null, workshop: '', ctx: undefined });
  const [day, setDay] = useState(() => localDate(new Date()));

  useEffect(() => {
    const refresh = () => setDay(localDate(new Date()));
    const timer = setInterval(refresh, 60_000);
    const web = globalThis as unknown as {
      addEventListener?: (type: string, listener: () => void) => void;
      removeEventListener?: (type: string, listener: () => void) => void;
    };
    if (Platform.OS === 'web') web.addEventListener?.('focus', refresh);
    return () => {
      clearInterval(timer);
      if (Platform.OS === 'web') web.removeEventListener?.('focus', refresh);
    };
  }, []);

  useEffect(() => {
    const s = session;
    if (!s || phase !== 'lista' || viewStale) return;
    if (editing) return;
    let active = true;

    void (async () => {
      try {
        const records = (await s.store.listRecords()).filter(
          (record) => record.entity === 'setting' || record.entity === 'material' || record.entity === 'model',
        );
        if (!active) return;
        const fingerprint = JSON.stringify({
          day,
          records: records
            .map(({ entity, id, fields, deleted }) => ({ entity, id, fields, deleted }))
            .sort((a, b) => a.entity.localeCompare(b.entity) || a.id.localeCompare(b.id)),
        });
        setSlot((prev) => {
          if (prev.fingerprint === fingerprint && prev.session === s && prev.workshop === workshop) return prev;
          return {
            session: s,
            workshop,
            fingerprint,
            ctx: buildSessionCatalog117(records, {
              workshop,
              session: s.dataScope,
              key: Crypto.randomUUID(),
              dateLabel: new Date().toLocaleDateString('es-ES'),
              save: 'local',
              season: false,
              feed: { today: [], drafts: [], waiting: [], review: [], pending: api.pending },
              sales: [],
            }, !s.linkedCode),
          };
        });
      } catch {
        if (!active) return;
        setSlot({ session: s, workshop, fingerprint: undefined, ctx: null });
      }
    })();

    return () => { active = false; };
  }, [session, catalog, phase, retry, workshop, editing, viewStale, day]);

  return slot.session === session && slot.workshop === workshop ? slot.ctx : undefined;
}
