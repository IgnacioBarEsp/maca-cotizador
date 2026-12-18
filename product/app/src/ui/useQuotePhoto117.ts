import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Input117, Workspace117 } from '../quote/workspace117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';

type Binding117 = NonNullable<Workspace117['binding']>;
type Pair117 = NonNullable<Binding117['pair']>;
type Scope117 = Pair117['scope'];

type Props117 = {
  photos?: PrivatePhotos117;
  state: Workspace117;
  live: () => Workspace117 | null;
  locked: boolean;
  busy?: boolean;
  run: (input: Input117) => boolean;
};

type PreviewIdentity117 = {
  photos: PrivatePhotos117 | undefined;
  active: boolean;
  locked: boolean;
  session: Scope117['session'] | null;
  option: Scope117['option'] | null;
  photoKey: string | null;
};

type Preview117 = {
  identity: PreviewIdentity117;
  uri: string | null;
};

type Current117 = {
  photos: PrivatePhotos117 | undefined;
  state: Workspace117;
  locked: boolean;
  busy: boolean;
  live: () => Workspace117 | null;
  run: (input: Input117) => boolean;
  active: boolean;
  pair: Pair117 | undefined;
  scope: Scope117 | undefined;
};

function keepKeys117(pair: Pair117 | undefined, staged: Set<string>): string[] {
  const keep = new Set<string>();
  if (pair) {
    for (const part of pair.parts) {
      if (part.photoKey !== null) keep.add(part.photoKey);
    }
  }
  for (const key of staged) keep.add(key);
  return Array.from(keep);
}

