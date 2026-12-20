// Contrato público breve de #609 para la UI del taller. No incluye mapas internos de alias,
// equivalencias ni los campos históricos que conserva el recibo del servidor.

import type { ErrorCode } from '../protocol/types';
import type { Stock541 } from './shelf117';

export const MATERIAL_MERGE_PREVIEW_PATH117 = '/api/v1/material-merges/preview';
export const MATERIAL_MERGE_PATH117 = '/api/v1/material-merges';

export type MaterialMergeEntity117 = 'material' | 'model' | 'setting';
export type MaterialMergeStatus117 = 'applied' | 'duplicate';
export type MaterialMergeErrorReason117 =
  | 'not_admin'
  | 'writer_held'
  | 'invalid_request'
  | 'invalid_name'
  | 'invalid_preview_token'
  | 'material_not_found'
  | 'plan_invalid'
  | 'no_changes'
  | 'epoch_changed'
  | 'stale_preview'
  | 'op_id_mismatch'
  | 'already_reverted'
  | 'receipt_not_found'
  | 'merge_invalid'
  | 'merge_conflict'
  | 'payload_too_large'
  | 'server_error';

export interface MaterialMergePreviewRequest117 {
  sourceId: string;
  targetId: string;
  name?: string;
}

export interface MaterialMergeConfirmRequest117 {
  previewToken: string;
  opId: string;
}

export interface MaterialMergeUndoRequest117 {
  undoOpId: string;
}

export interface MaterialMergeUnitCostPreview117 {
  packagePriceCents: number | null;
  unitsPerPackage: number;
  unit: string;
  unitCostCents: number | null;
  unitCostExact: string | null;
}

export interface MaterialMergePresentationPreview117 {
  id: string;
  label: string;
  unitsPerPackage: number;
  recipeUnit: string;
  packagePriceCents: number | null;
  seasonPriceCents: number | null;
  active: boolean;
  base?: true;
  colorId?: string;
  size?: string;
  binnedAt117?: string;
  previousActive117?: boolean;
  unitCost: MaterialMergeUnitCostPreview117;
}

export interface MaterialMergeMaterialPreview117 {
  id: string;
  revision: number;
  name: string;
  kind: string;
  active: boolean;
  applyFactor: boolean;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents: number | null;
  seasonUntil117: string | null;
  costChecked117: string | null;
  presentations: MaterialMergePresentationPreview117[];
}

export interface MaterialMergeStockKeyPreview117 {
  materialId: string;
  recipeUnit?: string;
  presentationId?: string | null;
  colorId?: string | null;
}

export interface MaterialMergeOriginPreview117 {
  from: MaterialMergeStockKeyPreview117;
  to: MaterialMergeStockKeyPreview117;
}

export interface MaterialMergeRecipeLinePreview117 {
  materialId: string;
  measure: string;
  qty: string;
  alternatives: string[];
  presentationId?: string | null;
  colorId?: string | null;
  note?: string | null;
}

export interface MaterialMergeRewrittenLinePreview117 {
  modelId: string;
  variantId?: string;
  before: MaterialMergeRecipeLinePreview117;
  after: MaterialMergeRecipeLinePreview117;
}

export interface MaterialMergeTouchedModelPreview117 {
  id: string;
  name: string;
  active: boolean;
  archived: boolean;
  rewrittenLines: number;
  variantIds: string[];
}

export interface MaterialMergeStockMovePreview117 {
  index: number;
  timestamp: number;
  total: number;
  fromKey: string;
  toKey: string;
}

export interface MaterialMergeBalancesPreview117 {
  before: Stock541;
  after: Stock541;
  movedCounts: MaterialMergeStockMovePreview117[];
  changed: boolean;
  alreadyMigrated: boolean;
}

export interface MaterialMergeSnapshotsPreview117 {
  quotes: 'unchanged';
  orders: 'unchanged';
  prices: 'unchanged';
  notes: string[];
}

export interface MaterialMergePreviewView117 {
  source: MaterialMergeMaterialPreview117 & {
    resulting: {
      active: false;
      binnedAt117: string;
    };
  };
  target: MaterialMergeMaterialPreview117;
  originMap: MaterialMergeOriginPreview117[];
  rewrittenLines: MaterialMergeRewrittenLinePreview117[];
  touchedModels: MaterialMergeTouchedModelPreview117[];
  touchedModelNames: string[];
  balances: MaterialMergeBalancesPreview117;
  snapshots: MaterialMergeSnapshotsPreview117;
}

export interface MaterialMergePreviewResponse117 {
  previewToken: string;
  preview: MaterialMergePreviewView117;
}

export interface MaterialMergeReceiptChangeSummary117 {
  entity: MaterialMergeEntity117;
  id: string;
  revision: number;
}

export interface MaterialMergeReversalSummary117 {
  opId: string;
  at: string;
}

export interface MaterialMergeReceiptSummary117 {
  opId: string;
  workshop: string;
  epoch: string;
  baseSeq: number;
  at: string;
  changes: MaterialMergeReceiptChangeSummary117[];
  reversal: MaterialMergeReversalSummary117 | null;
  canUndo: boolean;
}

export interface MaterialMergeResultResponse117 {
  status: MaterialMergeStatus117;
  receipt: MaterialMergeReceiptSummary117;
}

export type MaterialMergeListResponse117 = MaterialMergeReceiptSummary117[];

export interface MaterialMergeErrorResponse117 {
  error: ErrorCode;
  message?: string;
  reason?: MaterialMergeErrorReason117;
  diagnostics?: string[];
  epoch?: string;
  restoredAtSeq?: number;
}
