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
  mergeFactorConflictRefs117,
  newRulesRowId117,
  parseRulesRowConflictField117,
  percentLabel117,
  priceExample117,
  rebaseRulesDraft117,
  refreshFactorConflictRefs117,
  removeTurnRow117,
  removeZoneRow117,
  resolveRulesFieldConflict117,
  restoreTurnRow117,
  restoreZoneRow117,
  retentionChange117,
  retentionConfirmText117,
  rowErrorsRules117,
  RULES117_FACTOR_COUNT,
  rulesFieldConflictSignature117,
  rulesFieldConflictValue117,
  SAMPLE_FACTORS117,
  validateRules117,
  type Rules117ConflictField,
  type Rules117Errors,
  type Rules117FactorRow,
  type Rules117FieldConflict117,
  type Rules117Form,
  type Rules117RemovedTurn117,
  type Rules117RemovedZone117,
  type Rules117Values,
  type Rules117ZoneRow,
} from '../order/rules117';
import { rulesStyle117 } from './rulesStyle117';
import { rulesStyle118 } from './rulesStyle118';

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
  row?: { list: 'turns' | 'zones'; id: string; kind: 'changed' | 'removed'; label?: string };
}

export type Rules117SaveOutcome = { status?: 'saved' | 'noop' | 'conflict' } | void;

