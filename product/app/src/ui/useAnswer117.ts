import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Answer117 } from '../../../shared/src/domain/answer117';
import type { Fields } from '../../../shared/src/protocol/types';
import { answerView117 } from '../quote/answerView117';
import type { ReviewProps117 } from './reviewProps117';

type AnswerView = NonNullable<ReturnType<typeof answerView117>>;
type RunKind = 'accept' | 'decline' | 'correct' | 'undo' | 'change';

interface UndoRecord {
  answer: Answer117 | null;
  base: Fields;
  job: string;
  version: string;
  proposal: string;
}

interface Plan {
  answer: Answer117 | null;
  message: string;
  prior: Answer117 | null;
  saveUndo: boolean;
  nextIndex: number;
}

const SAVED = 'Respuesta guardada';
const FAILED = 'No se pudo guardar la respuesta. Vuelve a abrir la cotización.';

function indexOf(view: AnswerView, id: string): number {
  const found = view.parts.findIndex((part) => part.id === id);
  return found < 0 ? 0 : found;
}

function initialIndex(view: AnswerView | null): number {
  if (view === null) return 0;
  return indexOf(view, view.answer !== null ? view.answer.option : view.active);
}

function answerIndex(view: AnswerView, answer: Answer117 | null): number {
  return indexOf(view, answer !== null ? answer.option : view.active);
}

function releasePreview(uri: string | null): void {
  if (uri === null || !uri.startsWith('blob:')) return;
  if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
  URL.revokeObjectURL(uri);
}

