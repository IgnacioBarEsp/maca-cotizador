// #629: contrato público aditivo de lectura y operación de fichas reunidas. No viaja en los
// registros `client` sincronizados (un lector p7 ocultaría la ficha entera ante campos nuevos);
// los recibos sólo llevan IDs, revisiones, acciones y fechas, nunca datos personales ni copias.

import type { ErrorCode } from '../protocol/types';
import type {
  ClientProfileAction117,
  ClientProfileReversalAction117,
} from './client-profiles117';

export const CLIENT_PROFILES_PATH117 = '/api/v1/client-profiles';
export const CLIENT_PROFILES_JOIN_PATH117 = '/api/v1/client-profiles/join';
export const CLIENT_PROFILES_KEEP_SEPARATE_PATH117 = '/api/v1/client-profiles/keep-separate';
export const CLIENT_PROFILES_SPLIT_PATH117 = '/api/v1/client-profiles/split';
export const CLIENT_PROFILES_UNDO_PATH117 = '/api/v1/client-profiles/undo';
export const CLIENT_PROFILES_WRITES_PAUSED_REASON117 = 'client_profiles_writes_paused';

export type ClientProfileStatus117 = 'applied' | 'duplicate';

export type ClientProfileErrorReason117 =
  | 'invalid_request'
  | 'invalid_epoch'
  | 'forbidden'
  | 'session_revoked'
  | 'workshop_mismatch'
  | 'epoch_changed'
  | 'op_id_mismatch'
  | 'already_reverted'
  | 'receipt_not_found'
  | 'client_not_found'
  | 'client_gone'
  | 'client_in_papelera'
  | 'client_anonymized'
  | 'primary_not_canonical'
  | 'not_eligible'
  | 'already_grouped'
  | 'already_separate'
  | 'not_grouped'
  | 'stale_client_revision'
  | 'stale_group_revision'
  | 'stale_separation_revision'
  | 'group_mismatch'
  | 'group_member_unavailable'
  | 'club_changed'
  | 'club_attribution_insufficient'
  | 'stale_revision'
  | typeof CLIENT_PROFILES_WRITES_PAUSED_REASON117
  | 'server_error';

export interface ClientProfilePeerInput117 {
  id: string;
  revision: number;
  groupId: string | null;
  groupRevision: number;
}

/** POST /api/v1/client-profiles/join: par de fichas y revisiones exactas observadas. */
export interface ClientProfileJoinRequest117 {
  opId: string;
  epoch: string;
  primary: ClientProfilePeerInput117;
  member: ClientProfilePeerInput117;
}

/** POST /api/v1/client-profiles/keep-separate: descarta la sugerencia del par. */
export interface ClientProfileKeepSeparateRequest117 {
  opId: string;
  epoch: string;
  primary: ClientProfilePeerInput117;
  member: ClientProfilePeerInput117;
}

export interface ClientProfileMemberRevision117 {
  id: string;
  revision: number;
}

/** POST /api/v1/client-profiles/split: todos los miembros activos y sus revisiones. */
export interface ClientProfileSplitRequest117 {
  opId: string;
  epoch: string;
  groupId: string;
  groupRevision: number;
  members: ClientProfileMemberRevision117[];
}

/** POST /api/v1/client-profiles/undo: revierte una operación exacta ya confirmada. */
export interface ClientProfileUndoRequest117 {
  opId: string;
  undoOpId: string;
  epoch: string;
}

export interface ClientProfileReversalSummary117 {
  opId: string;
  action: ClientProfileReversalAction117;
  at: string;
  by: string;
}

export interface ClientProfileReceiptSummary117 {
  opId: string;
  workshop: string;
  epoch: string;
  action: ClientProfileAction117;
  at: string;
  by: string;
  groupId: string | null;
  groupRevision: number | null;
  primaryId: string | null;
  memberIds: string[];
  pair: [string, string] | null;
  separationReason: string | null;
  reversal: ClientProfileReversalSummary117 | null;
  canUndo: boolean;
}

export interface ClientProfileResultResponse117 {
  status: ClientProfileStatus117;
  receipt: ClientProfileReceiptSummary117;
}

export interface ClientProfileMembershipView117 {
  groupId: string;
  revision: number;
  primaryId: string;
  memberIds: string[];
  active: boolean;
  separationReason: string | null;
}

export interface ClientProfilePriorJoin117 {
  opId: string;
  groupId: string | null;
  primaryId: string | null;
  memberIds: string[];
  at: string;
  by: string;
  reversed: boolean;
}

export interface ClientProfileView117 {
  clientId: string;
  revision: number;
  createdSeq: number;
  primaryId: string;
  sourceMemberIds: string[];
  legacyAliasIds: string[];
  activeMembership: ClientProfileMembershipView117 | null;
  priorJoins: ClientProfilePriorJoin117[];
  separationReason: string | null;
  splitBlockedReason: string | null;
}

export interface ClientProfileSuggestion117 {
  suggestionId: string;
  pair: [string, string];
  primaryId: string;
  memberId: string;
  primaryRevision: number;
  memberRevision: number;
  primaryGroupId: string | null;
  primaryGroupRevision: number;
  memberGroupId: string | null;
  memberGroupRevision: number;
  basis: 'phone' | 'legacy_91' | 'phone+legacy_91';
  canJoin: boolean;
  blockedReason: string | null;
  keptSeparate: boolean;
  separation: ClientProfileKeptSeparation117 | null;
  separationReason: string | null;
}

export interface ClientProfileKeptSeparation117 {
  pair: [string, string];
  pairKey: string;
  active: boolean;
  reason: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ClientProfileProjectionResponse117 {
  workshop: string;
  epoch: string;
  baseSeq: number;
  writable?: boolean;
  profiles: ClientProfileView117[];
  groups: ClientProfileMembershipView117[];
  suggestions: ClientProfileSuggestion117[];
  separations: ClientProfileKeptSeparation117[];
  receipts: ClientProfileReceiptSummary117[];
}

export interface ClientProfileErrorResponse117 {
  error: ErrorCode;
  message?: string;
  reason?: ClientProfileErrorReason117;
  epoch?: string;
  restoredAtSeq?: number;
}
