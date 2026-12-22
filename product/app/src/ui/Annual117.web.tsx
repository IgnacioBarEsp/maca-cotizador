import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { FixedAnnualId547 } from '../../../shared/src/domain/dates117';
import { annualList547, lead547, parseAnnual547, pretty547 } from '../order/dateRules117';
import type { Calendar547 } from '../order/dateStore117';

type AnnualDraft547 = {
  id: string;
  name: string;
  lead: string;
  date: string;
};

const annualBase547: ReadonlyArray<{ id: string; name: string; m: number; d: number }> = [
  { id: 'valentin', name: 'San Valentín', m: 2, d: 14 },
  { id: 'marzo', name: 'Flores amarillas · marzo', m: 3, d: 21 },
  { id: 'madres', name: 'Día de las Madres', m: 5, d: 10 },
  { id: 'graduacion', name: 'Graduaciones', m: 6, d: 15 },
  { id: 'septiembre', name: 'Flores amarillas · septiembre', m: 9, d: 21 },
  { id: 'muertos', name: 'Día de Muertos', m: 11, d: 2 },
  { id: 'hombre', name: 'Día Internacional del Hombre', m: 11, d: 19 },
  { id: 'navidad', name: 'Navidad', m: 12, d: 25 },
];

const emptyDraft547: AnnualDraft547 = {
  id: '',
  name: '',
  lead: '7',
  date: '',
};