export function useQuotePhoto117({
  photos,
  state,
  live,
  locked,
  busy,
  run,
}: Props117): { uri: string | null; message: string | null; retry?: () => void; handle: (kind: 'photo' | 'noPhoto') => void } {
  const busyNow = busy === true;
  const active = state.page === 'editor' && state.dialog === null;
  const pair = state.page === 'editor' ? state.binding?.pair ?? undefined : undefined;
  const scope = pair?.scope ?? undefined;
  const selectedPart = pair && scope ? pair.parts.find((part) => part.id === scope.option) : undefined;
  const photoKey = selectedPart?.photoKey ?? null;
  const session = scope?.session ?? null;
  const option = scope?.option ?? null;

  const mountedRef = useRef(true);
  const pickerRef = useRef(false);
  const stagedRef = useRef<Set<string>>(new Set());
  const tokenRef = useRef(0);
  const lastRef = useRef<{
    state: Workspace117;
    photos: PrivatePhotos117 | undefined;
    locked: boolean;
    busy: boolean;
  } | null>(null);

  const last = lastRef.current;
  if (
    last === null ||
    last.state !== state ||
    last.photos !== photos ||
    last.locked !== locked ||
    last.busy !== busyNow
  ) {
    tokenRef.current += 1;
    lastRef.current = { state, photos, locked, busy: busyNow };
  }

  const currentRef = useRef<Current117 | null>(null);
  currentRef.current = { photos, state, locked, busy: busyNow, live, run, active, pair, scope };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      tokenRef.current += 1;
      pickerRef.current = false;
    };
  }, []);

  const [retryCount, setRetryCount] = useState(0);
  const previewIdentity = useMemo(
    () => ({ photos, active, locked, session, option, photoKey, retryCount }),
    [photos, active, locked, session, option, photoKey, retryCount],
  );
  const [preview, setPreview] = useState<Preview117 | null>(null);

  useEffect(() => {
    let cancelled = false;
    const p = previewIdentity.photos;
    if (
      !p ||
      previewIdentity.locked ||
      !previewIdentity.active ||
      previewIdentity.photoKey === null ||
      previewIdentity.session === null ||
      previewIdentity.option === null
    ) {
      setPreview(null);
      return () => {
        cancelled = true;
      };
    }
    const key = previewIdentity.photoKey;
    void p.preview(key).then(
      (value) => {
        if (!cancelled) setPreview({ identity: previewIdentity, uri: value });
      },
      () => {
        if (!cancelled) setPreview({ identity: previewIdentity, uri: null });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [previewIdentity]);

  const retry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);
  const canRetry =
    photos !== undefined &&
    active &&
    !locked &&
    photoKey !== null &&
    preview !== null &&
    preview.identity === previewIdentity &&
    preview.uri === null;
  const uri = active && !locked && preview && preview.identity === previewIdentity ? preview.uri : null;

  const referencedKeys = useMemo(() => {
    const keys: string[] = [];
    if (pair) {
      for (const part of pair.parts) {
        if (part.photoKey !== null) keys.push(part.photoKey);
      }
    }
    return keys;
  }, [pair]);
  const referencedSignature = JSON.stringify(referencedKeys);
  const editorSession = state.page === 'editor' && scope ? scope.session : null;

  useEffect(() => {
    if (!photos || editorSession === null) return undefined;
    return () => {
      stagedRef.current.clear();
      photos.retain([]);
    };
  }, [photos, editorSession]);

  useEffect(() => {
    if (stagedRef.current.size === 0) return;
    const referenced = new Set(referencedKeys);
    for (const key of Array.from(stagedRef.current)) {
      if (referenced.has(key)) stagedRef.current.delete(key);
    }
  }, [referencedSignature]);

  useEffect(() => {
    if (!photos || !active || locked || busyNow || state.undo !== null) return;
    const keep = new Set<string>(referencedKeys);
    for (const key of stagedRef.current) keep.add(key);
    photos.retain(Array.from(keep));
  }, [photos, active, locked, busyNow, state.undo, referencedSignature, editorSession]);

  const [message, setMessageValue] = useState<string | null>(null);
  const setMessage = useCallback((value: string | null) => {
    setMessageValue(value);
  }, []);

  useEffect(() => {
    if (pickerRef.current) tokenRef.current += 1;
    setMessage(null);
  }, [state, locked, setMessage]);

  const handle = useCallback((kind: 'photo' | 'noPhoto') => {
    const cur = currentRef.current;
    if (!cur) return;
    const p = cur.photos;
    if (!p || !cur.active || !cur.pair || !cur.scope) return;
    if (cur.locked || cur.busy) return;
    if (cur.state.undo !== null) {
      setMessage('Espera a que termine Deshacer.');
      return;
    }
    if (cur.live() !== cur.state) return;

    if (kind === 'noPhoto') {
      setMessage(null);
      const input: Input117 = {
        kind: 'setPhoto',
        key: null,
        option: cur.scope.option,
        revision: cur.scope.revision,
      };
      cur.run(input);
      if (pickerRef.current) tokenRef.current += 1;
      return;
    }

    if (pickerRef.current) return;

    const capturedState = cur.state;
    const capturedPair = cur.pair;
    const capturedScope = cur.scope;
    const token = tokenRef.current;
    pickerRef.current = true;
    setMessage(null);

    let picked: ReturnType<PrivatePhotos117['pick']>;
    try {
      picked = p.pick();
    } catch {
      pickerRef.current = false;
      const now = currentRef.current;
      if (
        mountedRef.current &&
        tokenRef.current === token &&
        now &&
        now.photos === p &&
        now.live() === capturedState
      ) {
          setMessage('No se pudo adjuntar la foto.');
      }
      return;
    }

    void (async () => {
      let stagedKey: string | null = null;
      try {
        const result = await picked;
        const now = currentRef.current;
        if (
          !mountedRef.current ||
          tokenRef.current !== token ||
          !now ||
          now.state !== capturedState ||
          now.photos !== p ||
          now.locked ||
          now.busy ||
          !now.active ||
          now.pair !== capturedPair ||
          now.scope !== capturedScope ||
          now.live() !== capturedState
        ) {
          return;
        }
        if ('cancelled' in result) return;
        if ('problem' in result) {
          setMessage(result.problem);
          return;
        }

        const key = p.stage(result.image);
        stagedKey = key;
        if (!capturedPair.parts.some((part) => part.photoKey === key)) {
          stagedRef.current.add(key);
        }

        const input: Input117 = {
          kind: 'setPhoto',
          key,
          option: capturedScope.option,
          revision: capturedScope.revision,
        };
        const accepted = now.run(input);
        if (!accepted) {
          stagedRef.current.delete(key);
          p.retain(keepKeys117(capturedPair, stagedRef.current));
        }
        stagedKey = null;
      } catch {
        if (stagedKey !== null) {
          stagedRef.current.delete(stagedKey);
          p.retain(keepKeys117(capturedPair, stagedRef.current));
        }
        const now = currentRef.current;
        if (
          mountedRef.current &&
          tokenRef.current === token &&
          now &&
          now.photos === p &&
          now.live() === capturedState
        ) {
          setMessage('No se pudo adjuntar la foto.');
        }
      } finally {
        pickerRef.current = false;
      }
    })();
  }, []);

  return canRetry ? { uri, message, handle, retry } : { uri, message, handle };
}
