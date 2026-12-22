import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readBook117,
  reverseBook117,
  submitBook117,
  type Booked117,
} from '../order/book117';
import {
  assessBook117,
  startBook117,
  type Agreed117,
  type BookForm117,
  type Rules117,
} from '../order/bookingRules117';
import type { ReviewProps117 } from './reviewProps117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import type { ClientRecord } from '../quote/repository';
import { saveClient } from '../quote/repository';
import { bookingChannelForClientChannel118, newClientError118 } from '../order/booking118';
import type { ClientChannel } from '../../../shared/src/domain/quote';

const MESSAGES117 = {
  load: 'No se pudo cargar la propuesta.',
  notReady: 'La propuesta aún no está lista.',
  invalid: 'Revisa los datos de la reserva.',
  save: 'No se pudo guardar la reserva. Inténtalo de nuevo.',
  reverse: 'No se pudo revertir el pago. Inténtalo de nuevo.',
} as const;

type Preview117 = {
  owner: Agreed117;
  url: string | null;
};

function releasePreview117(url: string | null): void {
  if (url === null || url === '') return;
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}

export function useBooking117(props: ReviewProps117) {
  const propsRef = useRef<ReviewProps117>(props);
  propsRef.current = props;

  const aliveRef = useRef<boolean>(true);
  const loadGenRef = useRef<number>(0);
  const busyRef = useRef<boolean>(false);

  const aRef = useRef<Agreed117 | null>(null);
  const rRef = useRef<Rules117 | null>(null);
  const bRef = useRef<BookForm117 | null>(null);
  const savedRef = useRef<Booked117 | null>(null);

  const [a, setA] = useState<Agreed117 | null>(null);
  const [r, setR] = useState<Rules117 | null>(null);
  const [b, setBState] = useState<BookForm117 | null>(null);
  const [duplicate, setDuplicate] = useState<Booked117 | null>(null);
  const [saved, setSavedState] = useState<Booked117 | null>(null);
  const [preview, setPreview] = useState<Preview117 | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [orderDays, setOrderDays] = useState<Record<string, number>>({});
  const [orderHours, setOrderHours] = useState<Record<string, number>>({});
  const [error, setError] = useState<string>('');
  const [busy, setBusyState] = useState<boolean>(true);

  useEffect(() => {
    aliveRef.current = true;
    const gen = loadGenRef.current + 1;
    loadGenRef.current = gen;

    const initialProps = propsRef.current;
    if (!initialProps.current()) {
      return () => {
        aliveRef.current = false;
        loadGenRef.current += 1;
      };
    }

    busyRef.current = true;
    setBusyState(true);
    void readBook117(initialProps)
      .then((res) => {
        if (gen !== loadGenRef.current || !aliveRef.current) return;
        const latest = propsRef.current;
        if (!latest.current()) {
          busyRef.current = false;
          setBusyState(false);
          return;
        }

        aRef.current = res.a;
        rRef.current = res.r;
        setA(res.a);
        setR(res.r);
        const loadedClients = res.clients ?? [];
        setClients(loadedClients);
        setOrderDays(res.orderDays ?? {});
        setOrderHours(res.orderHours ?? {});

        if (res.existing !== null) {
          savedRef.current = res.existing;
          setSavedState(res.existing);
          if (latest.bookDraft) latest.bookDraft.current = null;
        } else {
          savedRef.current = null;
          setSavedState(null);
        }

        const draft = res.existing === null ? latest.bookDraft?.current : null;
        let form: BookForm117 | null = null;
        if (
          draft !== null &&
          draft !== undefined &&
          draft.base === latest.base &&
          draft.proposal === latest.proposal &&
          draft.workshop === latest.ctx.data.workshop &&
          draft.session === latest.ctx.data.sessionKey
        ) {
          form = draft.form;
        } else {
          try {
            form = startBook117(res.a, res.r, latest.port.deps.now());
            const clientId = res.a.snapshot.clientId;
            const client = typeof clientId === 'string' ? loadedClients.find((entry) => entry.id === clientId) : undefined;
            if (client) {
              form = {
                ...form,
                buyer: client.name,
                clientId: client.id,
                clientChannel: client.channel,
                channel: bookingChannelForClientChannel118(client.channel),
                ...(client.phone ? { phone: client.phone } : {}),
              };
            }
          } catch {
            form = null;
          }
        }

        bRef.current = form;
        setBState(form);
        setDuplicate(null);
        setError(form === null ? MESSAGES117.load : '');
        busyRef.current = false;
        setBusyState(false);
      })
      .catch(() => {
        if (gen !== loadGenRef.current || !aliveRef.current) return;
        busyRef.current = false;
        setBusyState(false);
        if (!propsRef.current.current()) return;
        setError(MESSAGES117.load);
      });

  return () => {
    aliveRef.current = false;
    loadGenRef.current += 1;
    busyRef.current = false;
  };
  }, []);

  useEffect(() => {
    if (a === null || a.photoKey === null) {
      setPreview(null);
      return;
    }

    const p = propsRef.current;
    if (!p.current()) {
      setPreview(null);
      return;
    }

    let cancelled = false;
    let url: string | null = null;
    let request: Promise<string | null>;

    try {
      request = p.photos.preview(a.photoKey);
    } catch {
      setPreview({ owner: a, url: null });
      return () => {
        cancelled = true;
        releasePreview117(url);
      };
    }

    request.then(
      (nextUrl) => {
        if (cancelled || !aliveRef.current) {
          releasePreview117(nextUrl);
          return;
        }
        url = nextUrl ?? null;
        setPreview({ owner: a, url });
      },
      () => {
        if (cancelled || !aliveRef.current) return;
        url = null;
        setPreview({ owner: a, url: null });
      }
    );

    return () => {
      cancelled = true;
      releasePreview117(url);
    };
  }, [a]);

  let calc: ReturnType<typeof assessBook117> | null = null;
  if (a !== null && r !== null && b !== null) {
    try {
      calc = assessBook117(b, a, r, props.port.deps.now());
    } catch {
      calc = null;
    }
  }

  const edit = useCallback((patch: Partial<BookForm117>): void => {
    const current = bRef.current;
    if (current === null) return;
    const next: BookForm117 = { ...current, ...patch };
    const p = propsRef.current;
    if (p.current() && p.bookDraft) {
      p.bookDraft.current = {
        base: p.base,
        proposal: p.proposal,
        workshop: p.ctx.data.workshop,
        session: p.ctx.data.sessionKey,
        form: next,
      };
    }
    bRef.current = next;
    setBState(next);
    setError('');
  }, []);

  const save = useCallback((allowDuplicate?: boolean): void => {
    if (busyRef.current) return;

    const p = propsRef.current;
    if (!p.current()) return;

    const form = bRef.current;
    const agreed = aRef.current;
    const rules = rRef.current;

    if (form === null || agreed === null || rules === null) {
      setError(MESSAGES117.notReady);
      return;
    }

    let check: ReturnType<typeof assessBook117> | null = null;
    try {
      check = assessBook117(form, agreed, rules, p.port.deps.now());
    } catch {
      check = null;
    }

    if (check === null) {
      setError(MESSAGES117.invalid);
      return;
    }

    if (check.error !== '') {
      setError(check.error);
      return;
    }

    busyRef.current = true;
    setBusyState(true);
    setError('');
    setDuplicate(null);

    void (async () => {
      try {
        const result = await submitBook117(p, form, allowDuplicate);
        if (!aliveRef.current) return;

        if ('duplicate' in result) {
          setDuplicate(result.duplicate);
        } else {
          savedRef.current = result.saved;
          setSavedState(result.saved);
          if (p.bookDraft) p.bookDraft.current = null;
          setDuplicate(null);
          setError('');
        }
      } catch {
        if (!aliveRef.current) return;
        const latest = propsRef.current;
        const denied = latest.canWrite ? !latest.canWrite('pedidos') : false;
        if (!latest.current() && !denied) return;
        setError(denied ? NO_PEDIDOS_PERMISSION117 : MESSAGES117.save);
      } finally {
        busyRef.current = false;
        if (aliveRef.current) {
          setBusyState(false);
        }
      }
    })();
  }, []);

  const clearDuplicate = useCallback((): void => {
    setDuplicate(null);
  }, []);

  /** Alta explícita y separada de la clienta nueva en Apartar: no escribe el pedido ni el pago. */
  const createClientForBooking = useCallback(async (input: {
    name: string;
    phone: string;
    channel: ClientChannel;
  }): Promise<
    | { status: 'saved'; id: string }
    | { status: 'duplicate'; client: ClientRecord }
    | { status: 'error'; message: string }
  > => {
    const p = propsRef.current;
    if (!p.current()) return { status: 'error', message: 'La sesión cambió. Vuelve a abrir la cotización.' };
    if (!p.mutate) return { status: 'error', message: 'No se pudo guardar la clienta. Vuelve a intentarlo.' };
    const validation = newClientError118(input);
    if (validation) return { status: 'error', message: validation };
    try {
      const result = await p.mutate(async (deps, live) => {
        if (live && !live()) throw new Error('La sesión cambió. Vuelve a abrir la cotización.');
        return await saveClient(deps, null, {
          name: input.name.trim(),
          phone: input.phone.trim(),
          channel: input.channel,
          notes: '',
        }, undefined, live);
      });
      if (result === null) return { status: 'error', message: 'No se pudo guardar la clienta. Vuelve a intentarlo.' };
      if (result.status === 'duplicate') return { status: 'duplicate', client: result.client };
      if (result.status === 'conflict') return { status: 'error', message: 'La ficha de la clienta cambió. Vuelve a intentarlo.' };
      return { status: 'saved', id: result.id };
    } catch (cause) {
      const message = cause instanceof Error && cause.message
        ? cause.message
        : 'No se pudo guardar la clienta. Vuelve a intentarlo.';
      return { status: 'error', message };
    }
  }, []);

  const reverse = useCallback((): void => {
    if (busyRef.current) return;

    const p = propsRef.current;
    if (!p.current()) return;

    const order = savedRef.current;
    if (order === null) return;

    busyRef.current = true;
    setBusyState(true);
    setError('');

    void (async () => {
      try {
        const updated = await reverseBook117(p, order);
        if (!aliveRef.current) return;

        const currentSaved = savedRef.current;
        if (currentSaved === null || currentSaved.id !== order.id) return;

        savedRef.current = updated;
        setSavedState(updated);
        setError('');
      } catch {
        if (!aliveRef.current) return;
        const latest = propsRef.current;
        const denied = latest.canWrite ? !latest.canWrite('pedidos') : false;
        if (!latest.current() && !denied) return;
        setError(denied ? NO_PEDIDOS_PERMISSION117 : MESSAGES117.reverse);
      } finally {
        busyRef.current = false;
        if (aliveRef.current) {
          setBusyState(false);
        }
      }
    })();
  }, []);

  const photo =
    preview !== null && a !== null && preview.owner === a ? preview.url : null;

  return {
    a,
    r,
    b,
    calc,
    edit,
    save,
    duplicate,
    clearDuplicate,
    createClientForBooking,
    saved,
    reverse,
    photo,
    clients,
    orderDays,
    orderHours,
    error,
    busy,
  };
}