export interface Rules117Props {
  valores: Rules117Values;
  onSave: (patch: Fields, baseRevision: number, form?: Rules117Form) => Rules117SaveOutcome | Promise<Rules117SaveOutcome>;
  onDiscard?: () => void;
  onConflictResolved?: () => void;
  onBack?: () => void;
  /** Apertura directa de P-39 («Cómo sale el precio») desde Ayuda: el ejemplo queda desplegado. */
  priceGuide?: boolean;
  /** Texto del botón de regreso; desde Ayuda vuelve a Ayuda en vez de a Más. */
  backLabel?: string;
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
  /** Presentación v1.18 en libreta (#651, P-134); la API, validaciones y guardas son las mismas. */
  variant118?: boolean;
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

type Rules117SectionKey = 'buy' | 'turns' | 'zones' | 'factors' | 'delivery';
type Rules117FocusRequest =
  | { kind: 'conflict'; field: Rules117ConflictField; seq: number }
  | { kind: 'heading'; section: Rules117SectionKey; seq: number }
  | { kind: 'field'; key: string; seq: number }
  | { kind: 'error'; seq: number }
  | { kind: 'question'; id: number; seq: number }
  | { kind: 'row'; list: 'turns' | 'zones'; id: string; seq: number };

function sectionForConflict117(field: Rules117ConflictField): Rules117SectionKey {
  const rowField = parseRulesRowConflictField117(field);
  if (rowField) return rowField.list;
  switch (field) {
    case 'advance':
    case 'days':
    case 'cut':
    case 'settle': return 'buy';
    case 'factors': return 'factors';
    case 'retain': return 'delivery';
  }
  return 'buy';
}

/** Order of the conflict blocks as React renders them, not as the rebase array lists them. */
function orderConflictFields117(fields: readonly Rules117ConflictField[], form: Rules117Form): Rules117ConflictField[] {
  const pending = new Set(fields);
  const ordered: Rules117ConflictField[] = [];
  const push = (field: Rules117ConflictField) => {
    if (!pending.has(field)) return;
    ordered.push(field);
    pending.delete(field);
  };
  push('advance');
  push('days');
  for (const row of form.turns) push(`turns:${row.id}`);
  for (const field of fields) {
    const parsed = parseRulesRowConflictField117(field);
    if (parsed?.list === 'turns') push(field);
  }
  for (const row of form.zones) push(`zones:${row.id}`);
  for (const field of fields) {
    const parsed = parseRulesRowConflictField117(field);
    if (parsed?.list === 'zones') push(field);
  }
  push('cut');
  push('settle');
  push('factors');
  push('retain');
  for (const field of fields) push(field);
  return ordered;
}

function firstConflictField117(fields: readonly Rules117ConflictField[], form: Rules117Form): Rules117ConflictField | null {
  return orderConflictFields117(fields, form)[0] ?? null;
}

function nextConflictAfter117(
  remaining: readonly Rules117ConflictField[],
  anchor: Rules117ConflictField,
  form: Rules117Form,
): Rules117ConflictField | null {
  const ordered = orderConflictFields117(remaining, form);
  if (ordered.length === 0) return null;
  const all = orderConflictFields117([...remaining, anchor], form);
  const place = all.indexOf(anchor);
  for (let index = place + 1; index < all.length; index += 1) {
    const candidate = all[index]!;
    if (remaining.includes(candidate)) return candidate;
  }
  return ordered[0] ?? null;
}

function conflictSignature117(conflict: Rules117FieldConflict117): string {
  return `${conflict.field}\u0000${conflict.theirs}\u0000${conflict.mine}`;
}

function rowRemoveLabel117(kind: 'turno' | 'zona', label: string, index: number): string {
  const clean = label.trim();
  return clean === '' ? `Quitar ${kind} sin nombre ${index}` : `Quitar ${kind} ${clean}`;
}

function ownValueText117(field: Rules117ConflictField, mine: string, off = false): string {
  const rowField = parseRulesRowConflictField117(field);
  if (rowField) {
    if (mine.trim() !== '') return mine;
    if (rowField.list === 'zones') return 'Quitada';
    return off ? 'Apagado' : 'Quitado';
  }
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

function conflictButtonLabel117(field: Rules117ConflictField, action: 'Conservar la otra' | 'Usar la mía', value: string, off = false): string {
  const shown = ownValueText117(field, value, off).trim();
  const name = conflictFieldName117(field);
  return shown === '' ? `${action}: ${name}` : `${action}: ${name} ${shown}`;
}

/** Pregunta junto al campo que chocó: los dos valores y las dos respuestas. */
export function RulesFieldConflict117({ field, conflict, locked, onAnswer, focusRef, theirsOff, mineOff }: {
  field: Rules117ConflictField;
  conflict: Rules117FieldConflict117;
  locked: boolean;
  onAnswer: (field: Rules117ConflictField, answer: 'theirs' | 'mine') => void;
  focusRef?: Ref<HTMLDivElement>;
  theirsOff?: boolean;
  mineOff?: boolean;
}) {
  const noticeId = conflictNoticeId117(field);
  const rowField = parseRulesRowConflictField117(field);
  const theirsText = ownValueText117(field, conflict.theirs, theirsOff === true);
  const mineText = ownValueText117(field, conflict.mine, mineOff === true);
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
          <small className="ownValue" data-testid={`rules-theirs-value-${field}`}>La otra: {theirsText}</small>
        ) : null}
        <small className="ownValue" data-testid={`rules-own-${field}`}>El tuyo: {mineText}</small>
      </div>
      <div className="confirmActions">
        <button
          type="button"
          className="btn light"
          aria-label={conflictButtonLabel117(field, 'Conservar la otra', conflict.theirs, theirsOff === true)}
          data-testid={`rules-theirs-${field}`}
          disabled={locked}
          onClick={() => onAnswer(field, 'theirs')}
        >
          Conservar la otra
        </button>
        <button
          type="button"
          className="btn light"
          aria-label={conflictButtonLabel117(field, 'Usar la mía', conflict.mine, mineOff === true)}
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

/** Aviso de fila quitada con «Deshacer», como el de Fechas. */
function undoRowText117(kind: 'turns' | 'zones', label: string, position = 1): string {
  const clean = label.trim();
  const row = kind === 'zones' ? 'zona' : 'turno';
  const article = kind === 'zones' ? 'la' : 'el';
  if (clean === '') return `Se quitó ${article} ${row} sin nombre ${position}.`;
  return kind === 'zones' ? `Se quitó la zona «${label}».` : `Se quitó el turno «${label}».`;
}

export function RulesRowUndo117({ kind, label, position, locked, onUndo }: {
  kind: 'turns' | 'zones';
  label: string;
  position?: number;
  locked: boolean;
  onUndo: () => void;
}) {
  const testId = kind === 'zones' ? 'rules-zone-undo' : 'rules-turn-undo';
  return (
    <div className="undoNotice" data-testid={`${testId}-notice`}>
      <span>{undoRowText117(kind, label, position)}</span>
      <button type="button" className="btn light" data-testid={testId} disabled={locked} onClick={onUndo}>
        Deshacer
      </button>
    </div>
  );
}

export function RulesZoneUndo117({ label, position, locked, onUndo }: { label: string; position?: number; locked: boolean; onUndo: () => void }) {
  return <RulesRowUndo117 kind="zones" label={label} position={position} locked={locked} onUndo={onUndo} />;
}

export function RulesTurnUndo117({ label, position, locked, onUndo }: { label: string; position?: number; locked: boolean; onUndo: () => void }) {
  return <RulesRowUndo117 kind="turns" label={label} position={position} locked={locked} onUndo={onUndo} />;
}

function RulesQuestion117({ question, label, locked, onAnswer, focusRef }: {
  question: Rules117Question117;
  label: (question: Rules117Question117, text: string) => string | undefined;
  locked: boolean;
  onAnswer: (question: Rules117Question117, answer: 'theirs' | 'mine') => void;
  focusRef?: Ref<HTMLDivElement>;
}) {
  const theirsLabel = label(question, question.theirs || 'Conservar la otra');
  const mineLabel = label(question, question.mine);
  return (
    <div className="fieldConflict" tabIndex={-1} ref={focusRef} data-testid={`rules-question-${question.id}`}>
      <p>{question.text}</p>
      <div className="confirmActions">
        <button
          type="button"
          className="btn light"
          aria-label={theirsLabel}
          data-testid={`rules-answer-theirs-${question.id}`}
          disabled={locked}
          onClick={() => onAnswer(question, 'theirs')}
        >
          {question.theirs || 'Conservar la otra'}
        </button>
        {question.mine ? (
          <button
            type="button"
            className="btn light"
            aria-label={mineLabel}
            data-testid={`rules-answer-mine-${question.id}`}
            disabled={locked}
            onClick={() => onAnswer(question, 'mine')}
          >
            {question.mine}
          </button>
        ) : null}
      </div>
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
function RulesDialog117({ open, titleId, busy, onClose, restoreFallback, children }: {
  open: boolean;
  titleId: string;
  busy: boolean;
  onClose: () => void;
  restoreFallback?: () => HTMLElement | null;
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
      const blocked = !!target && (
        target.hasAttribute?.('disabled') || (target as HTMLButtonElement).disabled === true
        || target.getAttribute?.('aria-disabled') === 'true'
      );
      if (target && !blocked) target.focus?.();
      else restoreFallback?.()?.focus?.();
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
  const [exampleOpen, setExampleOpen] = useState(() => props.priceGuide === true);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [fieldConflicts, setFieldConflicts] = useState<Rules117FieldConflict117[]>([]);
  const [removedTurn, setRemovedTurn] = useState<Rules117RemovedTurn117 | null>(null);
  const [removedZone, setRemovedZone] = useState<Rules117RemovedZone117 | null>(null);
  const [focusRequest, setFocusRequest] = useState<Rules117FocusRequest | null>(null);
  const mounted = useRef(true);
  const firstConflictRef = useRef<HTMLDivElement>(null);
  const conflictRefs = useRef(new Map<Rules117ConflictField, HTMLDivElement>());
  const previousConflictKeys = useRef<Set<string>>(new Set());
  const focusSeq = useRef(0);
  const fieldRefs = useRef(new Map<string, HTMLInputElement>());
  const questionRefs = useRef(new Map<number, HTMLDivElement>());
  const pageHeadingRef = useRef<HTMLHeadingElement>(null);
  const exampleButtonRef = useRef<HTMLButtonElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const questionsRef = useRef<Rules117Question117[]>([]);
  const buyHeadingRef = useRef<HTMLHeadingElement>(null);
  const turnsHeadingRef = useRef<HTMLHeadingElement>(null);
  const zonesHeadingRef = useRef<HTMLHeadingElement>(null);
  const factorsHeadingRef = useRef<HTMLHeadingElement>(null);
  const deliveryHeadingRef = useRef<HTMLHeadingElement>(null);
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

  useEffect(() => {
    // P-39 abierto desde Ayuda: el foco entra al control del recorrido, ya desplegado.
    if (props.priceGuide === true) exampleButtonRef.current?.focus?.();
  }, [props.priceGuide]);

  const baseRevision = props.valores.baseRevision;
  const valuesKey = `${baseRevision}:${JSON.stringify(props.valores.base.fields)}`;
  const seenValuesKey = useRef(valuesKey);
  useEffect(() => {
    if (seenValuesKey.current === valuesKey) return;
    seenValuesKey.current = valuesKey;
    const fresh = formFromRules117(props.valores);
    const previousBaseline = baselineRef.current;
    const hadRetentionConfirm = confirmOpen;
    const rebased = rebaseRulesDraft117(previousBaseline, formRef.current, fresh);
    setForm(rebased.form);
    setBaseline(cloneForm117(fresh));
    setFieldConflicts((previous) => {
      const next = new Map<Rules117ConflictField, Rules117FieldConflict117>();
      for (const conflict of previous) {
        const mine = rulesFieldConflictSignature117(rebased.form, conflict.field);
        const theirs = rulesFieldConflictSignature117(fresh, conflict.field);
        if (mine === theirs) continue;
        let factorRefs = conflict.factorRefs;
        if (conflict.field === 'factors' && factorRefs && factorRefs.length > 0) {
          const refreshed = refreshFactorConflictRefs117(factorRefs, fresh, rebased.form);
          if (!refreshed) continue;
          factorRefs = refreshed;
        }
        next.set(conflict.field, {
          field: conflict.field,
          mine: rulesFieldConflictValue117(rebased.form, conflict.field),
          theirs: rulesFieldConflictValue117(fresh, conflict.field),
          ...(factorRefs && factorRefs.length > 0 ? { factorRefs } : {}),
        });
      }
      for (const conflict of rebased.conflicts) {
        if (conflict.field === 'factors') {
          const mergedRefs = mergeFactorConflictRefs117(
            next.get('factors')?.factorRefs ?? [],
            conflict.factorRefs ?? [],
          );
          const mergedConflict: Rules117FieldConflict117 = {
            field: conflict.field,
            theirs: conflict.theirs,
            mine: conflict.mine,
            ...(mergedRefs.length > 0 ? { factorRefs: mergedRefs } : {}),
          };
          next.set('factors', mergedConflict);
          continue;
        }
        next.set(conflict.field, conflict);
      }
      return [...next.values()];
    });
    setErrors({});
    setSubmitError(hadRetentionConfirm && previousBaseline.retain !== fresh.retain ? 'Otra persona cambió el plazo; revísalo.' : '');
    setSavedNotice('');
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
  const conflictSignaturesKey = fieldConflicts.map(conflictSignature117).join('\u0001');
  const firstConflictField = firstConflictField117(fieldConflicts.map((entry) => entry.field), form);
  const retention = retentionChange117(props.valores, pendingForm ?? form);

  useEffect(() => {
    const keys = fieldConflicts.map(conflictSignature117);
    const keySet = new Set(keys);
    const hasNew = keys.some((key) => !previousConflictKeys.current.has(key));
    previousConflictKeys.current = keySet;
    if (!hasNew) return;
    const first = firstConflictField117(fieldConflicts.map((entry) => entry.field), formRef.current);
    if (first) conflictRefs.current.get(first)?.focus?.();
    // Cada conflicto nuevo enfoca el primer conflicto en orden del DOM, nunca un botón deshabilitado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conflictSignaturesKey]);

  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.kind === 'conflict') {
      const node = conflictRefs.current.get(focusRequest.field);
      if (node) node.focus?.();
      else sectionHeadingNode117(sectionForConflict117(focusRequest.field))?.focus?.();
    } else if (focusRequest.kind === 'heading') {
      sectionHeadingNode117(focusRequest.section)?.focus?.();
    } else if (focusRequest.kind === 'field') {
      const node = fieldRefs.current.get(focusRequest.key) ?? errorRef.current;
      node?.focus?.();
    } else if (focusRequest.kind === 'error') {
      const node = errorRef.current;
      node?.focus?.();
      node?.scrollIntoView?.({ block: 'nearest' });
    } else if (focusRequest.kind === 'question') {
      questionRefs.current.get(focusRequest.id)?.focus?.();
    } else {
      const node = focusRequest.id ? fieldRefs.current.get(`${focusRequest.list}:${focusRequest.id}`) : null;
      if (node) node.focus?.();
      else sectionHeadingNode117(focusRequest.list)?.focus?.();
    }
    setFocusRequest(null);
    // El foco se mueve después de que la fila, la pregunta o el conflicto desapareció del DOM.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  function sectionHeadingNode117(section: Rules117SectionKey): HTMLElement | null {
    switch (section) {
      case 'buy': return buyHeadingRef.current;
      case 'turns': return turnsHeadingRef.current;
      case 'zones': return zonesHeadingRef.current;
      case 'factors': return factorsHeadingRef.current;
      case 'delivery': return deliveryHeadingRef.current;
    }
  }

  function requestConflictFocus(field: Rules117ConflictField) {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'conflict', field, seq: focusSeq.current });
  }

  function requestHeadingFocus(section: Rules117SectionKey) {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'heading', section, seq: focusSeq.current });
  }

  function requestFieldFocus(key: string) {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'field', key, seq: focusSeq.current });
  }

