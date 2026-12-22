import type { MaterialInput, MaterialRecord, ModelRecord } from './repository';
import type { MergeMaterialsPort117 } from '../ui/mergeMaterialsTypes117';
import type { PresentationBinChangeResult117 } from './materials117';

/** Acceso a la unión de fichas: sólo se entrega a administración conectada con capacidad. */
export interface MaterialMergeAccess117 {
  can: boolean;
  /** Ámbito estable de cuenta y taller para persistir el recibo. */
  scope: string;
  port: MergeMaterialsPort117;
}

export type MaterialPresentationBinAction117 = 'retire' | 'restore';

export type MaterialPresentationBinRequest117 = {
  materialId: string;
  presentationId: string;
  action: MaterialPresentationBinAction117;
  expectedRevision?: number;
  expectedFingerprint?: string;
};

export type MaterialPresentationBinCanonical117 = {
  materialId: string;
  revision: number;
  /** Exacto JSON.stringify(material.presentations) de la ficha guardada. */
  fingerprint: string;
};

/** Consulta al puerto existente: con opId sigue una operación; sin opId, un read por material recupera su pendiente. */
export type MaterialPresentationBinRead117 = {
  materialId: string;
  presentationId?: string;
  action?: MaterialPresentationBinAction117;
  opId?: string;
  fingerprint?: string;
};

export type MaterialPresentationBinReadResult117 =
  | { status: 'pending'; opId: string; presentationId?: string; action?: MaterialPresentationBinAction117; fingerprint?: string }
  | { status: 'confirmed'; opId?: string; canonical: MaterialPresentationBinCanonical117 }
  | { status: 'rejected'; opId?: string; reason: string; canonical?: MaterialPresentationBinCanonical117 }
  | { status: 'none'; canonical?: MaterialPresentationBinCanonical117 };

export type MaterialPresentationBinPort117 = {
  /** Encola la escritura; opId null significa que el almacén ya tenía el estado pedido. */
  change: (request: MaterialPresentationBinRequest117) => Promise<PresentationBinChangeResult117>;
  /** Reutiliza el lector de store/outbox del shell: con opId informa pending/confirmed/rejected; sin opId busca un pendiente. */
  read?: (query: MaterialPresentationBinRead117) => Promise<MaterialPresentationBinReadResult117>;
  snapshot?: string;
};

/** Jubilación de presentaciones guardadas: sólo existe en la sesión de administración del taller. */
export type MaterialPresentationBinAccess117 = {
  can: boolean;
  scope?: string;
  /** Teléfono sin cuenta: la escritura local ya es canónica y no espera ACK. */
  local?: boolean;
  /** Snapshot canónico/outbox opaco; al cambiar reobserva el opId pendiente. */
  snapshot?: string;
  port?: MaterialPresentationBinPort117;
};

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
  /** Papelera (#555): move a supply to the bin and undo it. */
  bin?: import('./bin555').BinPort555;
  /** Lectura real de existencias/pedidos para las cubetas (F13 v1.18). */
  loadStock?: () => Promise<import('../order/purchaseTypes117').Source541>;
  /** Fotos privadas del taller para la ficha (F13 v1.18). */
  photos?: import('../quote/privatePhotos117').PrivatePhotos117;
  /** Lectura real del catálogo para la hoja «Ramos que lo usan» (#657); sin escritura ni costos. */
  loadModels?: () => Promise<readonly ModelRecord[]>;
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
  /** Opens the sheet «Mover a la papelera» for this supply (#555). */
  toBin?: () => void;
  /** Abre la hoja de lectura «Ramos que lo usan» del insumo guardado (#657). */
  openUsedIn?: () => void;
  done: () => void;
};
