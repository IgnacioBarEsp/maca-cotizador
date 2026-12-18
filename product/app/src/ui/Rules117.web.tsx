// Reglas y precios (#549, web v1.17): la pantalla del HTML aprobado, conectada a `rules117.ts`. Los valores se leen
// una vez, se validan por campo y se guardan con la revisión leída; «Descartar cambios» vuelve a esa revisión.
// Turnos y zonas son filas con su id, como en DeliveryScreen/ZonesScreen: no se comparan por texto ni por comas.
import { Fragment, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import type { Fields } from '../../../shared/src/protocol/types';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { formatMoney } from '../catalog/format';
import {
  applySampleFactors117,
  buildRulesPatch117,
  examplePriceCents117,
  formFromRules117,
  newRulesRowId117,
  parseRulesRowConflictField117,
  percentLabel117,
  priceExample117,
  rebaseRulesDraft117,
  removeZoneRow117,
  resolveRulesFieldConflict117,
  restoreZoneRow117,
  retentionChange117,
  retentionConfirmText117,
  rulesFieldConflictSignature117,
  rulesFieldConflictValue117,
  SAMPLE_FACTORS117,
  validateRules117,
  type Rules117ConflictField,
  type Rules117Errors,
  type Rules117FactorRow,
  type Rules117FieldConflict117,
  type Rules117Form,
  type Rules117RemovedZone117,
  type Rules117Values,
  type Rules117ZoneRow,
} from '../order/rules117';
import { rulesStyle117 } from './rulesStyle117';

export interface Rules117Ramo {
  name?: string | null;
  nombre?: string | null;
  costCents?: number | null;
  costoCentavos?: number | null;
  cost?: number | null;
  costo?: number | null;
}

export interface Rules117Question117 {
  id: number;
  text: string;
  theirs: string;
  mine: string;
  /** Fila de turno o zona a la que se refiere la pregunta, para conservar lo demás en pantalla. */
  row?: { list: 'turns' | 'zones'; id: string; kind: 'changed' | 'removed' };
}

export type Rules117SaveOutcome = { status?: 'saved' | 'noop' | 'conflict' } | void;

export interface Rules117Props {
  valores: Rules117Values;
  onSave: (patch: Fields, baseRevision: number, form?: Rules117Form) => Rules117SaveOutcome | Promise<Rules117SaveOutcome>;
  onDiscard?: () => void;
  onConflictResolved?: () => void;
  onBack?: () => void;
  conflicto?: string | null;
  /** Ramo del taller para «Cómo sale el precio»: costo en centavos y su nombre. */
  ramo?: Rules117Ramo | null;
  ejemplo?: Rules117Ramo | null;
  saving?: boolean;
  /** Sin permiso de catálogo (o sin cuenta): solo lectura, con su causa escrita. */
  readOnly?: boolean;
  readOnlyReason?: string;
  /** Preguntas de entrega pendientes por el mismo turno o zona cambiados en otro teléfono. */
  preguntas?: Rules117Question117[];
  onAnswer?: (id: number, answer: 'theirs' | 'mine') => void | Promise<void>;
}

function ramoCost(ramo: Rules117Ramo | null): number | null {
  if (!ramo) return null;
  for (const value of [ramo.costCents, ramo.costoCentavos, ramo.cost, ramo.costo]) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  }
  return null;
}

function ramoName(ramo: Rules117Ramo | null): string {
  const name = ramo?.name ?? ramo?.nombre ?? '';
  return name.trim();
}

function cloneForm117(form: Rules117Form): Rules117Form {
  return {
    ...form,
    turns: form.turns.map((row) => ({ ...row })),
    zones: form.zones.map((row) => ({ ...row })),
    factors: form.factors.map((row) => ({ ...row })),
  };
}

function sameForm117(a: Rules117Form, b: Rules117Form): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function ownValueText117(field: Rules117ConflictField, mine: string): string {
  const rowField = parseRulesRowConflictField117(field);
  if (rowField) return mine.trim() !== '' ? mine : rowField.list === 'zones' ? 'quitada' : 'quitado';
  switch (field) {
    case 'advance': return `${mine} %`;
    case 'days': return `${mine} días`;
    case 'cut': return mine;
    case 'settle': return mine === 'true' ? 'sí' : 'no';
    case 'retain': return `${mine} días`;
    case 'factors': {
      try {
        const parsed = JSON.parse(mine) as { factors?: { multiplier?: string }[] };
        const values = parsed.factors?.map((row) => row.multiplier ?? '').filter(Boolean) ?? [];
        return values.length > 0 ? values.join(', ') : mine;
      } catch {
        return mine;
      }
    }
  }
  return mine;
}