  function requestErrorFocus() {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'error', seq: focusSeq.current });
  }

  function requestQuestionFocus(id: number) {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'question', id, seq: focusSeq.current });
  }

  function requestRowFocus(list: 'turns' | 'zones', id: string) {
    focusSeq.current += 1;
    setFocusRequest({ kind: 'row', list, id, seq: focusSeq.current });
  }

  function registerField(key: string) {
    return (node: HTMLInputElement | null) => {
      if (node) fieldRefs.current.set(key, node);
      else fieldRefs.current.delete(key);
    };
  }

  function registerQuestion(id: number) {
    return (node: HTMLDivElement | null) => {
      if (node) questionRefs.current.set(id, node);
      else questionRefs.current.delete(id);
    };
  }

  function conflictRefFor(field: Rules117ConflictField) {
    return (node: HTMLDivElement | null) => {
      if (node) {
        conflictRefs.current.set(field, node);
        if (field === firstConflictField) firstConflictRef.current = node;
      } else {
        conflictRefs.current.delete(field);
        if (field === firstConflictField) firstConflictRef.current = null;
      }
    };
  }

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

  function focusAfterRowAction(remaining: readonly Rules117FieldConflict117[], anchor: Rules117ConflictField, nextForm: Rules117Form, fallback: Rules117SectionKey) {
    const nextField = nextConflictAfter117(remaining.map((conflict) => conflict.field), anchor, nextForm);
    if (nextField) requestConflictFocus(nextField);
    else requestHeadingFocus(fallback);
  }

  function removeTurn(id: string) {
    if (readOnly) return;
    const result = removeTurnRow117(form.turns, id);
    if (!result.removed) return;
    const nextForm: Rules117Form = { ...formRef.current, turns: result.turns };
    setForm((previous) => ({ ...previous, turns: result.turns }));
    setRemovedTurn(result.removed);
    clearProblems();
    focusAfterRowAction(fieldConflicts, `turns:${id}`, nextForm, 'turns');
  }

  function undoRemoveTurn() {
    if (readOnly || removedTurn === null) return;
    setForm((previous) => ({ ...previous, turns: restoreTurnRow117(previous.turns, removedTurn) }));
    setRemovedTurn(null);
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
    const nextForm: Rules117Form = { ...formRef.current, zones: result.zones };
    setForm((previous) => ({ ...previous, zones: result.zones }));
    setRemovedZone(result.removed);
    clearProblems();
    focusAfterRowAction(fieldConflicts, `zones:${id}`, nextForm, 'zones');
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
    setRemovedTurn(null);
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
      const conflict = fieldConflicts.find((entry) => entry.field === field);
      if (field === 'factors' && conflict?.factorRefs && conflict.factorRefs.length > 0) {
        const refs = refreshFactorConflictRefs117(conflict.factorRefs, baselineRef.current, formRef.current);
        setForm((previous) => resolveRulesFieldConflict117(previous, field, answer, baselineRef.current, refs ?? []));
      } else {
        setForm((previous) => resolveRulesFieldConflict117(previous, field, answer, baselineRef.current, conflict?.factorRefs));
      }
    } else if (field === 'factors') {
      setForm((previous) => resolveRulesFieldConflict117(previous, field, 'mine', baselineRef.current));
    }
    const remaining = fieldConflicts.filter((conflict) => conflict.field !== field);
    setFieldConflicts(remaining);
    clearProblems();
    props.onConflictResolved?.();
    const nextField = nextConflictAfter117(remaining.map((conflict) => conflict.field), field, formRef.current);
    if (nextField) requestConflictFocus(nextField);
    else requestHeadingFocus(sectionForConflict117(field));
  }

  async function answerQuestion(question: Rules117Question117, answer: 'theirs' | 'mine') {
    const initialIndex = questionsRef.current.findIndex((entry) => entry.id === question.id);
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
    const moveFocusAfterAnswer = () => {
      const remaining = questionsRef.current.filter((entry) => entry.id !== question.id);
      const next = initialIndex >= 0 ? remaining[initialIndex] ?? null : remaining[0] ?? null;
      if (next) requestQuestionFocus(next.id);
      else if (question.row?.list) requestRowFocus(question.row.list, question.row.id);
      else requestHeadingFocus('delivery');
    };
    const pending = props.onAnswer?.(question.id, answer);
    moveFocusAfterAnswer();
    if (pending) {
      await pending;
      if (mounted.current) moveFocusAfterAnswer();
    }
  }

  function fieldConflict(field: Rules117ConflictField): ReactNode {
    const conflict = fieldConflicts.find((entry) => entry.field === field);
    if (!conflict) return null;
    const rowField = parseRulesRowConflictField117(field);
    const turnOff = (value: string, side: 'theirs' | 'mine'): boolean => {
      if (!rowField || rowField.list !== 'turns' || value.trim() !== '') return false;
      if (side === 'theirs') {
        const shift = props.valores.base.delivery.shifts.find((entry) => entry.id === rowField.id);
        return shift?.off === true;
      }
      return (props.valores.usedShiftIds ?? []).includes(rowField.id);
    };
    return (
      <RulesFieldConflict117
        field={field}
        conflict={conflict}
        locked={locked}
        onAnswer={answerField}
        focusRef={conflictRefFor(field)}
        theirsOff={turnOff(conflict.theirs, 'theirs')}
        mineOff={turnOff(conflict.mine, 'mine')}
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
          focusRef={conflictRefFor(entry.field)}
        />
      ));
  }

  function requestDiscard() {
    if (locked || !dirty) return;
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

  function fieldProblemOrder117(problemErrors: Rules117Errors): string[] {
    const rowMap = rowErrorsRules117(form, problemErrors, props.valores);
    const order: string[] = [];
    if (problemErrors.advance) order.push('advance');
    if (problemErrors.days) order.push('days');
    for (const row of form.turns) {
      if (rowMap[`turns:${row.id}`]) order.push(`turns:${row.id}`);
    }
    for (const row of form.zones) {
      if (rowMap[`zones:${row.id}`]) order.push(`zones:${row.id}`);
    }
    if (problemErrors.cut) order.push('cut');
    for (let index = 0; index < RULES117_FACTOR_COUNT; index += 1) {
      const nameError = problemErrors[`name${index}` as 'name0' | 'name1' | 'name2'];
      const multiplierError = problemErrors[`f${index}` as 'f0' | 'f1' | 'f2'];
      if (nameError && !form.autoNames) order.push(`name${index}`);
      if (multiplierError) order.push(`f${index}`);
      if (nameError && form.autoNames) order.push(`f${index}`);
    }
    if (problemErrors.retain) order.push('retain');
    return order;
  }

  async function submit(patch: Fields, submittedForm: Rules117Form) {
    setSaving(true);
    setSubmitError('');
    setSavedNotice('');
    try {
      const result = await props.onSave(patch, props.valores.baseRevision, cloneForm117(submittedForm));
      if (mounted.current) {
        if (result && result.status === 'conflict') {
          setSavedNotice('');
          setSubmitError('No se guardaron las reglas. Otra persona cambió estos datos.');
          requestErrorFocus();
          return;
        }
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
        requestErrorFocus();
      }
    } finally {
      if (mounted.current) setSaving(false);
    }
  }

  function save() {
    if (locked || hasFieldConflicts || (props.preguntas?.length ?? 0) > 0) return;
    const validation = validateRules117(props.valores, form);
    if (!validation.valid) {
      setErrors(validation.errors);
      const firstProblem = Object.values(validation.errors).find((message): message is string => typeof message === 'string' && Boolean(message));
      setSubmitError(validation.errors.general ?? firstProblem ?? 'Revisa los campos marcados.');
      const firstField = fieldProblemOrder117(validation.errors)[0] ?? null;
      if (firstField) requestFieldFocus(firstField);
      else requestErrorFocus();
      return;
    }
    let patch: Fields;
    try {
      patch = buildRulesPatch117(props.valores, form);
    } catch (error) {
      setErrors({});
      setSubmitError(error instanceof Error ? error.message : 'Revisa las reglas.');
      requestErrorFocus();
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
  questionsRef.current = questions;
  const saveBlockedReason = readOnly
    ? 'Solo lectura: no puedes cambiar reglas.'
    : hasFieldConflicts
      ? 'Elige primero en los cambios marcados.'
      : questions.length > 0
        ? 'Responde las preguntas antes de guardar.'
        : '';
  const undoAnnouncement = [
    removedTurn ? `${undoRowText117('turns', removedTurn.row.label, removedTurn.index + 1)} Puedes deshacerlo con el botón Deshacer.` : '',
    removedZone ? `${undoRowText117('zones', removedZone.row.label, removedZone.index + 1)} Puedes deshacerlo con el botón Deshacer.` : '',
  ].filter(Boolean).join(' ');
  const conflictAlertText = hasFieldConflicts
    ? `Hay ${fieldConflicts.length} ${fieldConflicts.length === 1 ? 'cambio' : 'cambios'} por elegir antes de guardar.`
    : '';
  // La única región viva anuncia el conflicto, el guardado o el aviso de Deshacer; el error se lee al enfocarlo.
  const statusText = conflictAlertText || savedNotice || undoAnnouncement;
  const rowErrorMap = rowErrorsRules117(form, errors, props.valores);
  const turnsListError = errors.turns && !hasRowErrors('turns') ? errors.turns : '';
  const zonesListError = errors.zones && !hasRowErrors('zones') ? errors.zones : '';

  useEffect(() => {
    if (conflictText !== '' || hasFieldConflicts) setSavedNotice('');
  }, [conflictText, hasFieldConflicts]);

  function fieldDescribedBy117(errorId: string | undefined, field: Rules117ConflictField): string | undefined {
    const ids = [
      errorId ?? '',
      fieldConflicts.some((entry) => entry.field === field) ? conflictNoticeId117(field) : '',
    ].filter(Boolean);
    return ids.length > 0 ? ids.join(' ') : undefined;
  }

  function rowErrorFor(list: 'turns' | 'zones', id: string): string {
    return rowErrorMap[`${list}:${id}`] ?? '';
  }

  function hasRowErrors(list: 'turns' | 'zones'): boolean {
    return Object.keys(rowErrorMap).some((key) => key.startsWith(`${list}:`));
  }

  function questionRowLabel(question: Rules117Question117): string {
    const row = question.row;
    if (!row) return '';
    if (row.label?.trim()) return row.label.trim();
    if (row.id === '') return '';
    const rows = row.list === 'zones' ? form.zones : form.turns;
    const current = rows.find((entry) => entry.id === row.id);
    if (current?.label.trim()) return current.label.trim();
    const baseRows = row.list === 'zones' ? baseline.zones : baseline.turns;
    return baseRows.find((entry) => entry.id === row.id)?.label.trim() ?? '';
  }

  function questionButtonLabel(question: Rules117Question117, text: string): string | undefined {
    if (!text) return undefined;
    const rowName = questionRowLabel(question);
    if (!rowName) {
      if (question.row?.id === '') {
        const list = question.row.list === 'zones' ? 'zonas' : 'turnos';
        return `${text}: lista de ${list} llena`;
      }
      return text;
    }
    const kind = question.row?.list === 'zones' ? 'zona' : 'turno';
    return `${text}: ${kind} ${rowName}`;
  }

  function questionsForRow(list: 'turns' | 'zones', id: string): Rules117Question117[] {
    return questions.filter((question) => question.row?.list === list && question.row.id === id);
  }

  function looseQuestions(list: 'turns' | 'zones'): Rules117Question117[] {
    const rows = list === 'turns' ? form.turns : form.zones;
    return questions.filter((question) => {
      if (question.row?.list !== list) return false;
      if (question.row.id === '') return true;
      return !rows.some((row) => row.id === question.row!.id);
    });
  }

  function renderQuestion(question: Rules117Question117): ReactNode {
    return (
      <RulesQuestion117
        key={question.id}
        question={question}
        label={questionButtonLabel}
        locked={locked}
        onAnswer={(item, answer) => { void answerQuestion(item, answer); }}
        focusRef={registerQuestion(question.id)}
      />
    );
  }

  const variant118 = props.variant118 === true;

  function stepNumberField(field: 'advance' | 'days' | 'cut' | 'retain', delta: number, min: number, max: number, step: number): void {
    if (locked) return;
    const current = Number(form[field]);
    const dec = String(step).includes('.') ? String(step).split('.')[1]!.length : 0;
    const base = Number.isFinite(current) ? current : min;
    const next = Math.min(max, Math.max(min, Math.round((base + step * delta) * 10 ** dec) / 10 ** dec));
    if (String(next) !== form[field]) updateForm({ [field]: String(next) });
  }

  function stepButton118(field: 'advance' | 'days' | 'cut' | 'retain', delta: -1 | 1, label: string, min: number, max: number, step: number) {
    return (
      <button
        type="button"
        className="rules-step118"
        data-testid={`rules-${field}-${delta < 0 ? 'minus' : 'plus'}`}
        aria-label={`${delta < 0 ? 'Menos' : 'Más'} ${label}`}
        disabled={locked}
        onClick={() => stepNumberField(field, delta, min, max, step)}
      >
        {delta < 0 ? '−' : '+'}
      </button>
    );
  }

  return (
    <div className={`buy117 rules549${variant118 ? ' rules118' : ''}`} data-testid="rules-page" data-workshop-screen="Rules117">
      <style>{rulesStyle117 + (variant118 ? rulesStyle118 : '')}</style>
      <div className="wrap">
        <header className="rulesHead">
          <button
            type="button"
            className="back"
            disabled={busy}
            onClick={requestBack}
          >
            <BackIcon />
            <span>{props.backLabel ?? 'Volver a Más'}</span>
          </button>
          <h1 tabIndex={-1} ref={pageHeadingRef} data-testid="rules-title">Reglas y precios</h1>
          {variant118 ? <p className="rules-sub118">La libreta de tu taller: lo que pides para apartar, cuándo entregas y cómo sale el precio.</p> : null}
        </header>

        {readOnly ? (
          <p className="readOnlyNote">
            {props.readOnlyReason ?? 'Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios.'}
          </p>
        ) : null}

        {hasFieldConflicts ? (
          <div className="error" data-testid="rules-conflict-alert">
            Hay {fieldConflicts.length} {fieldConflicts.length === 1 ? 'cambio' : 'cambios'} por elegir antes de guardar.
          </div>
        ) : null}

        <button
          ref={exampleButtonRef}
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
          <h2 id="rulesBuyTitle" tabIndex={-1} ref={buyHeadingRef}>{variant118 ? 'Para apartar' : 'Cómo comprar'}</h2>
          <label className="field">
            <span>{variant118 ? 'Anticipo para apartar (%)' : 'Anticipo mínimo (%)'}</span>
            <span className="rules-stepper118">
              {variant118 ? stepButton118('advance', -1, 'anticipo', 0, 100, 5) : null}
              <input
                type="number"
                inputMode="numeric"
                data-testid="rules-advance"
                ref={registerField('advance')}
                value={form.advance}
                disabled={readOnly}
                aria-invalid={errors.advance ? true : undefined}
                aria-describedby={errors.advance ? 'rules-advance-error' : undefined}
                onChange={(event) => updateForm({ advance: event.target.value })}
              />
              {variant118 ? stepButton118('advance', 1, 'anticipo', 0, 100, 5) : null}
            </span>
            {variant118 ? <small>{`De un ramo de $1,000 te dejan $${Math.round(1000 * (Number(form.advance) || 0) / 100)} al apartar.`}</small> : null}
            {errors.advance ? <span className="fieldError" id="rules-advance-error">{errors.advance}</span> : null}
          </label>
          {fieldConflict('advance')}
          <label className="field">
            <span>Días de anticipación</span>
            <span className="rules-stepper118">
              {variant118 ? stepButton118('days', -1, 'días de anticipación', 0, 60, 1) : null}
              <input
                type="number"
                inputMode="numeric"
                data-testid="rules-days"
                ref={registerField('days')}
                value={form.days}
                disabled={readOnly}
                aria-invalid={errors.days ? true : undefined}
                aria-describedby={errors.days ? 'rules-days-error' : undefined}
                onChange={(event) => updateForm({ days: event.target.value })}
              />
              {variant118 ? stepButton118('days', 1, 'días de anticipación', 0, 60, 1) : null}
            </span>
            {variant118 ? <small>{Number(form.days) === 0 ? 'Se puede pedir para el mismo día.' : `Se pide con ${Number(form.days) === 1 ? '1 día' : `${Number(form.days)} días`} de anticipación.`}</small> : null}
            {errors.days ? <span className="fieldError" id="rules-days-error">{errors.days}</span> : null}
          </label>
          {fieldConflict('days')}

          {variant118 ? (
            <div className="rules-choice118" role="group" aria-label="¿Cuándo liquidan?">
              <h3>¿Cuándo liquidan?</h3>
              {/* Compatibilidad con los recorridos congelados que leen el estado por `rules-settle`. */}
              <input
                type="checkbox"
                data-testid="rules-settle"
                checked={form.settle}
                onChange={(event) => updateForm({ settle: event.target.checked })}
                hidden
                aria-hidden="true"
                tabIndex={-1}
              />
              <div className="rules-choice-row118">
                <button type="button" data-testid="rules-settle-before" aria-pressed={form.settle} className="rules-choice118-btn" disabled={readOnly} onClick={() => updateForm({ settle: true })}>Antes de entregar</button>
                <button type="button" data-testid="rules-settle-after" aria-pressed={!form.settle} className="rules-choice118-btn" disabled={readOnly} onClick={() => updateForm({ settle: false })}>Al entregar</button>
              </div>
            </div>
          ) : (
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
          )}
          {fieldConflict('settle')}
        </section>

        <section className={variant118 ? 'rulesSection stack' : 'stack'} aria-labelledby={variant118 ? 'rulesEntregasTitle' : undefined}>
          {variant118 ? <h2 id="rulesEntregasTitle">Entregas</h2> : null}
          <div className="stack" role="group" aria-labelledby="rules-turns-title" aria-describedby={turnsListError ? 'rules-turns-error' : undefined} data-testid="rules-turns">
            <h3 id="rules-turns-title" tabIndex={-1} ref={turnsHeadingRef}>{variant118 ? 'Turnos de entrega' : 'Turnos'}</h3>
            <small>Si un turno tiene pedidos, al quitarlo se apaga y conserva sus horas y sus días para esos pedidos.</small>
            {form.turns.length === 0 ? <small>Todavía no hay turnos. Agrega al menos uno.</small> : null}
            {form.turns.map((row, index) => {
              const rowError = rowErrorFor('turns', row.id);
              const rowConflict = fieldConflict(`turns:${row.id}`);
              return (
                <Fragment key={row.id}>
                  <div
                    className="labelRow"
                    role="group"
                    aria-labelledby={`rules-turn-label-${index}`}
                    aria-describedby={fieldDescribedBy117(undefined, `turns:${row.id}`)}
                    data-testid={`rules-turn-row-${index}`}
                  >
                    <label className="field">
                      <span id={`rules-turn-label-${index}`}>Turno {index + 1}</span>
                      <input
                        type="text"
                        maxLength={SHORT_TEXT_MAX}
                        data-testid={`rules-turn${index}`}
                        ref={registerField(`turns:${row.id}`)}
                        value={row.label}
                        disabled={readOnly}
                        aria-invalid={rowError ? true : undefined}
                        aria-describedby={fieldDescribedBy117(rowError ? `rules-turn-error-${index}` : undefined, `turns:${row.id}`)}
                        onChange={(event) => updateTurn(row.id, event.target.value)}
                      />
                      {rowError ? <span className="fieldError" id={`rules-turn-error-${index}`}>{rowError}</span> : null}
                    </label>
                    <button
                      type="button"
                      className="btn light"
                      aria-label={rowRemoveLabel117('turno', row.label, index + 1)}
                      data-testid={`rules-turn-remove${index}`}
                      disabled={locked}
                      onClick={() => removeTurn(row.id)}
                    >
                      Quitar turno
                    </button>
                  </div>
                  {rowConflict}
                  {questionsForRow('turns', row.id).map(renderQuestion)}
                </Fragment>
              );
            })}
            {missingRowConflicts('turns')}
            {looseQuestions('turns').map(renderQuestion)}
            {turnsListError ? <span className="fieldError" id="rules-turns-error">{turnsListError}</span> : null}
            {removedTurn ? (
              <RulesTurnUndo117 label={removedTurn.row.label} position={removedTurn.index + 1} locked={locked} onUndo={undoRemoveTurn} />
            ) : null}
            <div>
              <button type="button" className="btn tint" data-testid="rules-turn-add" disabled={locked} onClick={addTurn}>
                Agregar turno
              </button>
            </div>
          </div>

          <div className="stack" role="group" aria-labelledby="rules-zones-title" aria-describedby={zonesListError ? 'rules-zones-error' : undefined} data-testid="rules-zones">
            <h3 id="rules-zones-title" tabIndex={-1} ref={zonesHeadingRef}>{variant118 ? 'Zonas de envío' : 'Zonas'}</h3>
            <small>Una zona quitada no cambia el costo ni la dirección de los pedidos que ya la usan.</small>
            {form.zones.length === 0 ? <small>Sin zonas todavía.</small> : null}
            {form.zones.map((row, index) => {
              const rowError = rowErrorFor('zones', row.id);
              const rowConflict = fieldConflict(`zones:${row.id}`);
              return (
                <Fragment key={row.id}>
                  <div
                    className="labelRow"
                    role="group"
                    aria-labelledby={`rules-zone-label-${index}`}
                    aria-describedby={fieldDescribedBy117(undefined, `zones:${row.id}`)}
                    data-testid={`rules-zone-row-${index}`}
                  >
                    <label className="field">
                      <span id={`rules-zone-label-${index}`}>Zona {index + 1}</span>
                      <input
                        type="text"
                        maxLength={SHORT_TEXT_MAX}
                        data-testid={`rules-zone${index}`}
                        ref={registerField(`zones:${row.id}`)}
                        value={row.label}
                        disabled={readOnly}
                        aria-invalid={rowError ? true : undefined}
                        aria-describedby={fieldDescribedBy117(rowError ? `rules-zone-error-${index}` : undefined, `zones:${row.id}`)}
                        onChange={(event) => updateZone(row.id, event.target.value)}
                      />
                      {rowError ? <span className="fieldError" id={`rules-zone-error-${index}`}>{rowError}</span> : null}
                    </label>
                    <button
                      type="button"
                      className="btn light"
                      aria-label={rowRemoveLabel117('zona', row.label, index + 1)}
                      data-testid={`rules-zone-remove${index}`}
                      disabled={locked}
                      onClick={() => removeZone(row.id)}
                    >
                      Quitar zona
                    </button>
                  </div>
                  {rowConflict}
                  {questionsForRow('zones', row.id).map(renderQuestion)}
                </Fragment>
              );
            })}
            {missingRowConflicts('zones')}
            {looseQuestions('zones').map(renderQuestion)}
            {zonesListError ? <span className="fieldError" id="rules-zones-error">{zonesListError}</span> : null}
            {removedZone ? (
              <RulesZoneUndo117 label={removedZone.row.label} position={removedZone.index + 1} locked={locked} onUndo={undoRemoveZone} />
            ) : null}
            <div>
              <button type="button" className="btn tint" data-testid="rules-zone-add" disabled={locked} onClick={addZone}>
                Agregar zona
              </button>
            </div>
          </div>

          <label className="field">
            <span>{variant118 ? 'Hora límite para cambiar de turno' : 'Hora límite para cambiar turno la víspera (0 a 23)'}</span>
            <span className="rules-stepper118">
              {variant118 ? stepButton118('cut', -1, 'hora límite', 0, 23, 1) : null}
              <input
                type="number"
                inputMode="numeric"
                data-testid="rules-cut"
                ref={registerField('cut')}
                value={form.cut}
                disabled={readOnly}
                aria-invalid={errors.cut ? true : undefined}
                aria-describedby={errors.cut ? 'rules-cut-error' : undefined}
                onChange={(event) => updateForm({ cut: event.target.value })}
              />
              {variant118 ? stepButton118('cut', 1, 'hora límite', 0, 23, 1) : null}
            </span>
            {variant118 ? <small>{`Cambiar el turno se puede hasta las ${String(Number(form.cut) || 0).padStart(2, '0')}:00 del día anterior.`}</small> : null}
            {errors.cut ? <span className="fieldError" id="rules-cut-error">{errors.cut}</span> : null}
          </label>
          {fieldConflict('cut')}
        </section>

        <section className="rulesSection stack" aria-labelledby="priceRefs">
          <h2 id="priceRefs" tabIndex={-1} ref={factorsHeadingRef}>Precios de referencia</h2>
          {variant118 ? (
            <div className="rules-choice118" role="group" aria-label="Cómo se llaman">
              <h3>Cómo se llaman</h3>
              <div className="rules-choice-row118">
                <button type="button" data-testid="rules-names-percent" aria-pressed={form.autoNames} className="rules-choice118-btn" disabled={readOnly} onClick={() => updateForm({ autoNames: true })}>Con su porcentaje</button>
                <button type="button" data-testid="rules-names-mine" aria-pressed={!form.autoNames} className="rules-choice118-btn" disabled={readOnly} onClick={() => updateForm({ autoNames: false })}>Con mis nombres</button>
              </div>
            </div>
          ) : (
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
          )}
          <small>El porcentaje indica el cambio sobre el costo. Los extras se suman después.</small>

          <div>
            {form.factors.map((row, index) => {
              const percent = percentLabel117(row.multiplier);
              const multiplierError = errors[`f${index}` as 'f0' | 'f1' | 'f2'];
              const nameError = errors[`name${index}` as 'name0' | 'name1' | 'name2'];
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
                        ref={registerField(`name${index}`)}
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
                      ref={registerField(`f${index}`)}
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
              {variant118 ? 'Probar con…' : 'Probar con 2.6, 1.8 y 1.75'}
            </button>
          </div>
        </section>

        <section className="rulesSection stack" aria-labelledby="rulesDeliveryTitle">
          <h2 id="rulesDeliveryTitle" className={variant118 ? '' : 'srOnly'} tabIndex={-1} ref={deliveryHeadingRef}>Datos de entrega</h2>
          <label className="field">
            <span>{variant118 ? 'Borrar domicilios (días)' : 'Días antes de borrar los datos de entrega'}</span>
            <span className="rules-stepper118">
              {variant118 ? stepButton118('retain', -1, 'días para borrar domicilios', 1, 365, 5) : null}
              <input
                type="number"
                inputMode="numeric"
                data-testid="rules-retain"
                ref={registerField('retain')}
                value={form.retain}
                disabled={readOnly}
                aria-invalid={errors.retain ? true : undefined}
                aria-describedby={errors.retain ? 'rules-retain-error' : undefined}
                onChange={(event) => updateForm({ retain: event.target.value })}
              />
              {variant118 ? stepButton118('retain', 1, 'días para borrar domicilios', 1, 365, 5) : null}
            </span>
            {variant118 ? <small>{`Los domicilios se borran ${Number(form.retain) === 1 ? '1 día' : `${Number(form.retain) || 0} días`} después de entregar. No se recuperan.`}</small> : null}
            {errors.retain ? <span className="fieldError" id="rules-retain-error">{errors.retain}</span> : null}
          </label>
          {fieldConflict('retain')}
          <small>Cada día se borran los datos de entrega de los pedidos que hayan cumplido ese plazo. No se pueden recuperar.</small>
        </section>

        {questions.filter((question) => !question.row).map(renderQuestion)}

        <div className="status srOnly" role="status" data-testid="rules-status">{statusText}</div>

        <div className="actions">
          <div className="error" data-testid="rules-error" tabIndex={-1} ref={errorRef}>{errorText}</div>
          {/* Confirmación visible junto a Guardar; la región de estado de arriba ya la anuncia, por eso aria-hidden. */}
          <p className="saved" data-testid="rules-saved" aria-hidden="true">{errorText ? '' : savedNotice}</p>
          <button type="button" className="btn light" data-testid="rules-discard" disabled={locked || !dirty} onClick={requestDiscard}>
            Descartar cambios
          </button>
          {saveBlockedReason ? <small className="saveCause" id="rules-save-cause">{saveBlockedReason}</small> : null}
          <button
            type="button"
            className="btn"
            data-testid="rules-save"
            aria-describedby={saveBlockedReason ? 'rules-save-cause' : undefined}
            disabled={locked || hasFieldConflicts || questions.length > 0}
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

      <RulesDialog117
        open={discardOpen}
        titleId="rulesDiscardTitle"
        busy={busy}
        onClose={cancelDiscard}
        restoreFallback={() => pageHeadingRef.current}
      >
        <h2 id="rulesDiscardTitle">¿Descartar los cambios?</h2>
        <p>Se perderá lo que escribiste desde la última revisión leída. No se guarda nada.</p>
        <div className="confirmActions">
          <button type="button" className="btn danger" data-testid="rules-confirm-discard" disabled={busy} onClick={confirmDiscard}>
            Descartar cambios
          </button>
          <button type="button" className="btn light" data-autofocus="true" data-testid="rules-cancel-discard" disabled={busy} onClick={cancelDiscard}>
            Volver a las reglas
          </button>
        </div>
      </RulesDialog117>

      <RulesDialog117
        open={confirmOpen}
        titleId="rulesConfirmTitle"
        busy={busy}
        onClose={cancelRetain}
        restoreFallback={() => (firstConflictField && conflictRefs.current.get(firstConflictField)) ?? deliveryHeadingRef.current}
      >
        <h2 id="rulesConfirmTitle">¿Bajar el plazo de borrado?</h2>
        <p>{retention.to !== null ? retentionConfirmText117(retention.from, retention.to) : ''}</p>
        <div className="confirmActions">
          <button type="button" className="btn danger" data-testid="rules-confirm-retain" disabled={busy} onClick={confirmRetain}>
            Cambiar plazo
          </button>
          <button type="button" className="btn light" data-autofocus="true" data-testid="rules-cancel-retain" disabled={busy} onClick={cancelRetain}>
            Volver a las reglas
          </button>
        </div>
      </RulesDialog117>
    </div>
  );
}
