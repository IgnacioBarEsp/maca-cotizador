// Preferencias de presentación de la Agenda v1.18 (#651, P-134): extiende la misma clave local del taller
// sin romper la API de prefs117. El estilo de teléfono se deriva del estilo de escritorio; no hay segundo almacén.
import { PREFERENCES_KEY } from '../platform/preferences-store';
import { notifyPrefs117 } from './prefs117';

export type AgendaStyle118 = 'corcho' | 'pizarra' | 'kraft' | 'libreta' | 'casillas' | 'foto';
export type AgendaPhoneStyle118 = 'corcho' | 'pizarra' | 'kraft' | 'libreta';
export type PostItChange118 = 'arranca' | 'colorea' | 'encima';

export interface WorkshopStylePrefs118 {
  agendaStyle: AgendaStyle118;
  postItChange: PostItChange118;
}

export interface AgendaStyleOption118 {
  id: AgendaStyle118;
  label: string;
  phone: AgendaPhoneStyle118;
  bigPhoto: boolean;
}

export const AGENDA_STYLES_118: readonly AgendaStyleOption118[] = Object.freeze([
  { id: 'corcho', label: 'Corcho', phone: 'corcho', bigPhoto: false },
  { id: 'pizarra', label: 'Pizarra', phone: 'pizarra', bigPhoto: false },
  { id: 'kraft', label: 'Kraft', phone: 'kraft', bigPhoto: false },
  { id: 'libreta', label: 'Libreta', phone: 'libreta', bigPhoto: false },
  { id: 'casillas', label: 'Casillas', phone: 'libreta', bigPhoto: false },
  { id: 'foto', label: 'Foto', phone: 'libreta', bigPhoto: true },
]);

export const AGENDA_PHONE_STYLE_118: Readonly<Record<AgendaStyle118, AgendaPhoneStyle118>> = Object.freeze({
  corcho: 'corcho',
  pizarra: 'pizarra',
  kraft: 'kraft',
  libreta: 'libreta',
  casillas: 'libreta',
  foto: 'libreta',
});

export const POST_IT_CHANGES_118 = Object.freeze([
  { id: 'arranca', label: 'Se arranca' },
  { id: 'colorea', label: 'Se colorea' },
  { id: 'encima', label: 'Otro encima' },
] as const satisfies readonly { id: PostItChange118; label: string }[]);

export const DEFAULT_WORKSHOP_STYLE_118: WorkshopStylePrefs118 = Object.freeze({
  agendaStyle: 'corcho',
  postItChange: 'arranca',
});

/** Alias semánticos nuevos (`agendaStyle`/`styleAgenda`): nunca letras sueltas ambiguas. */
const SEMANTIC_STYLES_118: Readonly<Record<string, AgendaStyle118>> = Object.freeze({
  corcho: 'corcho', cork: 'corcho',
  pizarra: 'pizarra', slate: 'pizarra',
  kraft: 'kraft',
  libreta: 'libreta', notebook: 'libreta',
  casillas: 'casillas', grid: 'casillas',
  foto: 'foto', photo: 'foto',
});

/** `tarjeta` legado de P-134 (escritorio): A Corcho, B Pizarra, C Kraft, D Libreta, E Casillas, F Foto. */
const DESKTOP_CODE_118: Readonly<Record<string, AgendaStyle118>> = Object.freeze({
  a: 'corcho',
  b: 'pizarra',
  c: 'kraft',
  d: 'libreta',
  e: 'casillas',
  f: 'foto',
});

/** `agtel` legado de P-134 (teléfono): A Libreta, B Corcho, C Pizarra, D Kraft. */
const PHONE_CODE_118: Readonly<Record<string, AgendaStyle118>> = Object.freeze({
  a: 'libreta',
  b: 'corcho',
  c: 'pizarra',
  d: 'kraft',
});

const DESKTOP_CODE_BY_STYLE_118: Readonly<Record<AgendaStyle118, string>> = Object.freeze({
  corcho: 'A', pizarra: 'B', kraft: 'C', libreta: 'D', casillas: 'E', foto: 'F',
});

const PHONE_CODE_BY_STYLE_118: Readonly<Record<AgendaPhoneStyle118, string>> = Object.freeze({
  libreta: 'A', corcho: 'B', pizarra: 'C', kraft: 'D',
});