export function useAnswer117(props: ReviewProps117) {
  const [base, setBase] = useState<Fields>(props.base);
  const view = useMemo(() => answerView117({ ...props, base }), [props, base]);
  const [index, setIndex] = useState<number>(() => initialIndex(view));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [undo, setUndo] = useState<UndoRecord | null>(null);
  const [booking, setBooking] = useState(props.fromEditor117 !== undefined);
  const aliveRef = useRef(true);
  const busyRef = useRef(false);
  const baseRef = useRef(base);
  const indexRef = useRef(index);
  const undoRef = useRef<UndoRecord | null>(null);
  const propsRef = useRef(props);
  const viewRef = useRef<AnswerView | null>(view);

  baseRef.current = base;
  indexRef.current = index;
  propsRef.current = props;
  viewRef.current = view;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const selected = view !== null ? view.parts[index] : undefined;
  const photoKey = selected !== undefined ? selected.photoKey : null;
  const viewJob = view?.job;
  const viewVersion = view?.version;

  useEffect(() => {
    let live = true;
    let uri: string | null = null;
    setPhoto(null);

    if (photoKey !== null) {
      const photos = propsRef.current.photos;
      void photos
        .preview(photoKey)
        .then((next) => {
          if (!live || !aliveRef.current) {
            releasePreview(next);
            return;
          }
          uri = next;
          setPhoto(next);
        })
        .catch(() => {
          if (live && aliveRef.current) setPhoto(null);
        });
    }

    return () => {
      live = false;
      releasePreview(uri);
      uri = null;
    };
  }, [photoKey, selected?.id, viewJob, viewVersion, props.proposal]);

  const choose = useCallback((i: number): void => {
    if (!aliveRef.current) return;
    if (!propsRef.current.current()) return;
    const currentView = viewRef.current;
    if (currentView === null) return;
    if (!Number.isInteger(i) || i < 0 || i >= currentView.parts.length) return;
    if (indexRef.current === i) return;
    indexRef.current = i;
    setIndex(i);
    setPhoto(null);
  }, []);

  const run = useCallback((kind: RunKind): void => {
    if (!aliveRef.current || busyRef.current) return;

    const currentProps = propsRef.current;
    if (!currentProps.current()) return;

    const currentView = viewRef.current;
    if (currentView === null) return;

    const currentBase = baseRef.current;
    const currentIndex = indexRef.current;
    const answer = currentView.answer;
    const now = (): string => currentProps.port.deps.now();

    let plan: Plan;

    switch (kind) {
      case 'accept': {
        const part = currentView.parts[currentIndex];
        if (answer !== null || part === undefined) return;
        plan = {
          answer: { kind: 'accepted', option: part.id, version: currentView.version, at: now() },
          message: `Aceptó la opción ${currentIndex + 1} · Falta apartar`,
          prior: answer,
          saveUndo: false,
          nextIndex: currentIndex,
        };
        break;
      }
      case 'decline': {
        const part = currentView.parts[currentIndex];
        if (answer !== null || part === undefined) return;
        plan = {
          answer: { kind: 'declined', option: part.id, version: currentView.version, at: now() },
          message: SAVED,
          prior: answer,
          saveUndo: true,
          nextIndex: currentIndex,
        };
        break;
      }
      case 'change': {
        const part = currentView.parts[currentIndex];
        if (
          answer === null ||
          answer.kind !== 'accepted' ||
          part === undefined ||
          part.id === answer.option
        ) {
          return;
        }
        plan = {
          answer: { kind: 'accepted', option: part.id, version: currentView.version, at: now() },
          message: 'Cambiaste el ramo aceptado',
          prior: answer,
          saveUndo: true,
          nextIndex: currentIndex,
        };
        break;
      }
      case 'correct': {
        if (answer === null) return;
        plan = {
          answer: null,
          message: SAVED,
          prior: answer,
          saveUndo: false,
          nextIndex: answerIndex(currentView, null),
        };
        break;
      }
      case 'undo': {
        const record = undoRef.current;
        if (
          record === null ||
          record.base !== currentBase ||
          record.job !== currentView.job ||
          record.version !== currentView.version ||
          record.proposal !== currentProps.proposal
        ) {
          return;
        }
        plan = {
          answer: record.answer,
          message: SAVED,
          prior: record.answer,
          saveUndo: false,
          nextIndex: answerIndex(currentView, record.answer),
        };
        break;
      }
      default:
        return;
    }

    busyRef.current = true;
    setBusy(true);

    const applies = (): boolean => {
      if (!aliveRef.current) return false;
      const latestProps = propsRef.current;
      if (!latestProps.current()) return false;
      if (baseRef.current !== currentBase) return false;
      const latestView = viewRef.current;
      if (latestView === null) return false;
      return (
        latestView.job === currentView.job &&
        latestView.version === currentView.version &&
        latestProps.proposal === currentProps.proposal
      );
    };

    void (async () => {
      try {
        const next = await currentProps.write(currentBase, { kind: 'answer', answer: plan.answer });
        if (!applies()) return;
        if (next === null) {
          setNotice(FAILED);
          return;
        }

        const nextUndo: UndoRecord | null = plan.saveUndo
          ? {
              answer: plan.prior,
              base: next,
              job: currentView.job,
              version: currentView.version,
              proposal: currentProps.proposal,
            }
          : null;

        if (indexRef.current !== plan.nextIndex) setPhoto(null);
        baseRef.current = next;
        indexRef.current = plan.nextIndex;
        undoRef.current = nextUndo;

        setBase(next);
        setIndex(plan.nextIndex);
        setUndo(nextUndo);
        setNotice(plan.message);
        const saved = answerView117({ ...currentProps, base: next });
        if (aliveRef.current && kind === 'accept' && saved?.answer?.kind === 'accepted') setBooking(true);
      } catch {
        if (applies()) setNotice(FAILED);
      } finally {
        busyRef.current = false;
        if (aliveRef.current) setBusy(false);
      }
    })();
  }, []);

  const canUndo =
    undo !== null &&
    view !== null &&
    undo.base === base &&
    undo.job === view.job &&
    undo.version === view.version &&
    undo.proposal === props.proposal;

  return {
    view,
    index,
    choose,
    run,
    busy,
    notice,
    canUndo,
    base,
    booking,
    setBooking,
    photo,
  };
}