function conflictMessage117(field: Rules117ConflictField, theirs: string): string {
  if (parseRulesRowConflictField117(field)) return 'Otra persona cambió esta fila. Elige cuál queda.';
  switch (field) {
    case 'advance': return `El anticipo cambió en otro teléfono a ${theirs} %.`;
    case 'days': return `Los días de anticipación cambiaron en otro teléfono a ${theirs}.`;
    case 'cut': return `La hora límite cambió en otro teléfono a ${theirs}.`;
    case 'settle': return `«Liquidar antes de entregar» cambió en otro teléfono a ${theirs === 'true' ? 'sí' : 'no'}.`;
    case 'retain': return `El plazo de retiro cambió en otro teléfono a ${theirs} días.`;
    case 'factors': return 'Los precios de referencia cambiaron en otro teléfono.';
  }
  return 'Otra persona cambió esta fila. Elige cuál queda.';
}

function conflictNoticeId117(field: Rules117ConflictField): string {
  return `rules-conflict-notice-${field.replace(/[^a-zA-Z0-9_-]+/g, '-')}`;
}

function conflictFieldName117(field: Rules117ConflictField): string {
  const rowField = parseRulesRowConflictField117(field);
  if (rowField) return rowField.list === 'zones' ? 'zona' : 'turno';
  switch (field) {
    case 'advance': return 'anticipo';
    case 'days': return 'días de anticipación';
    case 'cut': return 'hora límite';
    case 'settle': return 'liquidar antes de entregar';
    case 'retain': return 'plazo de retiro';
    case 'factors': return 'precios de referencia';
  }
  return 'campo';
}

function conflictButtonLabel117(field: Rules117ConflictField, action: 'Conservar la otra' | 'Usar la mía', value: string): string {
  const shown = ownValueText117(field, value).trim();
  const name = conflictFieldName117(field);
  return shown === '' ? `${action}: ${name}` : `${action}: ${name} ${shown}`;
}

/** Pregunta junto al campo que chocó: los dos valores y las dos respuestas. */
export function RulesFieldConflict117({ field, conflict, locked, onAnswer, focusRef }: {
  field: Rules117ConflictField;
  conflict: Rules117FieldConflict117;
  locked: boolean;
  onAnswer: (field: Rules117ConflictField, answer: 'theirs' | 'mine') => void;
  focusRef?: Ref<HTMLDivElement>;
}) {
  const noticeId = conflictNoticeId117(field);
  const rowField = parseRulesRowConflictField117(field);
  return (
    <div
      className="fieldConflict"
      role="group"
      tabIndex={-1}
      ref={focusRef}
      aria-describedby={noticeId}
      data-testid={`rules-conflict-${field}`}
    >
      <div id={noticeId} className="fieldConflictNotice">
        <p>{conflictMessage117(field, conflict.theirs)}</p>
        {rowField ? (
          <small className="ownValue" data-testid={`rules-theirs-value-${field}`}>La otra: {ownValueText117(field, conflict.theirs)}</small>
        ) : null}
        <small className="ownValue" data-testid={`rules-own-${field}`}>El tuyo: {ownValueText117(field, conflict.mine)}</small>
      </div>
      <div className="confirmActions">
        <button
          type="button"
          className="btn light"
          aria-label={conflictButtonLabel117(field, 'Conservar la otra', conflict.theirs)}
          data-testid={`rules-theirs-${field}`}
          disabled={locked}
          onClick={() => onAnswer(field, 'theirs')}
        >
          Conservar la otra
        </button>
        <button
          type="button"
          className="btn light"
          aria-label={conflictButtonLabel117(field, 'Usar la mía', conflict.mine)}
          data-testid={`rules-mine-${field}`}
          disabled={locked}
          onClick={() => onAnswer(field, 'mine')}
        >
          Usar la mía
        </button>
      </div>
    </div>
  );
}

/** Aviso de zona quitada con «Deshacer», como el de Envíos. */
export function RulesZoneUndo117({ label, locked, onUndo }: { label: string; locked: boolean; onUndo: () => void }) {
  return (
    <div className="undoNotice" aria-live="polite" data-testid="rules-zone-undo-notice">
      <span>Se quitó la zona «{label}».</span>
      <button type="button" className="btn light" data-testid="rules-zone-undo" disabled={locked} onClick={onUndo}>
        Deshacer
      </button>
    </div>
  );
}

function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 12H4m7-7-7 7 7 7" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 8V5L5 7a2 2 0 0 1 0-4l12-1v3M3 5v14q0 2 2 2h16V8H5M21 12h-5a2.4 2.4 0 0 0 0 5h5" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="priceItemChevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