const CHANGE_ALIASES: Readonly<Record<string, PostItChange118>> = Object.freeze({
  arranca: 'arranca', 'se arranca': 'arranca', a: 'arranca',
  colorea: 'colorea', 'se colorea': 'colorea', b: 'colorea',
  encima: 'encima', 'otro encima': 'encima', c: 'encima',
});

const CHANGE_CODE_BY_ID_118: Readonly<Record<PostItChange118, string>> = Object.freeze({
  arranca: 'A', colorea: 'B', encima: 'C',
});

export interface StyleStorage118 {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function storageOrNull(storage?: StyleStorage118 | null): StyleStorage118 | null {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readRaw(storage: StyleStorage118 | null): Record<string, unknown> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(PREFERENCES_KEY);
    if (raw === null) return {};
    const value = JSON.parse(raw) as unknown;
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function normalizeSemanticStyle(value: unknown): AgendaStyle118 | null {
  if (typeof value !== 'string') return null;
  return SEMANTIC_STYLES_118[value.trim().toLowerCase()] ?? null;
}

function normalizeDesktopStyle(value: unknown): AgendaStyle118 | null {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  return DESKTOP_CODE_118[key] ?? SEMANTIC_STYLES_118[key] ?? null;
}

function normalizePhoneStyle(value: unknown): AgendaStyle118 | null {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  return PHONE_CODE_118[key] ?? SEMANTIC_STYLES_118[key] ?? null;
}

function normalizeChange(value: unknown): PostItChange118 | null {
  if (typeof value !== 'string') return null;
  return CHANGE_ALIASES[value.trim().toLowerCase()] ?? null;
}

/**
 * Lee la preferencia de estilo sobre la misma clave de prefs117; valores ausentes o inválidos caen a Corcho/Se arranca.
 * Prioridad: alias semántico (`agendaStyle`/`styleAgenda`), luego `tarjeta` (código de escritorio P-134),
 * luego `agtel` (código de teléfono P-134) y por último Corcho. Nunca interpreta `tarjeta` con la tabla de `agtel`.
 */
export function readWorkshopStyle118(storage?: StyleStorage118 | null): WorkshopStylePrefs118 {
  const raw = readRaw(storageOrNull(storage));
  const agendaStyle =
    normalizeSemanticStyle(raw.agendaStyle) ??
    normalizeSemanticStyle(raw.styleAgenda) ??
    normalizeDesktopStyle(raw.tarjeta) ??
    normalizePhoneStyle(raw.agtel) ??
    DEFAULT_WORKSHOP_STYLE_118.agendaStyle;
  const postItChange =
    normalizeChange(raw.postItChange) ?? normalizeChange(raw.cambio) ?? DEFAULT_WORKSHOP_STYLE_118.postItChange;
  return { agendaStyle, postItChange };
}

/** Escribe solo las dos claves nuevas fusionando el resto de preferencias; conserva alias y notifica al shell. */
export function saveWorkshopStyle118(
  patch: Partial<WorkshopStylePrefs118>,
  storage?: StyleStorage118 | null,
): WorkshopStylePrefs118 {
  const target = storageOrNull(storage);
  const current = readWorkshopStyle118(storage);
  const next: WorkshopStylePrefs118 = {
    agendaStyle: normalizeSemanticStyle(patch.agendaStyle) ?? current.agendaStyle,
    postItChange: normalizeChange(patch.postItChange) ?? current.postItChange,
  };
  if (!target) return next;
  const raw = readRaw(target);
  const option = agendaStyleOption118(next.agendaStyle);
  try {
    target.setItem(PREFERENCES_KEY, JSON.stringify({
      ...raw,
      agendaStyle: next.agendaStyle,
      postItChange: next.postItChange,
      // Compatibilidad con el borrador P-134: mismos campos y códigos separados de escritorio/teléfono.
      tarjeta: DESKTOP_CODE_BY_STYLE_118[next.agendaStyle],
      agtel: PHONE_CODE_BY_STYLE_118[option.phone],
      cambio: CHANGE_CODE_BY_ID_118[next.postItChange],
    }));
    if (storage === undefined) notifyPrefs117();
  } catch {
    // Sin almacenamiento la pantalla sigue operativa en memoria.
  }
  return next;
}

export function agendaStyleOption118(style: AgendaStyle118 | string | null | undefined): AgendaStyleOption118 {
  const id = normalizeSemanticStyle(style) ?? DEFAULT_WORKSHOP_STYLE_118.agendaStyle;
  return AGENDA_STYLES_118.find((option) => option.id === id) ?? AGENDA_STYLES_118[0]!;
}

export function agendaStyleLabel118(style: AgendaStyle118 | string | null | undefined): string {
  return agendaStyleOption118(style).label;
}

/** El teléfono usa la variante derivada del mismo estilo; Foto conserva Libreta con foto grande. */
export function phoneAgendaStyle118(style: AgendaStyle118 | string | null | undefined): { style: AgendaPhoneStyle118; bigPhoto: boolean } {
  const option = agendaStyleOption118(style);
  return { style: option.phone, bigPhoto: option.bigPhoto };
}

/** En Pizarra el cambio de estado no anima post-it: se borra y reescribe con gis. */
export function postItMechanism118(style: AgendaStyle118 | string | null | undefined, change: PostItChange118): PostItChange118 | 'gis' {
  return agendaStyleOption118(style).id === 'pizarra' ? 'gis' : (normalizeChange(change) ?? DEFAULT_WORKSHOP_STYLE_118.postItChange);
}

type AttrTarget118 = {
  setAttribute?: (name: string, value: string) => unknown;
  removeAttribute?: (name: string) => unknown;
} | null;

export function applyWorkshopStyle118(root: AttrTarget118, prefs: WorkshopStylePrefs118): {
  style: AgendaStyle118;
  phone: AgendaPhoneStyle118;
  bigPhoto: boolean;
  postItChange: PostItChange118;
  changeMechanism: PostItChange118 | 'gis';
} {
  const option = agendaStyleOption118(prefs.agendaStyle);
  const phone = phoneAgendaStyle118(option.id);
  const postItChange = normalizeChange(prefs.postItChange) ?? DEFAULT_WORKSHOP_STYLE_118.postItChange;
  try {
    root?.setAttribute?.('data-agenda-style', option.id);
    root?.setAttribute?.('data-agenda-phone-style', phone.style);
    root?.setAttribute?.('data-agenda-big-photo', phone.bigPhoto ? 'true' : 'false');
    root?.setAttribute?.('data-postit-change', postItChange);
    root?.setAttribute?.('data-postit-mechanism', postItMechanism118(option.id, postItChange));
  } catch {
    // Sin DOM no hay atributos que aplicar.
  }
  return {
    style: option.id,
    phone: phone.style,
    bigPhoto: phone.bigPhoto,
    postItChange,
    changeMechanism: postItMechanism118(option.id, postItChange),
  };
}

export function clearWorkshopStyle118(root: AttrTarget118): void {
  try {
    root?.removeAttribute?.('data-agenda-style');
    root?.removeAttribute?.('data-agenda-phone-style');
    root?.removeAttribute?.('data-agenda-big-photo');
    root?.removeAttribute?.('data-postit-change');
    root?.removeAttribute?.('data-postit-mechanism');
  } catch {
    // Sin DOM no hay nada que limpiar.
  }
}

const STYLE_SKINS: Readonly<Record<AgendaStyle118, string>> = {
  corcho: '--k-ag-bg:#c29466;--k-ag-paper:#fff8df;--k-ag-rule:#8a5d39;--k-ag-ink:#2e2a22;--k-ag-accent:#95652a',
  pizarra: '--k-ag-bg:#27352e;--k-ag-paper:#33423a;--k-ag-rule:#a98258;--k-ag-ink:#f2efe6;--k-ag-accent:#d8d4c8',
  kraft: '--k-ag-bg:#caa877;--k-ag-paper:#fff6e4;--k-ag-rule:#a4452d;--k-ag-ink:#31261b;--k-ag-accent:#a4452d',
  libreta: '--k-ag-bg:#fbf7ee;--k-ag-paper:#fffdf8;--k-ag-rule:#e7a9a0;--k-ag-ink:#183551;--k-ag-accent:#183551',
  casillas: '--k-ag-bg:#f1ebdf;--k-ag-paper:#fffdf8;--k-ag-rule:#b9c6d4;--k-ag-ink:#183551;--k-ag-accent:#3b70b3',
  foto: '--k-ag-bg:#f1ebdf;--k-ag-paper:#fffdf8;--k-ag-rule:#c9bfae;--k-ag-ink:#183551;--k-ag-accent:#805110',
};

/** Piel acotada de Agenda/Avisos: solo consume variables por rol y no cambia acciones ni estados. */
export const workshopStyle118Css = `
${(Object.entries(STYLE_SKINS) as [AgendaStyle118, string][]).map(([id, vars]) => `html[data-agenda-style="${id}"]{${vars}}`).join('\n')}
html[data-agenda-style] .agBoard{--ag-paper:var(--k-ag-paper);--ag-ink:var(--k-ag-ink)}
html[data-agenda-style] .agBoard .agOrder{border-bottom-color:var(--k-ag-rule)}
html[data-agenda-style="pizarra"] .agBoard{background:linear-gradient(180deg,var(--k-ag-bg),#1f2b25);color:var(--k-ag-ink);border-radius:18px;padding:16px 20px}
html[data-agenda-style="pizarra"] body .answer117.book117.orders117 .agBoard :is(.agWho strong,.agWhen,.agPay b,.agGroup,h1){color:var(--k-ag-ink)!important}
html[data-agenda-style="pizarra"] body .answer117.book117.orders117 .agBoard :is(.agWho span,.agAddr,.agFolio,.agState){color:#d8d4c8!important}
html[data-agenda-style] body .answer117.book117.orders117 .agBoard .agDate{background:var(--k-ag-paper)!important;color:var(--k-ag-ink)!important;border-color:var(--k-ag-rule)!important}
html[data-agenda-style="corcho"] .agBoard,html[data-agenda-style="kraft"] .agBoard{background:var(--k-ag-bg);border-radius:18px;padding:16px 20px}
html[data-agenda-style="corcho"] .agBoard .agOrder,html[data-agenda-style="kraft"] .agBoard .agOrder{background:var(--k-ag-paper);border-radius:6px;padding:12px 14px;margin-bottom:8px;border-bottom:0}
html[data-agenda-style="libreta"] .agBoard{background:linear-gradient(90deg,transparent 0 14px,var(--k-ag-rule) 14px 15.5px,transparent 15.5px),repeating-linear-gradient(180deg,transparent 0 27px,var(--k-ag-rule) 27px 28px),var(--k-ag-bg);border-radius:8px;padding:16px 20px 16px 28px}
html[data-agenda-style="casillas"] .agBoard{background:var(--k-ag-bg);border-radius:12px;padding:16px 20px;background-image:linear-gradient(var(--k-ag-rule) 1px,transparent 1px),linear-gradient(90deg,var(--k-ag-rule) 1px,transparent 1px);background-size:22px 22px}
html[data-agenda-style="foto"] .agBoard{background:var(--k-ag-bg);border-radius:12px;padding:16px 20px}
html[data-agenda-style="foto"] .agBoard .agPhoto{width:6rem!important;aspect-ratio:4/5!important;border:4px solid #fffdf8;border-bottom-width:12px;border-radius:2px!important}
@media screen{
/* En Noche los estilos de papel claro conservan tinta oscura; Pizarra mantiene su tinta clara. */
html.night[data-agenda-style]:not([data-agenda-style="pizarra"]) body .answer117.book117.orders117 .agBoard{color:var(--k-ag-ink)!important}
html.night[data-agenda-style]:not([data-agenda-style="pizarra"]) body .answer117.book117.orders117 .agBoard :is(.agWho strong,.agWhen,.agPay b,.agWho span,.agAddr,.agFolio,.agState,.agGroup,h1){color:var(--k-ag-ink)!important}
html.night[data-agenda-style="corcho"] body .answer117.book117.orders117 .agBoard .agOrder,
html.night[data-agenda-style="kraft"] body .answer117.book117.orders117 .agBoard .agOrder{background:var(--k-ag-paper)!important;color:var(--k-ag-ink)!important}
html.night[data-agenda-style] body .answer117.book117.orders117 .agBoard .agDate{background:var(--k-ag-paper)!important;color:var(--k-ag-ink)!important;border-color:var(--k-ag-rule)!important}
}
html.still[data-agenda-style] .agBoard *{animation:none!important;transition:none!important}
`;
