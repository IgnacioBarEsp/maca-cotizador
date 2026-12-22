import type { ClientInput, ClientRecord, QuoteRecord, saveClient } from "../quote/repository";
import type { OrderRecord } from "../order/repository";
import type { ClubPort117 } from "../club/club117";
import type {
  ClientProfileJoinRequest117,
  ClientProfileKeepSeparateRequest117,
  ClientProfileProjectionResponse117,
  ClientProfileReceiptSummary117,
  ClientProfileResultResponse117,
  ClientProfileSplitRequest117,
  ClientProfileUndoRequest117,
} from '../../../shared/src/domain/client-profiles-api117';
import { AVATAR_ACCEPT, AVATAR_ERRORS, isJpegAvatar } from "../order/accountProfile117";
import { visibleText } from "./phone";

export type { ClubPort117 };

/** Límite real del retrato de ficha (12 KiB), menor que el de «Mi cuenta». */
export const CLIENT_PORTRAIT_MAX_BYTES = 12 * 1024;
export const CLIENT_PORTRAIT_ACCEPT = AVATAR_ACCEPT;
export const CLIENT_PORTRAIT_SIZE_ERROR = 'No pude guardar la foto en 12 KB o menos. Prueba con otra.';
export const CLIENT_PORTRAIT_SAVE_STATUS = 'Foto lista. Guarda la ficha para confirmar.';
export const CLIENT_PORTRAIT_REMOVED_STATUS = 'Foto retirada. Guarda la ficha para confirmar.';
export const CLIENT_PORTRAIT_RESTORED_STATUS = 'Foto recuperada. Guarda la ficha para confirmar.';

export type ClientExtras117 = {
  portrait117?: string | null;
  instagramHandle117?: string | null;
};

export type ClientInput117 = ClientInput & ClientExtras117;
export type ClientRecord117 = ClientRecord & ClientExtras117;

/** Lo que se guarda en el registro, también cuando el indicador está apagado. */
export type ClientExtrasStored117 = {
  portrait117: string | null;
  instagramHandle117: string | null;
};

export type PortraitUndo117 = {
  /** Retrato confirmado que se retiró al guardar. */
  photo: string;
  /** Revisión exacta posterior a la retirada: base para devolver la foto sin pisar cambios remotos. */
  base: ClientInput117;
};

export function storedPortrait117(record: unknown): string | null {
  if (typeof record !== 'object' || record === null || !('portrait117' in record)) return null;
  const value = record.portrait117;
  return typeof value === 'string' && value !== '' ? value : null;
}

export function storedInstagram117(record: unknown): string | null {
  if (typeof record !== 'object' || record === null || !('instagramHandle117' in record)) return null;
  const value = record.instagramHandle117;
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

export function clientExtras117(record: unknown): ClientExtrasStored117 {
  return {
    portrait117: storedPortrait117(record),
    instagramHandle117: storedInstagram117(record),
  };
}

/** Solo un JPEG inline de 12 KiB reales o menos puede mostrarse; cualquier otro valor cae a iniciales. */
export function clientPortrait117(record: unknown): string | null {
  const value = storedPortrait117(record);
  return value !== null && isJpegAvatar(value, CLIENT_PORTRAIT_MAX_BYTES) ? value : null;
}

export function portraitProblem117(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (isJpegAvatar(value, CLIENT_PORTRAIT_MAX_BYTES)) return null;
  return value.startsWith('data:image/jpeg;base64,') ? CLIENT_PORTRAIT_SIZE_ERROR : AVATAR_ERRORS.type;
}

const INSTAGRAM_USER = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{1,30}$/;

/** Ya guardado/canónico: sin @, sin enlace, en minúsculas y con la forma válida de usuario. */
export function isCanonicalInstagram117(value: unknown): value is string {
  return typeof value === 'string' && INSTAGRAM_USER.test(value);
}

/** Acepta @usuario, usuario o un enlace de perfil de instagram.com y devuelve el usuario canónico. */
export function canonicalInstagram117(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  let text = visibleText(value).trim();
  if (text === '') return null;
  if (/^https?:\/\//i.test(text) || /^(?:www\.)?instagram\.com(?:\/|$)/i.test(text)) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
      return null;
    }
    if (!/^(?:www\.)?instagram\.com$/i.test(url.hostname)) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length !== 1) return null;
    try {
      text = decodeURIComponent(parts[0] ?? '');
    } catch {
      return null;
    }
  } else {
    text = text.replace(/^@+/, '');
  }
  text = text.replace(/\/+$/, '').trim().toLowerCase();
  return INSTAGRAM_USER.test(text) ? text : null;
}