/** Diálogo modal nativo: showModal, foco inicial, Esc y devolución del foco al control que lo abrió. */
function RulesDialog117({ open, titleId, busy, onClose, children }: {
  open: boolean;
  titleId: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        restoreRef.current = typeof HTMLElement !== 'undefined' && active instanceof HTMLElement
          ? active
          : (active as HTMLElement | null);
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        const find = dialog.querySelector?.bind(dialog);
        const target = (find?.('[data-autofocus="true"]') as HTMLElement | null | undefined)
          ?? (find?.('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])') as HTMLElement | null | undefined);
        target?.focus?.();
      }
    } else if (dialog.open || dialog.hasAttribute?.('open')) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      const target = restoreRef.current;
      restoreRef.current = null;
      target?.focus?.();
    }
  }, [open]);

  useEffect(() => () => {
    const dialog = ref.current;
    if (dialog?.open && typeof dialog.close === 'function') dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="confirmDialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}

export function Rules117(props: Rules117Props) {
  const [form, setForm] = useState<Rules117Form>(() => formFromRules117(props.valores));
  const [baseline, setBaseline] = useState<Rules117Form>(() => cloneForm117(formFromRules117(props.valores)));
  const [errors, setErrors] = useState<Rules117Errors>({});
  const [submitError, setSubmitError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPatch, setPendingPatch] = useState<Fields | null>(null);
  const [pendingForm, setPendingForm] = useState<Rules117Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [fieldConflicts, setFieldConflicts] = useState<Rules117FieldConflict117[]>([]);
  const [removedZone, setRemovedZone] = useState<Rules117RemovedZone117 | null>(null);
  const mounted = useRef(true);
  const firstConflictRef = useRef<HTMLDivElement>(null);
  const hadConflictsRef = useRef(false);
  const formRef = useRef(form);
  const baselineRef = useRef(baseline);
  formRef.current = form;
  baselineRef.current = baseline;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const baseRevision = props.valores.baseRevision;
  const valuesKey = `${baseRevision}:${JSON.stringify(props.valores.base.fields)}`;
  const seenValuesKey = useRef(valuesKey);
  useEffect(() => {
    if (seenValuesKey.current === valuesKey) return;
    seenValuesKey.current = valuesKey;
    const fresh = formFromRules117(props.valores);
    const rebased = rebaseRulesDraft117(baselineRef.current, formRef.current, fresh);
    setForm(rebased.form);
    setBaseline(cloneForm117(fresh));
    setFieldConflicts((previous) => {
      const next = new Map<Rules117ConflictField, Rules117FieldConflict117>();
      for (const conflict of previous) {
        const mine = rulesFieldConflictSignature117(rebased.form, conflict.field);
        const theirs = rulesFieldConflictSignature117(fresh, conflict.field);
        if (mine !== theirs) {
          next.set(conflict.field, {
            field: conflict.field,
            mine: rulesFieldConflictValue117(rebased.form, conflict.field),
            theirs: rulesFieldConflictValue117(fresh, conflict.field),
          });
        }
      }
      for (const conflict of rebased.conflicts) next.set(conflict.field, conflict);
      return [...next.values()];
    });
    setErrors({});
    setSubmitError('');
    setConfirmOpen(false);
    setPendingPatch(null);
    setPendingForm(null);
    setDiscardOpen(false);
    setLeaveOpen(false);
    // Conserva el borrador local y lo rebasa sobre la revisión releída; no reinicia lo escrito en pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuesKey]);

  const busy = saving || props.saving === true;
  const readOnly = props.readOnly === true;
  const locked = busy || readOnly;
  const ramo = props.ramo ?? props.ejemplo ?? null;
  const cost = ramoCost(ramo);
  const ramoLabel = ramoName(ramo);
  const baseFactor = form.factors[0]?.multiplier ?? '';
  const examplePrice = cost === null ? null : examplePriceCents117(cost, baseFactor);
  const dirty = !sameForm117(baseline, form);
  const hasFieldConflicts = fieldConflicts.length > 0;
  const conflictFieldsKey = fieldConflicts.map((entry) => entry.field).join('|');
  const firstConflictField = fieldConflicts[0]?.field ?? null;
  const retention = retentionChange117(props.valores, pendingForm ?? form);

  useEffect(() => {
    if (fieldConflicts.length > 0 && !hadConflictsRef.current) {
      firstConflictRef.current?.focus?.();
    }
    hadConflictsRef.current = fieldConflicts.length > 0;
    // El foco va al primer conflicto cuando aparecen, nunca a un botón deshabilitado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conflictFieldsKey, fieldConflicts.length]);

  function clearProblems() {
    setErrors({});
    setSubmitError('');
    setSavedNotice('');
  }

  function updateForm(patch: Partial<Rules117Form>) {
    if (readOnly) return;
    setForm((previous) => ({ ...previous, ...patch }));
    clearProblems();
  }

  function updateTurn(id: string, label: string) {
    if (readOnly) return;
    setForm((previous) => ({
      ...previous,
      turns: previous.turns.map((row) => (row.id === id ? { ...row, label } : row)),
    }));
    clearProblems();
  }

  function updateZone(id: string, label: string) {
    if (readOnly) return;
    setForm((previous) => ({
      ...previous,
      zones: previous.zones.map((row) => (row.id === id ? { ...row, label } : row)),
    }));
    clearProblems();
  }

  function addTurn() {
    if (readOnly) return;
    setForm((previous) => ({ ...previous, turns: [...previous.turns, { id: newRulesRowId117(), label: '' }] }));
    clearProblems();
  }

  function removeTurn(id: string) {
    if (readOnly) return;
    setForm((previous) => ({ ...previous, turns: previous.turns.filter((row) => row.id !== id) }));
    clearProblems();
  }

  function addZone() {
    if (readOnly) return;
    setForm((previous) => ({ ...previous, zones: [...previous.zones, { id: newRulesRowId117(), label: '' }] }));
    clearProblems();
  }

  function removeZone(id: string) {
    if (readOnly) return;
    const result = removeZoneRow117(form.zones, id);
    if (!result.removed) return;
    setForm((previous) => ({ ...previous, zones: result.zones }));
    setRemovedZone(result.removed);
    clearProblems();
  }

  function undoRemoveZone() {
    if (readOnly || removedZone === null) return;
    setForm((previous) => ({ ...previous, zones: restoreZoneRow117(previous.zones, removedZone) }));
    setRemovedZone(null);
    clearProblems();
  }

  function updateFactor(index: number, patch: Partial<Rules117FactorRow>) {
    if (readOnly) return;
    setForm((previous) => ({
      ...previous,
      factors: previous.factors.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
    }));
    clearProblems();
  }

  function trySample() {
    if (readOnly) return;
    setForm((previous) => applySampleFactors117(previous));
    clearProblems();
  }

  function discard() {
    const fresh = formFromRules117(props.valores);
    setForm(fresh);
    setBaseline(cloneForm117(fresh));
    setFieldConflicts([]);
    setRemovedZone(null);
    setErrors({});
    setSubmitError('');
    setSavedNotice('');
    setConfirmOpen(false);
    setPendingPatch(null);
    setPendingForm(null);
    setDiscardOpen(false);
    setLeaveOpen(false);
    props.onDiscard?.();
  }

  function answerField(field: Rules117ConflictField, answer: 'theirs' | 'mine') {
    if (locked) return;
    if (answer === 'theirs') {
      setForm((previous) => resolveRulesFieldConflict117(previous, field, answer, baselineRef.current));
    }
    setFieldConflicts((previous) => previous.filter((conflict) => conflict.field !== field));
    clearProblems();
    props.onConflictResolved?.();
  }

  async function answerQuestion(question: Rules117Question117, answer: 'theirs' | 'mine') {
    if (answer === 'theirs' && question.row) {
      const fresh = baselineRef.current;
      const row = question.row;
      setForm((previous) => {
        if (row.list === 'zones') {
          const target = fresh.zones.find((entry) => entry.id === row.id);
          if (row.kind === 'removed' || !target) {
            return { ...previous, zones: previous.zones.filter((entry) => entry.id !== row.id) };
          }
          return {
            ...previous,
            zones: previous.zones.map((entry) => entry.id === row.id
              ? { ...entry, label: target.label, ...(target.suggestedCents !== undefined ? { suggestedCents: target.suggestedCents } : {}) }
              : entry),
          };
        }
        const target = fresh.turns.find((entry) => entry.id === row.id);
        if (row.kind === 'removed' || !target) {
          return { ...previous, turns: previous.turns.filter((entry) => entry.id !== row.id) };
        }
        return {
          ...previous,
          turns: previous.turns.map((entry) => entry.id === row.id ? { ...entry, label: target.label } : entry),
        };
      });
    }
    await props.onAnswer?.(question.id, answer);
  }

  function fieldConflict(field: Rules117ConflictField): ReactNode {
    const conflict = fieldConflicts.find((entry) => entry.field === field);
    if (!conflict) return null;
    return (
      <RulesFieldConflict117
        field={field}
        conflict={conflict}
        locked={locked}
        onAnswer={answerField}
        focusRef={field === firstConflictField ? firstConflictRef : undefined}
      />
    );
  }

  function missingRowConflicts(list: 'turns' | 'zones'): ReactNode {
    const rows = list === 'turns' ? form.turns : form.zones;
    return fieldConflicts
      .filter((entry) => {
        const parsed = parseRulesRowConflictField117(entry.field);
        return parsed?.list === list && !rows.some((row) => row.id === parsed.id);
      })
      .map((entry) => (
        <RulesFieldConflict117
          key={entry.field}
          field={entry.field}
          conflict={entry}
          locked={locked}
          onAnswer={answerField}
          focusRef={entry.field === firstConflictField ? firstConflictRef : undefined}
        />
      ));
  }

  function requestDiscard() {
    if (locked) return;
    setDiscardOpen(true);
  }

  function confirmDiscard() {
    if (busy) return;
    discard();
  }

  function cancelDiscard() {
    if (busy) return;
    setDiscardOpen(false);
  }

  function requestBack() {
    if (busy) return;
    if (!dirty) {
      if (props.onBack) props.onBack();
      else discard();
      return;
    }
    setLeaveOpen(true);
  }

  function confirmLeave() {
    if (busy) return;
    setLeaveOpen(false);
    discard();
    props.onBack?.();
  }

  function cancelLeave() {
    if (busy) return;
    setLeaveOpen(false);
  }

  async function submit(patch: Fields, submittedForm: Rules117Form) {
    setSaving(true);
    setSubmitError('');
    setSavedNotice('');
    try {
      const result = await props.onSave(patch, props.valores.baseRevision, cloneForm117(submittedForm));
      if (mounted.current) {
        setBaseline(cloneForm117(submittedForm));
        setFieldConflicts([]);
        setSavedNotice(result && result.status === 'noop' ? 'No había cambios que guardar.' : 'Reglas guardadas');
        setErrors({});
      }
    } catch (error) {
      if (mounted.current) {
        const message = error instanceof Error && error.message.trim() !== ''
          ? error.message
          : 'No se pudieron guardar las reglas. Inténtalo de nuevo.';
        setSubmitError(message);
      }
    } finally {
      if (mounted.current) setSaving(false);
    }
  }

  function save() {
    if (locked || hasFieldConflicts) return;
    const validation = validateRules117(props.valores, form);
    if (!validation.valid) {
      setErrors(validation.errors);
      const firstProblem = Object.values(validation.errors).find((message) => Boolean(message));
      setSubmitError(validation.errors.general ?? firstProblem ?? 'Revisa los campos marcados.');
      return;
    }
    let patch: Fields;
    try {
      patch = buildRulesPatch117(props.valores, form);
    } catch (error) {
      setErrors({});
      setSubmitError(error instanceof Error ? error.message : 'Revisa las reglas.');
      return;
    }
    if (retentionChange117(props.valores, form).needsConfirmation) {
      setErrors({});
      setSubmitError('');
      setPendingPatch(patch);
      setPendingForm(cloneForm117(form));
      setConfirmOpen(true);
      return;
    }
    void submit(patch, form);
  }

  function confirmRetain() {
    const patch = pendingPatch;
    const submitted = pendingForm ?? cloneForm117(form);
    setConfirmOpen(false);
    setPendingPatch(null);
    setPendingForm(null);
    if (patch) void submit(patch, submitted);
  }

  function cancelRetain() {
    if (busy) return;
    setConfirmOpen(false);
    setPendingPatch(null);
    setPendingForm(null);
  }

  const conflictText = typeof props.conflicto === 'string' ? props.conflicto.trim() : '';
  const errorText = fieldConflicts.length > 0 ? '' : (conflictText || submitError);
  const questions = props.preguntas ?? [];
  const saveBlockedReason = hasFieldConflicts ? 'Elige primero en las filas marcadas.' : '';

  function fieldDescribedBy117(errorId: string | undefined, field: Rules117ConflictField): string | undefined {
    const ids = [
      errorId ?? '',
      fieldConflicts.some((entry) => entry.field === field) ? conflictNoticeId117(field) : '',
    ].filter(Boolean);
    return ids.length > 0 ? ids.join(' ') : undefined;
  }

  return (
    <div className="buy117 rules549" data-testid="rules-page" data-workshop-screen="Rules117">
      <style>{rulesStyle117}</style>
      <div className="wrap">
        <header className="rulesHead">
          <button
            type="button"
            className="back"
            disabled={busy}
            onClick={requestBack}
          >
            <BackIcon />
            <span>Volver</span>
          </button>
          <h1>Reglas y precios</h1>
        </header>

        {readOnly ? (
          <p className="readOnlyNote">
            {props.readOnlyReason ?? 'Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios.'}
          </p>
        ) : null}

        {hasFieldConflicts ? (
          <div className="error" role="alert" data-testid="rules-conflict-alert">
            Hay {fieldConflicts.length} {fieldConflicts.length === 1 ? 'cambio' : 'cambios'} por elegir antes de guardar.
          </div>
        ) : null}

        {questions.length > 0 ? (
          <div className="error" role={hasFieldConflicts ? undefined : 'alert'} data-testid="rules-questions">
            {questions.map((question) => (
              <div key={question.id} className="stack">
                <p>{question.text}</p>
                <div className="confirmActions">
                  <button
                    type="button"
                    className="btn light"
                    data-testid={`rules-answer-theirs-${question.id}`}
                    disabled={locked}
                    onClick={() => { void answerQuestion(question, 'theirs'); }}
                  >
                    {question.theirs || 'Conservar la otra'}
                  </button>
                  {question.mine ? (
                    <button
                      type="button"
                      className="btn light"
                      data-testid={`rules-answer-mine-${question.id}`}
                      disabled={locked}
                      onClick={() => { void answerQuestion(question, 'mine'); }}
                    >
                      {question.mine}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          className="priceItem"
          data-testid="rules-example"
          aria-expanded={exampleOpen}
          onClick={() => setExampleOpen((open) => !open)}
        >
          <span className="priceItemIcon"><WalletIcon /></span>
          <span className="priceItemCopy">
            <span className="priceItemTitle">Cómo sale el precio</span>
            <small>Un ejemplo con tus ramos</small>
          </span>
          <ChevronIcon />
        </button>

        <div className="examplePanel" hidden={!exampleOpen} data-testid="rules-example-panel">
          <h3>{ramoLabel ? `Un ejemplo con «${ramoLabel}»` : 'Un ejemplo con tus ramos'}</h3>
          {cost !== null && examplePrice !== null ? (
            <>
              <dl className="exampleFacts">
                <div><dt>Costo</dt><dd>{formatMoney(cost)}</dd></div>
                <div><dt>Tu costo ×</dt><dd>{baseFactor}</dd></div>
                <div><dt>Precio</dt><dd>{formatMoney(examplePrice)}</dd></div>
              </dl>
              <small>
                Con un costo de {formatMoney(cost)} y tu costo ×{baseFactor}, cobras {formatMoney(examplePrice)} antes de extras.
              </small>
            </>
          ) : (
            <small>Elige un ramo del taller para ver cuánto cobras con tus precios.</small>
          )}
        </div>

        <section className="panel stack" aria-labelledby="rulesBuyTitle">
          <h2 id="rulesBuyTitle">Cómo comprar</h2>
          <label className="field">
            <span>Anticipo mínimo (%)</span>
            <input
              type="number"
              inputMode="numeric"
              data-testid="rules-advance"
              value={form.advance}
              disabled={readOnly}
              aria-invalid={errors.advance ? true : undefined}
              aria-describedby={errors.advance ? 'rules-advance-error' : undefined}
              onChange={(event) => updateForm({ advance: event.target.value })}
            />
            {errors.advance ? <span className="fieldError" id="rules-advance-error">{errors.advance}</span> : null}
          </label>
          {fieldConflict('advance')}
          <label className="field">
            <span>Días de anticipación</span>
            <input
              type="number"
              inputMode="numeric"
              data-testid="rules-days"
              value={form.days}
              disabled={readOnly}
              aria-invalid={errors.days ? true : undefined}
              aria-describedby={errors.days ? 'rules-days-error' : undefined}
              onChange={(event) => updateForm({ days: event.target.value })}
            />
            {errors.days ? <span className="fieldError" id="rules-days-error">{errors.days}</span> : null}
          </label>
          {fieldConflict('days')}

          <div className="stack" data-testid="rules-turns">
            <h3>Turnos</h3>
            <small>Si un turno tiene pedidos, al quitarlo se apaga y conserva sus horas y sus días para esos pedidos.</small>
            {form.turns.length === 0 ? <small>Todavía no hay turnos. Agrega al menos uno.</small> : null}
            {form.turns.map((row, index) => (
              <Fragment key={row.id}>
                <div
                  className="labelRow"
                  aria-describedby={fieldDescribedBy117(undefined, `turns:${row.id}`)}
                  data-testid={`rules-turn-row-${index}`}
                >
                  <label className="field">
                    <span>Turno {index + 1}</span>
                    <input
                      type="text"
                      maxLength={SHORT_TEXT_MAX}
                      data-testid={`rules-turn${index}`}
                      value={row.label}
                      disabled={readOnly}
                      aria-invalid={errors.turns ? true : undefined}
                      aria-describedby={fieldDescribedBy117(errors.turns ? 'rules-turns-error' : undefined, `turns:${row.id}`)}
                      onChange={(event) => updateTurn(row.id, event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn light"
                    data-testid={`rules-turn-remove${index}`}
                    disabled={locked}
                    onClick={() => removeTurn(row.id)}
                  >
                    Quitar turno
                  </button>
                </div>
                {fieldConflict(`turns:${row.id}`)}
              </Fragment>
            ))}
            {missingRowConflicts('turns')}
            {errors.turns ? <span className="fieldError" id="rules-turns-error">{errors.turns}</span> : null}
            <div>
              <button type="button" className="btn tint" data-testid="rules-turn-add" disabled={locked} onClick={addTurn}>
                Agregar turno
              </button>
            </div>
          </div>

          <div className="stack" data-testid="rules-zones">
            <h3>Zonas</h3>
            <small>Una zona quitada no cambia el costo ni la dirección de los pedidos que ya la usan.</small>
            {form.zones.length === 0 ? <small>Sin zonas todavía.</small> : null}
            {form.zones.map((row, index) => (
              <Fragment key={row.id}>
                <div
                  className="labelRow"
                  aria-describedby={fieldDescribedBy117(undefined, `zones:${row.id}`)}
                  data-testid={`rules-zone-row-${index}`}
                >
                  <label className="field">
                    <span>Zona {index + 1}</span>
                    <input
                      type="text"
                      maxLength={SHORT_TEXT_MAX}
                      data-testid={`rules-zone${index}`}
                      value={row.label}
                      disabled={readOnly}
                      aria-invalid={errors.zones ? true : undefined}
                      aria-describedby={fieldDescribedBy117(errors.zones ? 'rules-zones-error' : undefined, `zones:${row.id}`)}
                      onChange={(event) => updateZone(row.id, event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn light"
                    data-testid={`rules-zone-remove${index}`}
                    disabled={locked}
                    onClick={() => removeZone(row.id)}
                  >
                    Quitar zona
                  </button>
                </div>
                {fieldConflict(`zones:${row.id}`)}
              </Fragment>
            ))}
            {missingRowConflicts('zones')}
            {errors.zones ? <span className="fieldError" id="rules-zones-error">{errors.zones}</span> : null}
            {removedZone ? (
              <RulesZoneUndo117 label={removedZone.row.label} locked={locked} onUndo={undoRemoveZone} />
            ) : null}
            <div>
              <button type="button" className="btn tint" data-testid="rules-zone-add" disabled={locked} onClick={addZone}>
                Agregar zona
              </button>
            </div>
          </div>

          <label className="field">
            <span>Hora límite para cambiar turno la víspera (0 a 23)</span>
            <input
              type="number"
              inputMode="numeric"
              data-testid="rules-cut"
              value={form.cut}
              disabled={readOnly}
              aria-invalid={errors.cut ? true : undefined}
              aria-describedby={errors.cut ? 'rules-cut-error' : undefined}
              onChange={(event) => updateForm({ cut: event.target.value })}
            />
            {errors.cut ? <span className="fieldError" id="rules-cut-error">{errors.cut}</span> : null}
          </label>
          {fieldConflict('cut')}
          <label className="check">
            <input
              type="checkbox"
              data-testid="rules-settle"
              checked={form.settle}
              disabled={readOnly}
              onChange={(event) => updateForm({ settle: event.target.checked })}
            />
            <span>Liquidar antes de entregar</span>
          </label>
          {fieldConflict('settle')}
        </section>

        <section className="rulesSection stack" aria-labelledby="priceRefs">
          <h2 id="priceRefs">Precios de referencia</h2>
          <label className="switchRow">
            <span>Nombres automáticos</span>
            <input
              type="checkbox"
              role="switch"
              data-testid="rules-auto-names"
              checked={form.autoNames}
              disabled={readOnly}
              aria-checked={form.autoNames}
              onChange={(event) => updateForm({ autoNames: event.target.checked })}
            />
          </label>
          <small>El porcentaje indica el cambio sobre el costo. Los extras se suman después.</small>

          <div>
            {form.factors.map((row, index) => {
              const percent = percentLabel117(row.multiplier);
              const multiplierError = errors[`f${index}` as keyof Rules117Errors];
              const nameError = errors[`name${index}` as keyof Rules117Errors];
              const describedBy = [`refExample${index}`, multiplierError ? `refError${index}` : ''].filter(Boolean).join(' ');
              return (
                <div className="priceRow" key={index}>
                  <h3 id={`refName${index}`}>{percent || row.name}</h3>
                  <div className="customName" hidden={form.autoNames}>
                    <label className="field">
                      <span>Nombre {index + 1}</span>
                      <input
                        type="text"
                        maxLength={SHORT_TEXT_MAX}
                        data-testid={`rules-name${index}`}
                        aria-label={`Nombre ${index + 1}`}
                        value={row.name}
                        disabled={readOnly}
                        aria-invalid={nameError ? true : undefined}
                        aria-describedby={nameError ? `refNameError${index}` : undefined}
                        onChange={(event) => updateFactor(index, { name: event.target.value })}
                      />
                    </label>
                  </div>
                  <label className="field">
                    <span>Multiplica el costo por</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      data-testid={`rules-f${index}`}
                      aria-label={`Multiplica el costo por, referencia ${index + 1}`}
                      aria-describedby={describedBy}
                      value={row.multiplier}
                      disabled={readOnly}
                      aria-invalid={multiplierError ? true : undefined}
                      onChange={(event) => updateFactor(index, { multiplier: event.target.value })}
                    />
                  </label>
                  <small id={`refExample${index}`}>{priceExample117(row.multiplier)}</small>
                  {multiplierError ? <span className="fieldError" id={`refError${index}`}>{multiplierError}</span> : null}
                  {nameError ? <span className="fieldError" id={`refNameError${index}`}>{nameError}</span> : null}
                </div>
              );
            })}
          </div>
          {fieldConflict('factors')}

          <div>
            <button type="button" className="btn tint" data-testid="rules-try" disabled={locked} onClick={trySample}>
              Probar con 2.6, 1.8 y 1.75
            </button>
          </div>
        </section>

        <section className="rulesSection stack" aria-label="Datos de entrega">
          <label className="field">
            <span>Días antes de borrar los datos de entrega</span>
            <input
              type="number"
              inputMode="numeric"
              data-testid="rules-retain"
              value={form.retain}
              disabled={readOnly}
              aria-invalid={errors.retain ? true : undefined}
              aria-describedby={errors.retain ? 'rules-retain-error' : undefined}
              onChange={(event) => updateForm({ retain: event.target.value })}
            />
            {errors.retain ? <span className="fieldError" id="rules-retain-error">{errors.retain}</span> : null}
          </label>
          {fieldConflict('retain')}
          <small>Cada día se borran los datos de entrega de los pedidos que hayan cumplido ese plazo. No se pueden recuperar.</small>
          <div className="error" role={hasFieldConflicts ? undefined : 'alert'} data-testid="rules-error">{errorText}</div>
        </section>

        <div className="status" role="status" data-testid="rules-status">{savedNotice}</div>

        <div className="actions">
          <button type="button" className="btn light" data-testid="rules-discard" disabled={locked} onClick={requestDiscard}>
            Descartar cambios
          </button>
          {saveBlockedReason ? <small className="saveCause" id="rules-save-cause">{saveBlockedReason}</small> : null}
          <button
            type="button"
            className="btn"
            data-testid="rules-save"
            aria-describedby={saveBlockedReason ? 'rules-save-cause' : undefined}
            disabled={locked || hasFieldConflicts}
            onClick={save}
          >
            Guardar reglas
          </button>
        </div>
      </div>

      <RulesDialog117 open={leaveOpen} titleId="rulesLeaveTitle" busy={busy} onClose={cancelLeave}>
        <h2 id="rulesLeaveTitle">¿Descartar los cambios?</h2>
        <p>Se perderá lo que escribiste desde la última revisión leída. No se guarda nada.</p>
        <div className="confirmActions">
          <button type="button" className="btn danger" data-testid="rules-confirm-leave" disabled={busy} onClick={confirmLeave}>
            Descartar cambios
          </button>
          <button type="button" className="btn light" data-autofocus="true" data-testid="rules-cancel-leave" disabled={busy} onClick={cancelLeave}>
            Seguir editando
          </button>
        </div>
      </RulesDialog117>

      <RulesDialog117 open={discardOpen} titleId="rulesDiscardTitle" busy={busy} onClose={cancelDiscard}>
        <h2 id="rulesDiscardTitle">¿Descartar los cambios?</h2>
        <p>Se perderá lo que escribiste desde la última revisión leída. No se guarda nada.</p>
        <div className="confirmActions">
          <button type="button" className="btn danger" data-testid="rules-confirm-discard" disabled={busy} onClick={confirmDiscard}>
            Descartar cambios
          </button>
          <button type="button" className="btn light" data-autofocus="true" data-testid="rules-cancel-discard" disabled={busy} onClick={cancelDiscard}>
            Volver
          </button>
        </div>
      </RulesDialog117>

      <RulesDialog117 open={confirmOpen} titleId="rulesConfirmTitle" busy={busy} onClose={cancelRetain}>
        <h2 id="rulesConfirmTitle">¿Bajar el plazo de borrado?</h2>
        <p>{retention.to !== null ? retentionConfirmText117(retention.from, retention.to) : ''}</p>
        <div className="confirmActions">
          <button type="button" className="btn danger" data-testid="rules-confirm-retain" disabled={busy} onClick={confirmRetain}>
            Cambiar plazo
          </button>
          <button type="button" className="btn light" data-autofocus="true" disabled={busy} onClick={cancelRetain}>
            Volver
          </button>
        </div>
      </RulesDialog117>
    </div>
  );
}