export function Annual117(props: {
  base: Calendar547;
  today: string;
  disabled: boolean;
  newId: () => string;
  change: (next: Calendar547, removed?: string) => Promise<boolean>;
  topQuestions?: ReactNode;
  rowQuestion?: (id: string) => ReactNode;
  /** Questions of the other phone waiting inside this section: the summary says so and the section opens by itself. */
  questionCount?: number;
}) {
  const { base, today, disabled, change, topQuestions, rowQuestion, questionCount = 0 } = props;
  const dates = base.dates;

  const [draft, setDraft] = useState<AnnualDraft547>(emptyDraft547);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const leadRef = useRef<HTMLInputElement>(null);

  const removed = new Set<string>(base.removedAnnual ?? []);
  const list = annualList547(dates, today).filter((item) => item.custom || !removed.has(item.id));
  const active = list.filter((item) => item.on);
  const nextActive = active[0];

  const summaryLabel = !dates.enabled
    ? 'Avisos apagados'
    : !nextActive
      ? 'Ningún aviso activo'
      : `${active.length}${active.length === 1 ? ' aviso' : ' avisos'} · Próximo, ${nextActive.name} · ${pretty547(nextActive.next)}`;

  const pendingLabel = questionCount === 1 ? '1 pregunta del otro teléfono' : `${questionCount} preguntas del otro teléfono`;

  // A closed section would hide them: it opens each time new questions arrive, and she may close it again.
  const shownQuestions = useRef(0);
  useEffect(() => {
    if (questionCount > shownQuestions.current && detailsRef.current) detailsRef.current.open = true;
    shownQuestions.current = questionCount;
  }, [questionCount]);

  const customCount = dates.annual.filter((item) => item.custom).length;
  const existing = draft.id !== '' ? dates.annual.find((item) => item.id === draft.id) : undefined;

  useEffect(() => {
    if (!modalOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    nameRef.current?.focus();

    const opener = openerRef.current;
    return () => {
      if (dialog.isConnected && dialog.open) dialog.close();
      if (opener && opener.isConnected) {
        opener.focus();
      } else {
        detailsRef.current?.querySelector<HTMLElement>('summary')?.focus();
      }
    };
  }, [modalOpen]);

  const commit = async (next: Calendar547, removed?: string): Promise<boolean> => {
    if (disabled || busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      return await change(next, removed);
    } catch {
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const rememberOpener = (opener?: HTMLElement) => {
    const activeElement = typeof document !== 'undefined' ? document.activeElement : null;
    openerRef.current = opener ?? (activeElement instanceof HTMLElement ? activeElement : null);
  };

  const openEdit = (id: string, opener?: HTMLElement) => {
    if (disabled || busyRef.current) return;
    const item = base.dates.annual.find((entry) => entry.id === id);
    if (!item) return;
    rememberOpener(opener);
    setDraft({
      id: item.id,
      name: item.name,
      lead: String(item.lead),
      date: `${item.d}/${item.m}`,
    });
    setError('');
    setModalOpen(true);
  };

  const openNew = (opener?: HTMLElement) => {
    if (disabled || busyRef.current) return;
    if (base.dates.annual.filter((entry) => entry.custom).length >= 30) return;
    rememberOpener(opener);
    setDraft(emptyDraft547);
    setError('');
    setModalOpen(true);
  };

  const requestClose = () => {
    if (busyRef.current) return;
    setModalOpen(false);
    setError('');
  };

  const updateEnabled = async (enabled: boolean) => {
    if (disabled || busyRef.current || base.dates.enabled === enabled) return;
    const next: Calendar547 = {
      ...base,
      dates: { ...base.dates, enabled },
    };
    await commit(next);
  };

  const updateAnnualOn = async (id: string, on: boolean) => {
    if (disabled || busyRef.current) return;
    const target = base.dates.annual.find((item) => item.id === id);
    if (!target || target.on === on) return;
    const annualNext = base.dates.annual.map((item) =>
      item.id === id ? { ...item, on } : item,
    );
    const next: Calendar547 = {
      ...base,
      dates: { ...base.dates, annual: annualNext },
    };
    await commit(next);
  };

  const resetDraft = () => {
    if (disabled || busyRef.current) return;
    const original = annualBase547.find((item) => item.id === draft.id);
    if (!original) return;
    setDraft((prev) => ({
      ...prev,
      name: original.name,
      date: `${original.d}/${original.m}`,
    }));
    setError('');
  };

  const saveDraft = async () => {
    if (disabled || busyRef.current) return;

    const name = draft.name.trim();
    if (!name || name.length > 60) {
      setError(!name ? 'Escribe el nombre.' : 'El nombre debe tener 60 caracteres o menos.');
      nameRef.current?.focus();
      return;
    }

    const parsed = parseAnnual547(draft.date.trim());
    if (
      !parsed ||
      parsed.m < 1 ||
      parsed.m > 12 ||
      parsed.d < 1 ||
      parsed.d > new Date(2024, parsed.m, 0).getDate()
    ) {
      setError('Revisa el día y el mes. Prueba con 15/5.');
      dateRef.current?.focus();
      return;
    }

    const leadText = draft.lead.trim();
    if (!/^\d{1,3}$/.test(leadText)) {
      setError('Elige entre 0 y 365 días completos.');
      leadRef.current?.focus();
      return;
    }

    const lead = Number(leadText);
    if (!Number.isInteger(lead) || lead < 0 || lead > 365) {
      setError('Elige entre 0 y 365 días completos.');
      leadRef.current?.focus();
      return;
    }

    const currentAnnual = base.dates.annual;
    let found = false;

    const mapped = currentAnnual.map((item) => {
      if (item.id !== draft.id) return item;
      found = true;
      return {
        ...item,
        name,
        m: parsed.m,
        d: parsed.d,
        lead,
      };
    });

    if (!found && currentAnnual.filter((item) => item.custom).length >= 30) return;

    const annualNext = found
      ? mapped
      : [
          ...mapped,
          {
            id: props.newId(),
            name,
            m: parsed.m,
            d: parsed.d,
            lead,
            on: true,
            custom: true,
          },
        ];

    const next: Calendar547 = {
      ...base,
      dates: { ...base.dates, annual: annualNext },
    };

    setError('');
    const ok = await commit(next);
    if (ok) {
      setModalOpen(false);
      setError('');
    } else {
      setError('No se pudo guardar. Intenta de nuevo.');
    }
  };

  const removeDraft = async () => {
    if (disabled || busyRef.current) return;
    const current = base.dates.annual.find((item) => item.id === draft.id);
    if (!current) return;

    setError('');
    let next: Calendar547;
    if (current.custom) {
      next = {
        ...base,
        dates: { ...base.dates, annual: base.dates.annual.filter((item) => item.id !== current.id) },
      };
    } else {
      // Fixed annual dates stay intact in canonical dates117; the lateral calendarMeta118 hides them reversibly.
      const nextRemoved = [...new Set([...(base.removedAnnual ?? []), current.id as FixedAnnualId547])];
      next = { ...base, removedAnnual: nextRemoved };
    }
    const ok = await commit(next, current.name);
    if (ok) {
      setModalOpen(false);
      setError('');
    } else {
      setError('No se pudo quitar. Intenta de nuevo.');
    }
  };

  return (
    <>
      <details className="annual" data-testid="dates-annual" ref={detailsRef}>
        <summary>
          Fechas especiales
          <small>{summaryLabel}</small>
          {questionCount > 0 ? (
            <small className="annualPending547" data-testid="dates-annual-pending">{pendingLabel}</small>
          ) : null}
        </summary>

        <div className="annualBody">
          {topQuestions}
          <div className="spread">
            <span>Avisarme en el taller</span>
            <label className="toggle">
              <input
                type="checkbox"
                role="switch"
                data-testid="dates-enabled"
                aria-label="Avisarme en el taller"
                checked={dates.enabled}
                disabled={disabled || busy}
                onChange={(event) => {
                  void updateEnabled(event.target.checked);
                }}
              />
            </label>
          </div>

          <small>Toca una fecha para elegir con cuántos días de anticipación te avisamos cada año.</small>

          {list.map((item) => (
            <div key={item.id}>
              <div className="annualRow">
                <button
                  type="button"
                  className="editDate"
                  disabled={disabled || busy}
                  onClick={(event) => openEdit(item.id, event.currentTarget)}
                >
                  <span>
                    {item.name}
                    <small>
                      {pretty547(item.next)}
                      {item.on ? ` · ${lead547(item.lead)}` : ' · Sin aviso'}
                    </small>
                  </span>
                </button>

                {dates.enabled ? (
                  <label className="toggle">
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label={`Aviso de ${item.name}`}
                      checked={item.on}
                      disabled={disabled || busy}
                      onChange={(event) => {
                        void updateAnnualOn(item.id, event.target.checked);
                      }}
                    />
                  </label>
                ) : null}
              </div>
              {rowQuestion?.(item.id)}
            </div>
          ))}

          {customCount < 30 ? (
            <button
              type="button"
              className="link"
              data-testid="dates-add-annual"
              disabled={disabled || busy}
              onClick={(event) => openNew(event.currentTarget)}
            >
              Añadir fecha especial
            </button>
          ) : (
            <small>Ya tienes 30 fechas propias.</small>
          )}
        </div>
      </details>

      {modalOpen ? (
        <dialog
          ref={dialogRef}
          aria-labelledby="annual117Title"
          onCancel={(event) => {
            event.preventDefault();
            requestClose();
          }}
        >
<div className="spread heading">
  <h2 id="annual117Title">{existing ? 'Editar fecha' : 'Nueva fecha'}</h2>
  <button type="button" className="icon" aria-label="Cerrar" data-testid="dates-annual-close" onClick={requestClose} disabled={busy}>×</button>
</div>

          <form
            className="stack"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void saveDraft();
            }}
          >
            <label>
              Nombre
              <input
                ref={nameRef}
                type="text"
                data-testid="dates-annual-name"
                aria-label="Nombre"
                maxLength={60}
                value={draft.name}
                disabled={disabled || busy}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((prev) => ({ ...prev, name: value }));
                }}
              />
            </label>

            <div className="quickDates118" role="group" aria-label="Fechas de siempre">
              {[
                ['14/2', 'San Valentín'],
                ['10/5', 'Día de las Madres'],
                ['15/6', 'Graduaciones'],
                ['25/12', 'Navidad'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className="chip118"
                  disabled={disabled || busy}
                  onClick={() => setDraft((prev) => ({ ...prev, date: value! }))}
                >
                  {label}
                </button>
              ))}
            </div>
            <label>
              Día y mes
              <input
                ref={dateRef}
                type="text"
                data-testid="dates-annual-day"
                aria-label="Día y mes"
                placeholder="15 de mayo o 15/5"
                value={draft.date}
                disabled={disabled || busy}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((prev) => ({ ...prev, date: value }));
                }}
              />
            </label>
            {draft.name.trim() || draft.date.trim() ? (
              <p className="livePreview118 annualPreview118" role="status">
                Hoja de calendario: <strong>{draft.name.trim() || 'Fecha especial'}</strong>
                {parseAnnual547(draft.date.trim())
                  ? ` · ${parseAnnual547(draft.date.trim())!.d}/${parseAnnual547(draft.date.trim())!.m}`
                  : ''}
                {draft.lead.trim() ? ` · ${draft.lead.trim()} días antes` : ''}
              </p>
            ) : null}

            <label>
              Días de anticipación
              <input
                ref={leadRef}
                type="text"
                inputMode="numeric"
                data-testid="dates-annual-lead"
                aria-label="Días de anticipación"
                maxLength={3}
                aria-describedby="leadHint"
                value={draft.lead}
                disabled={disabled || busy}
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((prev) => ({ ...prev, lead: value }));
                }}
              />
            </label>

            <small id="leadHint">De 0 a 365 días. Usa 0 para el mismo día.</small>
            <div id="annualError" role="alert">{error}</div>

            <div className="spread">
              <button
                type="submit"
                className="btn"
                data-testid="dates-annual-save"
                disabled={disabled || busy}
              >
                Guardar fecha
              </button>

              {existing ? (
                <button
                  type="button"
                  className="link red"
                  data-testid="dates-annual-remove"
                  disabled={disabled || busy}
                  onClick={() => {
                    void removeDraft();
                  }}
                >
                  Quitar fecha
                </button>
              ) : null}
              {existing && !existing.custom ? (
                <button
                  type="button"
                  className="link"
                  disabled={disabled || busy}
                  onClick={resetDraft}
                >
                  Recuperar nombre y fecha originales
                </button>
              ) : null}
            </div>
          </form>
        </dialog>
      ) : null}
    </>
  );
}