/** Identificador confirmado de la ficha para abrir Instagram; ausente o no canónico nunca genera destino. */
export function clientInstagram117(record: unknown): string | null {
  const value = storedInstagram117(record);
  return isCanonicalInstagram117(value) ? value : null;
}

export const channels117: Record<ClientInput["channel"], string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  visita: "Mostrador",
  plataforma: "Plataforma",
  otro: "Otro",
  telefono: "Teléfono",
};

export type ClientProfilesScope117 = {
  workshop: string;
  epoch: string;
};

/** #629: journal of exact IDs/revisions only (no names, phones or images). */
export const CLIENT_PROFILES_JOURNAL_KEY117 = 'clientProfiles117Journal';

export type ClientProfilesJournalPending117 = {
  key: string;
  kind: 'join' | 'keep_separate' | 'split' | 'undo';
  opId: string;
  scope: ClientProfilesScope117;
  join?: ClientProfileJoinRequest117;
  keep?: ClientProfileKeepSeparateRequest117;
  split?: ClientProfileSplitRequest117;
  undo?: ClientProfileUndoRequest117;
  targetReceipt?: ClientProfileReceiptSummary117;
  expectedPrimaryId?: string;
  expectedJoinMemberIds?: string[];
  ackReceipt?: ClientProfileReceiptSummary117;
};

export type ClientProfilesJournalUndo117 = {
  key: string;
  action: 'join' | 'keep_separate' | 'split';
  receipt: ClientProfileReceiptSummary117;
  scope: ClientProfilesScope117;
  message: string;
};

export type ClientProfilesJournal117 = {
  pending: ClientProfilesJournalPending117[];
  undo: ClientProfilesJournalUndo117 | null;
};

export type ClientProfilesPort117 = {
  scope: () => ClientProfilesScope117 | null;
  clientProfileProjection: () => Promise<ClientProfileProjectionResponse117>;
  join: (request: ClientProfileJoinRequest117) => Promise<ClientProfileResultResponse117>;
  keepSeparate: (request: ClientProfileKeepSeparateRequest117) => Promise<ClientProfileResultResponse117>;
  split: (request: ClientProfileSplitRequest117) => Promise<ClientProfileResultResponse117>;
  undo: (request: ClientProfileUndoRequest117) => Promise<ClientProfileResultResponse117>;
  /** Paired local store: scoped to live uid + dataScope + workshop + epoch. */
  readClientProfilesJournal?: () => Promise<ClientProfilesJournal117 | null>;
  writeClientProfilesJournal?: (journal: ClientProfilesJournal117 | null) => Promise<void>;
};

export type ClientPort117 = {
  clients: readonly ClientRecord[];
  orders: readonly OrderRecord[];
  /** Payments for order balances in the client profile and list; optional for older callers. */
  payments?: readonly import('../order/payments').Payment[];
  quotes: readonly QuoteRecord[];
  models: readonly { id: string; sizeId: string | null; name: string; price: number }[];
  current: () => boolean;
  /** Papelera (#555): move a client to the bin and undo it. Absent where the bin is not connected. */
  bin?: import('../catalog/bin555').BinPort555;
  paired: () => Promise<import('./listDrafts117').DraftRow117[] | null>;
  save: (
    id: string | null,
    input: ClientInput,
    base?: ClientInput
  ) => ReturnType<typeof saveClient>;
  club?: ClubPort117;
  /** #629: stamps for one merged group (comparison and split confirmation). */
  clubSeals?: (clientIds: readonly string[]) => Promise<number>;
  /** List directory: all groups in one snapshot read; one entry per requested group. */
  clubSealsBatch?: (groups: readonly (readonly string[])[]) => Promise<readonly (number | null)[]>;
  clientProfiles?: ClientProfilesPort117;
};

export type ClientsProps117 = {
  people: ClientPort117;
  pick?: (id: string | null, channel?: ClientPort117['clients'][number]['channel']) => void;
  selectedId?: string | null;
  /** Ficha abierta al entrar sin envolverla en el diálogo de historial (volver desde una cotización). */
  initialClientId?: string | null;
  cancel: () => void;
  start?: (id: string, model?: { id: string; sizeId: string | null }) => void;
  order?: (id: string) => void;
  /** Puerto único de pedidos/cotizaciones de la ficha (#657): el shell enruta sin duplicar escritores. */
  openRecord?: (target: ClientRecordIntent118) => void;
};

export type ClientRecordIntent118 =
  | { kind: 'order'; id: string }
  | { kind: 'quote'; id: string; clientId: string };

/** Intención declarativa de la lista de Clientes hacia la ficha (#657): id, tipo y token, sin consultar el DOM. */
export type ClientProfileIntent118 = {
  token: number;
  clientId: string;
  kind: 'start' | 'contact';
};
