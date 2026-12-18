import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import type { SessionApi } from './useSession';
import { useCatalog117 } from './useCatalog117';
import type { Port117 } from '../quote/saveEditor117';
import { privatePhotos117 } from '../quote/privatePhotos117';
import { commitForSession117 } from './guardQuote117';
import { reviewFactory117 } from './reviewFactory117';
import { Loading } from '../ui/kit';
import { QuoteDesk117 } from '../ui/QuoteDesk117';
import { WorkshopFrame117 } from '../ui/WorkshopFrame117';
import { Orders117 } from '../ui/Orders117';
import type { OrdersProps117 } from '../order/orderTypes117';

type AgendaState117 = {
  session: NonNullable<SessionApi['session']>;
  workshop: string;
  initialId?: string;
};

export function ConnectedQuote117({ api, workshop }: { api: SessionApi; workshop: string }) {
  const [retry, setRetry] = useState<number>(0);
  const [notice, setNotice] = useState<boolean>(false);
  const [editing, setEditing] = useState<boolean>(false);
  const [agenda, setAgenda] = useState<AgendaState117 | null>(null);
  const live = useRef<{ ctx: unknown; session: unknown } | null>(null);
  const canStart = useRef(false);
  const ctx = useCatalog117(api, workshop, retry, editing);
  const { session } = api;
  const photos = useMemo(() => session ? privatePhotos117(session.store, session.images) : undefined, [session]);
  const port = useMemo<Port117 | null>(() => session ? {
    deps: {
      store: session.store, engine: session.engine, author: session.author,
      now: () => new Date().toISOString(), newId: Crypto.randomUUID,
    },
    current: c => !!live.current && live.current.ctx === c && live.current.session === session,
  } : null, [session]);

  useLayoutEffect(() => {
    const on = !!ctx && !!session && api.phase === 'lista';
    live.current = on ? { ctx, session } : null;
    canStart.current = on && !api.viewStale;
    return () => { live.current = null; canStart.current = false; };
  }, [api.phase, api.viewStale, ctx, session]);

  useEffect(() => {
    if (!notice) return;
    if (api.phase !== 'lista') { setNotice(false); return; }
    const timer = setTimeout(() => setNotice(false), 3000);
    return () => clearTimeout(timer);
  }, [api.phase, notice]);

  useEffect(() => {
    setAgenda(null);
  }, [api.session, session?.dataScope, api.phase]);

  if (ctx === undefined) return <Loading label="Cargando catálogo…" />;
  if (ctx === null) return (
    <View style={{ flex: 1, backgroundColor: '#FFF9EF', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <Text accessibilityRole="alert" style={{ marginBottom: 16 }}>No se pudo abrir el catálogo.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Reintentar"
        style={{ backgroundColor: '#153253', minHeight: 48, borderRadius: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' }}
        onPress={() => {
          void (async () => {
            try { await api.reread(); } catch {}
            setRetry(n => n + 1);
            if (session?.linkedCode) {
              try { await api.sync(); } catch {}
            }
          })();
        }}>
        <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Reintentar</Text>
      </Pressable>
    </View>
  );
  if (!session || !port) return null;

  const home = (): void => {
    setAgenda(null);
  };

  const openAgenda = (id?: string): void => {
    setEditing(false);
    setAgenda(id === undefined ? { session, workshop } : { session, workshop, initialId: id });
  };

  const isCurrent = (): boolean => port.current(ctx) && canStart.current;

  const mutateOrders = async <T,>(work: (deps: Port117['deps']) => Promise<T>): Promise<T | null> => {
    if (!isCurrent()) return null;
    try {
      const result = await api.change(async (deps) => {
        if (
          deps.store !== port.deps.store ||
          deps.engine !== port.deps.engine ||
          deps.author !== port.deps.author ||
          !isCurrent()
        ) return null;
        return work(deps);
      }, session.dataScope);
      return result ?? null;
    } catch {
      return null;
    }
  };

  const account = api.session !== null && api.account?.uid === port.deps.author ? (api.account ?? null) : null;
  const recorder = account === null ? 'Tú' : (account.name ?? '').trim() || 'Tú';
  const receivers = account === null
    ? [recorder]
    : Array.from(new Set([
        recorder,
        ...(api.people ?? [])
          .filter((person) => person.status === 'activa')
          .map((person) => (person.name ?? '').trim())
          .filter((name) => name.length > 0),
      ]));

  const agendaOn = agenda !== null && agenda.session === session && agenda.workshop === workshop && Platform.OS === 'web' && api.phase === 'lista' && !api.viewStale && photos !== undefined;

  const ordersProps: OrdersProps117 | null = agendaOn && agenda && photos ? {
    port,
    ctx,
    photos,
    current: isCurrent,
    mutate: mutateOrders,
    home,
    ...(agenda.initialId !== undefined ? { initialId: agenda.initialId } : {}),
    snapshot: JSON.stringify([api.orderData?.orders.map((o) => [o.id, o.fields, o.pending]), api.orderData?.payments, api.conflicts, api.failed]),
    recorder,
    receivers,
  } : null;

  return (
    <View style={{ flex: 1 }}>
      {ordersProps !== null && agenda !== null ? (
        <WorkshopFrame117
          current="agenda"
          onOpen={target => {
            if (target === 'home') home();
            else if (target === 'agenda') setAgenda({ session, workshop });
            else setNotice(true);
          }}
          night={false}
          reducedMotion={true}
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={0}
          late={0}
        >
          <Orders117 key={ctx.key + (agenda.initialId ?? '')} {...ordersProps} />
        </WorkshopFrame117>
      ) : (
        <QuoteDesk117
          port={port} ctx={ctx} photos={photos}
          {...(Platform.OS === 'web' ? { reviewFactory: reviewFactory117(api, port, ctx, () => canStart.current, openAgenda) } : {})}
          commit={commitForSession117(api, session.dataScope, port, () => canStart.current, photos)}
          locked={api.phase !== 'lista'} night={false} reducedMotion={true}
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={0} late={0}
          head={{ job: '', channel: 'Instagram', clientName: null, channels: ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] }}
          nextId={Crypto.randomUUID} onSuspend={() => {}}
          onEditing117={setEditing}
          onHandoff={h => {
            if (h.input.kind === 'navigation' && h.input.target === 'agenda') {
              openAgenda();
            } else if (h.input.kind === 'home') {
              if (h.input.action.kind === 'agenda') openAgenda();
              else if (h.input.action.kind === 'sync' && session.linkedCode) {
                void (async () => { try { await api.sync(); } catch {} })();
              } else setNotice(true);
            } else setNotice(true);
          }}
        />
      )}
      {api.viewStale && api.phase === 'lista' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="No se pudo actualizar. Reintentar"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, minHeight: 48, backgroundColor: '#153253', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}
          onPress={() => {
            void (async () => {
              try { await api.reread(); } catch {}
            })();
          }}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', textAlign: 'center' }}>No se pudo actualizar. Reintentar</Text>
        </Pressable>
      ) : null}
      {notice && api.phase === 'lista' ? (
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 96, left: 0, right: 0, alignItems: 'center' }}>
          <Text accessibilityRole="alert" style={{ backgroundColor: '#153253', color: '#FFFFFF', padding: 14, borderRadius: 15, maxWidth: '92%' }}>
            Esta función aún no está disponible.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
