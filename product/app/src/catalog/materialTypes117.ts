import type { MaterialInput, MaterialRecord } from './repository';
import type { MergeMaterialsPort117 } from '../ui/mergeMaterialsTypes117';
import type { PresentationBinChangeResult117 } from './materials117';

/** Acceso a la unión de fichas: sólo se entrega a administración conectada con capacidad. */
export interface MaterialMergeAccess117 {
  can: boolean;
  /** Ámbito estable de cuenta y taller para persistir el recibo. */
  scope: string;
  port: MergeMaterialsPort117;
}

/** One retirement/restore request for a saved presentation of a material. */
export interface MaterialPresentationBinRequest117 {
  materialId: string;
  presentationId: string;
  action: 'retire' | 'restore';
  expectedRevision?: number;
  expectedFingerprint?: string;
}

export interface MaterialPresentationBinPort117 {
  change: (
    request: MaterialPresentationBinRequest117,
  ) => Promise<PresentationBinChangeResult117>;
}

/** Retirement of saved presentations: only present for the current workshop admin session. */
export interface MaterialPresentationBinAccess117 {
  can: boolean;
  scope?: string;
  port?: MaterialPresentationBinPort117;
}

export type MaterialsProps117 = {
  items: readonly MaterialRecord[];
  save: (
    id: string | null,
    input: MaterialInput,
    base?: MaterialInput,
  ) => Promise<void>;
  back: () => void;
  purchase: () => void;
  today: string;
  /** Current `ctx.data.season` of the quote engine; omitted falls back to false. */
  season?: boolean;
  sheet: import('./sheetService117').SheetPort117 | null;
  /** Null para invitados y cuentas sin capacidad: no se muestran acciones de administración. */
  merge?: MaterialMergeAccess117 | null;
  /** Null/omitted hides Retirar on saved presentations; legacy Actual is never retired. */
  presentationBin?: MaterialPresentationBinAccess117 | null;
};

export type MoreProps117 = {
  stock: () => void;
  quotes: () => void;
  pending: () => void;
  admin: boolean;
};

export type MaterialFormProps117 = MaterialsProps117 & {
  original: MaterialRecord | null;
  close: () => void;
  done: () => void;
};
