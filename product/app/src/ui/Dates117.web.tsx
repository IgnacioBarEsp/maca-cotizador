import { useEffect, useRef, useState } from 'react';
import { validDay547 } from '../../../shared/src/domain/dates117';
import type { DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { calendarError547, alerts547, pretty547 } from '../order/dateRules117';
import type { Calendar547 } from '../order/dateStore117';
import { floristError } from '../shell/floristError';
import { Annual117 } from './Annual117.web';
import { expiredQuestionsText, newQuestionsText, questionText } from './deliveryRules';
import { purchaseStyle117 } from './purchaseStyle117';
import { dateStyle117 } from './dateStyle117';

export type DatesProps547 = {
  today: string;
  canEdit: boolean;
  load: () => Promise<Calendar547>;
  save: (base: Calendar547, next: Calendar547) => Promise<Calendar547>;
  back: () => void;
  newId: () => string;
  alertsOnly: boolean;
  openDates: () => void;
  questions?: DeliveryQuestion[];
  answer?: (id: number, answer: 'theirs' | 'mine') => Promise<void>;
};

type Toast547 = {
  label: string;
  previous: Calendar547;
  base: Calendar547;
};

type CommitOpts547 = {
  removed?: string;
};

function validPct547(value: string): boolean {
  if (!/^\d+(?:\.\d{1,6})?$/.test(value)) return false;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n < 100;
}

function DatesQuestionAlerts547({ questions, busy, answer, row = false }: {
  questions: readonly DeliveryQuestion[];
  busy: boolean;
  answer: (id: number, choice: 'theirs' | 'mine') => void;
  row?: boolean;
}) {
  if (questions.length === 0) return null;
  return (
    <div className={row ? 'stack datesQuestionRow547' : 'stack'}>
      {questions.map((question) => {
        const words = questionText(question.conflict);
        return (
          <div className="warn datesQuestion547" key={question.id} data-testid="dates-question">
            <span>{words.text}</span>
            <div className="datesQuestionActions547">
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() => answer(question.id, 'theirs')}
              >
                {words.theirs}
              </button>
              {words.mine !== '' ? (
                <button
                  type="button"
                  className="link"
                  disabled={busy}
                  onClick={() => answer(question.id, 'mine')}
                >
                  {words.mine}
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Dates117(props: DatesProps547) {
  const { today, canEdit, alertsOnly, openDates, back } = props;

  const loadRef = useRef(props.load);
  loadRef.current = props.load;
  const saveRef = useRef(props.save);
  saveRef.current = props.save;
  const newIdRef = useRef(props.newId);
  newIdRef.current = props.newId;
  const canEditRef = useRef(canEdit);
  canEditRef.current = canEdit;
  const answerRef = useRef(props.answer);
  answerRef.current = props.answer;

  const aliveRef = useRef(true);
  const busyRef = useRef(false);
  const loadingRef = useRef(false);
  const loadSeq = useRef(0);
  const writeSeq = useRef(0);

  const [calendar, setCalendar] = useState<Calendar547 | null>(null);
  const calRef = useRef<Calendar547 | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const [liveText, setLiveText] = useState('');
  const [toast, setToast] = useState<Toast547 | null>(null);
  const toastRef = useRef<Toast547 | null>(null);
  toastRef.current = toast;
  const seenQuestions = useRef<Map<number, DeliveryQuestion> | null>(null);
  const answeredQuestionIds = useRef<Set<number>>(new Set());
  const incomingQuestions = props.questions ?? [];
  const questionsKey = incomingQuestions.map((question) => `${question.id}:${question.conflict.kind}`).join('|');

  const [closedInput, setClosedInput] = useState('');
  const [peakName, setPeakName] = useState('');
  const [peakFrom, setPeakFrom] = useState('');
  const [peakTo, setPeakTo] = useState('');
  const [promoName, setPromoName] = useState('');
  const [promoFrom, setPromoFrom] = useState('');
  const [promoTo, setPromoTo] = useState('');
  const [promoPct, setPromoPct] = useState('');

  async function loadCalendar(): Promise<void> {
    if (busyRef.current) return;
    const seq = ++loadSeq.current;
    loadingRef.current = true;
    setLoading(true);
    setLoadError(null);
    setError(null);
    setToast(null);
    try {
      const result = await loadRef.current();
      if (!aliveRef.current || seq !== loadSeq.current) return;
      calRef.current = result;
      setCalendar(result);
      setToast(null);
    } catch {
      if (!aliveRef.current || seq !== loadSeq.current) return;
      setLoadError('No se pudieron cargar las fechas.');
    } finally {
      if (seq === loadSeq.current) {
        loadingRef.current = false;
        if (aliveRef.current) setLoading(false);
      }
    }
  }

  useEffect(() => {
    aliveRef.current = true;
    void loadCalendar();
    return () => {
      aliveRef.current = false;
      loadSeq.current += 1;
    };
  }, []);

  // The live region stays mounted and empty from the first render; the text is written after it exists. It reads only
  // what changed: the questions that just arrived and, by name, those that ended before she answered them.
  useEffect(() => {
    const previous = seenQuestions.current;
    const current = new Map(incomingQuestions.map((question) => [question.id, question] as const));
    const ended = previous
      ? [...previous.values()].filter((question) => !current.has(question.id) && !answeredQuestionIds.current.has(question.id))
      : [];
    const arrived = incomingQuestions.filter((question) => !previous?.has(question.id));
    for (const id of [...answeredQuestionIds.current]) {
      if (!current.has(id)) answeredQuestionIds.current.delete(id);
    }
    seenQuestions.current = current;
    const notice = ended.length > 0 ? expiredQuestionsText(ended.map((question) => question.conflict)) : null;
    if (notice) setExpiredNotice(notice);
    const parts: string[] = notice ? [notice] : [];
    if (arrived.length === 1) parts.push(questionText(arrived[0]!.conflict).text);
    else if (arrived.length > 1) parts.push(newQuestionsText(arrived.length));
    setLiveText(parts.join(' '));
  }, [questionsKey]);

  async function commit547(next: Calendar547, opts: CommitOpts547 = {}): Promise<boolean> {
    if (!canEditRef.current || busyRef.current || loadingRef.current) return false;
    const base = calRef.current;
    if (!base) return false;

    const invalid = calendarError547(next);
    if (invalid) {
      setError(invalid);
      return false;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);
    const seq = ++writeSeq.current;

    try {
      const saved = await saveRef.current(base, next);
      if (!aliveRef.current || seq !== writeSeq.current) return false;

      const savedInvalid = calendarError547(saved);
      if (savedInvalid) {
        setError(savedInvalid);
        return false;
      }

      calRef.current = saved;
      setCalendar(saved);

      if (opts.removed !== undefined) {
        setToast({ label: opts.removed, previous: base, base: saved });
      } else {
        setToast(null);
      }
      return true;
    } catch (caught) {
      if (aliveRef.current && seq === writeSeq.current) {
        setError(floristError(caught, 'No se pudo guardar. Intenta de nuevo.'));
      }
      return false;
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }

  async function addClosed(): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current) return;
    const day = closedInput.trim();
    if (!validDay547(day)) {
      setError('Elige una fecha válida.');
      return;
    }
    if (day < today) {
      setError('Elige hoy o una fecha futura.');
      return;
    }
    if (current.closed.length >= 60) {
      setError('Llegaste al límite de 60 días sin envío.');
      return;
    }
    if (current.closed.includes(day)) {
      setError('Esa fecha ya está en la lista.');
      return;
    }
    const next: Calendar547 = {
      ...current,
      closed: [...current.closed, day].sort(),
    };
    if (await commit547(next)) setClosedInput('');
  }

  async function removeClosed(day: string): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current || !current.closed.includes(day)) return;
    const next: Calendar547 = {
      ...current,
      closed: current.closed.filter((d) => d !== day),
    };
    await commit547(next, { removed: pretty547(day) });
  }

  async function addPeak(): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current) return;
    const name = peakName.trim();
    const from = peakFrom.trim();
    const to = peakTo.trim();
    if (!name || name.length > 60 || !validDay547(from) || !validDay547(to) || from > to) {
      setError('Revisa el nombre, las fechas y el descuento, si aplica.');
      return;
    }
    if (current.dates.peaks.length >= 60) {
      setError('Llegaste al límite de 60 fechas fuertes.');
      return;
    }
    const id = newIdRef.current();
    const next: Calendar547 = {
      ...current,
      dates: {
        ...current.dates,
        peaks: [...current.dates.peaks, { id, name, from, to }],
      },
    };
    if (await commit547(next)) {
      setPeakName('');
      setPeakFrom('');
      setPeakTo('');
    }
  }

  async function removePeak(id: string): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current) return;
    const target = current.dates.peaks.find((p) => p.id === id);
    if (!target) return;
    const next: Calendar547 = {
      ...current,
      dates: {
        ...current.dates,
        peaks: current.dates.peaks.filter((p) => p.id !== id),
      },
    };
    await commit547(next, { removed: target.name });
  }

  async function addPromo(): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current) return;
    const name = promoName.trim();
    const from = promoFrom.trim();
    const to = promoTo.trim();
    const pct = promoPct.trim();
    if (
      !name ||
      name.length > 60 ||
      !validDay547(from) ||
      !validDay547(to) ||
      from > to ||
      !validPct547(pct)
    ) {
      setError('Revisa el nombre, las fechas y el descuento, si aplica.');
      return;
    }
    if (current.dates.promos.length >= 60) {
      setError('Llegaste al límite de 60 promociones.');
      return;
    }
    const id = newIdRef.current();
    const next: Calendar547 = {
      ...current,
      dates: {
        ...current.dates,
        promos: [...current.dates.promos, { id, name, from, to, pct }],
      },
    };
    if (await commit547(next)) {
      setPromoName('');
      setPromoFrom('');
      setPromoTo('');
      setPromoPct('');
    }
  }

  async function removePromo(id: string): Promise<void> {
    if (busyRef.current || loadingRef.current || !canEditRef.current) return;
    const current = calRef.current;
    if (!current) return;
    const target = current.dates.promos.find((p) => p.id === id);
    if (!target) return;
    const next: Calendar547 = {
      ...current,
      dates: {
        ...current.dates,
        promos: current.dates.promos.filter((p) => p.id !== id),
      },
    };
    await commit547(next, { removed: target.name });
  }

  async function changeAnnual(next: Calendar547, removed?: string): Promise<boolean> {
    return await commit547(next, removed !== undefined ? { removed } : {});
  }

  async function undo547(): Promise<void> {
    const t = toastRef.current;
    if (!t) return;
    const current = calRef.current;
    if (!current || current !== t.base) {
      setToast(null);
      return;
    }
    await commit547(t.previous);
  }

  async function answerQuestion(id: number, choice: 'theirs' | 'mine'): Promise<void> {
    const answer = answerRef.current;
    if (!answer || !canEditRef.current || busyRef.current || loadingRef.current) return;
    answeredQuestionIds.current.add(id);
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setExpiredNotice(null);
    const seq = ++writeSeq.current;
    try {
      await answer(id, choice);
      if (!aliveRef.current || seq !== writeSeq.current) return;
      busyRef.current = false;
      await loadCalendar();
    } catch (caught) {
      if (aliveRef.current && seq === writeSeq.current) {
        setError(floristError(caught, 'No se pudo guardar. Intenta de nuevo.'));
        if (incomingQuestions.some((question) => question.id === id)) answeredQuestionIds.current.delete(id);
      }
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }

  const ro = !canEdit || busy || loading;
  const shownError = loadError ?? error;
  const alertRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!shownError || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
    alertRef.current?.focus();
    alertRef.current?.scrollIntoView({ block: 'center' });
  }, [shownError]);
  const alertList = calendar && alertsOnly ? alerts547(calendar.dates, today) : [];
  type DateQuestionConflict =
    | Extract<DeliveryQuestion['conflict'], { kind: 'dates' }>
    | Extract<DeliveryQuestion['conflict'], { kind: 'full' }>;
  const dateConflicts: { question: DeliveryQuestion; conflict: DateQuestionConflict }[] = [];
  for (const question of incomingQuestions) {
    const conflict = question.conflict;
    if (conflict.kind === 'dates') dateConflicts.push({ question, conflict });
    else if (conflict.kind === 'full' && (conflict.list === 'noDeliveryDates' || conflict.list === 'annual'
      || conflict.list === 'peaks' || conflict.list === 'promos' || conflict.list === 'dates')) {
      dateConflicts.push({ question, conflict });
    }
  }
  const allDateQuestions = dateConflicts.map(({ question }) => question);
  const annualQuestions = dateConflicts
    .filter(({ conflict }) => (conflict.kind === 'dates' && conflict.field === 'dates117'
      && (conflict.list === undefined || conflict.list === 'annual' || conflict.list === 'enabled'))
      || (conflict.kind === 'full' && (conflict.list === 'annual' || conflict.list === 'dates')))
    .map(({ question }) => question);
  const daysQuestions = dateConflicts
    .filter(({ conflict }) => (conflict.kind === 'dates' && conflict.field === 'noDeliveryDates')
      || (conflict.kind === 'full' && conflict.list === 'noDeliveryDates'))
    .map(({ question }) => question);
  const peaksQuestions = dateConflicts
    .filter(({ conflict }) => (conflict.kind === 'dates' && conflict.field === 'dates117' && conflict.list === 'peaks')
      || (conflict.kind === 'full' && conflict.list === 'peaks'))
    .map(({ question }) => question);
  const promosQuestions = dateConflicts
    .filter(({ conflict }) => (conflict.kind === 'dates' && conflict.field === 'dates117' && conflict.list === 'promos')
      || (conflict.kind === 'full' && conflict.list === 'promos'))
    .map(({ question }) => question);
  const isRowQuestion = (question: DeliveryQuestion, list: 'annual' | 'peaks' | 'promos', id: string) => {
    const conflict = question.conflict;
    return conflict.kind === 'dates' && conflict.field === 'dates117' && conflict.list === list && conflict.id === id;
  };
  const annualRowQuestions = (id: string) => annualQuestions.filter((question) => isRowQuestion(question, 'annual', id));
  const annualLooseQuestions = annualQuestions.filter((question) =>
    !(calendar !== null && calendar.dates.annual.some((item) => isRowQuestion(question, 'annual', item.id))));
  const peakRowQuestions = (id: string) => peaksQuestions.filter((question) => isRowQuestion(question, 'peaks', id));
  const peaksLooseQuestions = peaksQuestions.filter((question) =>
    !(calendar !== null && calendar.dates.peaks.some((item) => isRowQuestion(question, 'peaks', item.id))));
  const promoRowQuestions = (id: string) => promosQuestions.filter((question) => isRowQuestion(question, 'promos', id));
  const promosLooseQuestions = promosQuestions.filter((question) =>
    !(calendar !== null && calendar.dates.promos.some((item) => isRowQuestion(question, 'promos', item.id))));
  const isDayRowQuestion = (question: DeliveryQuestion, day: string) => {
    const conflict = question.conflict;
    return conflict.kind === 'dates' && conflict.field === 'noDeliveryDates' && conflict.id === day;
  };
  const dayRowQuestions = (day: string) => daysQuestions.filter((question) => isDayRowQuestion(question, day));
  const daysLooseQuestions = daysQuestions.filter((question) =>
    !(calendar !== null && calendar.closed.some((day) => isDayRowQuestion(question, day))));
  const answerOnDates = (id: number, choice: 'theirs' | 'mine') => {
    void answerQuestion(id, choice);
  };

  return (
    <div className="buy117 dates547" data-testid="dates-page" data-workshop-screen="Dates117">
      <style>{purchaseStyle117 + dateStyle117}</style>
      <div className="warn datesLive547" role="status" aria-live="polite" aria-atomic="true" data-testid="dates-live">
        {liveText}
      </div>
      <div className="wrap">
        <div className="head">
          <button type="button" className="link back" data-testid="dates-back" onClick={back}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}><path d="M20 12H4m7-7-7 7 7 7" /></svg>
            Volver
          </button>
          <h1>{alertsOnly ? 'Avisos' : 'Fechas y promociones'}</h1>
        </div>

        {shownError ? (
          <div className="warn" role="alert" tabIndex={-1} ref={alertRef}>
            <span>{shownError}</span>{' '}
            <button
              type="button"
              className="link"
              disabled={loading || busy}
              onClick={() => {
                void loadCalendar();
              }}
            >
              Recargar
            </button>
          </div>
        ) : null}

        {expiredNotice ? (
          <div className="warn datesExpired547" data-testid="dates-expired">
            <span>{expiredNotice}</span>
          </div>
        ) : null}

        {calendar && loading ? <small role="status">Cargando…</small> : null}

        {!calendar ? (
          loading && !loadError ? <p role="status">Cargando…</p> : null
        ) : alertsOnly ? (
          <div className="stack">
            <DatesQuestionAlerts547 questions={allDateQuestions} busy={busy} answer={answerOnDates} />
            {alertList.length === 0 ? (
              <p>No hay avisos pendientes.</p>
            ) : (
              alertList.map((a, i) => (
                <button
                  type="button"
                  className="link"
                  key={`${a.id}-${i}`}
                  onClick={openDates}
                >
                  <span>{a.title}</span>
                  <small>{a.detail}</small>
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            <Annual117
              base={calendar}
              today={today}
              disabled={ro}
              newId={() => newIdRef.current()}
              change={changeAnnual}
              questionCount={annualQuestions.length}
              topQuestions={<DatesQuestionAlerts547 questions={annualLooseQuestions} busy={busy} answer={answerOnDates} />}
              rowQuestion={(id) => (
                <DatesQuestionAlerts547 questions={annualRowQuestions(id)} busy={busy} answer={answerOnDates} row />
              )}
            />

            <section className="panel stack">
              <DatesQuestionAlerts547 questions={daysLooseQuestions} busy={busy} answer={answerOnDates} />
              <h2>Días sin envío</h2>
              <small>
                Al agendar a domicilio verás un aviso. La recolección sigue disponible.
              </small>
              {calendar.closed.map((d) => (
                <div key={d}>
                  <div className="spread">
                    <span>{pretty547(d)}</span>
                    <button
                      type="button"
                      className="icon"
                      data-testid="dates-remove-closed"
                      disabled={ro}
                      aria-label={`Quitar día ${pretty547(d)}`}
                      onClick={() => {
                        void removeClosed(d);
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <DatesQuestionAlerts547 questions={dayRowQuestions(d)} busy={busy} answer={answerOnDates} row />
                </div>
              ))}
              <div className="stack">
                <label>
                  <span>Día</span>
                  <input
                    type="date"
                    data-testid="dates-closed"
                    value={closedInput}
                    disabled={ro}
                    onChange={(e) => setClosedInput(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn tint"
                  data-testid="dates-add-closed"
                  disabled={ro || calendar.closed.length >= 60}
                  onClick={() => {
                    void addClosed();
                  }}
                >
                  Añadir día
                </button>
              </div>
            </section>

            <section className="panel stack">
              <DatesQuestionAlerts547 questions={peaksLooseQuestions} busy={busy} answer={answerOnDates} />
              <h2>Fechas fuertes</h2>
              <small>Recibirás un aviso siete días antes y durante estas fechas.</small>
              {calendar.dates.peaks.map((p) => (
                <div key={p.id}>
                  <div className="spread">
                    <div>
                      <span>{p.name}</span>
                      <small>
                        {pretty547(p.from)} – {pretty547(p.to)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="icon"
                      data-testid="dates-remove-peaks"
                      disabled={ro}
                      aria-label={`Quitar ${p.name}`}
                      onClick={() => {
                        void removePeak(p.id);
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <DatesQuestionAlerts547 questions={peakRowQuestions(p.id)} busy={busy} answer={answerOnDates} row />
                </div>
              ))}
              <div className="stack">
                <label>
                  <span>Nombre</span>
                  <input
                    type="text"
                    maxLength={60}
                    data-testid="dates-peaks-name"
                    value={peakName}
                    disabled={ro}
                    onChange={(e) => setPeakName(e.target.value)}
                  />
                </label>
                <div className="two">
                  <label>
                    <span>Desde</span>
                    <input
                      type="date"
                      data-testid="dates-peaks-from"
                      value={peakFrom}
                      disabled={ro}
                      onChange={(e) => setPeakFrom(e.target.value)}
                    />
                  </label>
                  <label>
                    <span>Hasta</span>
                    <input
                      type="date"
                      data-testid="dates-peaks-to"
                      value={peakTo}
                      disabled={ro}
                      onChange={(e) => setPeakTo(e.target.value)}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="btn tint"
                  data-testid="dates-add-peaks"
                  disabled={ro || calendar.dates.peaks.length >= 60}
                  onClick={() => {
                    void addPeak();
                  }}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}><path d="M12 4v16M4 12h16" /></svg>
                  Añadir fecha fuerte
                </button>
              </div>
            </section>

            <section className="panel stack">
              <DatesQuestionAlerts547 questions={promosLooseQuestions} busy={busy} answer={answerOnDates} />
              <h2>Promociones</h2>
              <small>
                Aplica el descuento desde la cotización cuando lo decidas. No cambia la
                búsqueda por presupuesto.
              </small>
              {calendar.dates.promos.map((p) => (
                <div key={p.id}>
                  <div className="spread">
                    <div>
                      <span>
                        {p.name} · {p.pct} %
                      </span>
                      <small>
                        {pretty547(p.from)} – {pretty547(p.to)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="icon"
                      data-testid="dates-remove-promos"
                      disabled={ro}
                      aria-label={`Quitar ${p.name}`}
                      onClick={() => {
                        void removePromo(p.id);
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <DatesQuestionAlerts547 questions={promoRowQuestions(p.id)} busy={busy} answer={answerOnDates} row />
                </div>
              ))}
              <div className="stack">
                <label>
                  <span>Nombre</span>
                  <input
                    type="text"
                    maxLength={60}
                    data-testid="dates-promos-name"
                    value={promoName}
                    disabled={ro}
                    onChange={(e) => setPromoName(e.target.value)}
                  />
                </label>
                <div className="two">
                  <label>
                    <span>Desde</span>
                    <input
                      type="date"
                      data-testid="dates-promos-from"
                      value={promoFrom}
                      disabled={ro}
                      onChange={(e) => setPromoFrom(e.target.value)}
                    />
                  </label>
                  <label>
                    <span>Hasta</span>
                    <input
                      type="date"
                      data-testid="dates-promos-to"
                      value={promoTo}
                      disabled={ro}
                      onChange={(e) => setPromoTo(e.target.value)}
                    />
                  </label>
                </div>
                <label>
                  <span>Descuento (%)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.000001"
                    max="99.999999"
                    step="0.000001"
                    data-testid="dates-promos-pct"
                    value={promoPct}
                    disabled={ro}
                    onChange={(e) => setPromoPct(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn tint"
                  data-testid="dates-add-promos"
                  disabled={ro || calendar.dates.promos.length >= 60}
                  onClick={() => {
                    void addPromo();
                  }}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}><path d="M12 4v16M4 12h16" /></svg>
                  Añadir promoción
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      {toast ? (
        <div className="toast547" role="status" aria-live="polite" aria-atomic="true">
          <span>Se quitó {toast.label} de la lista</span>
          <button
            type="button"
            className="link"
            data-testid="dates-undo"
            disabled={!canEdit || busy || loading}
            onClick={() => {
              void undo547();
            }}
          >
            Deshacer
          </button>
        </div>
      ) : null}
    </div>
  );
}
