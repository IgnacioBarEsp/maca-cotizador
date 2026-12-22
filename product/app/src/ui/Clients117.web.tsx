import { Fragment, useEffect, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  channels117,
  clientPortrait117,
  type ClientProfilesJournal117,
  type ClientProfilesJournalPending117,
  type ClientProfilesJournalUndo117,
  type ClientProfilesPort117,
  type ClientProfilesScope117,
  type ClientProfileIntent118,
  type ClientsProps117,
  type PortraitUndo117,
} from '../quote/clientTypes117';
import { searchClients, type ClientRecord } from '../quote/repository';
import type { OrderRecord } from '../order/repository';
import type {
  ClientProfileJoinRequest117,
  ClientProfileProjectionResponse117,
  ClientProfileReceiptSummary117,
  ClientProfileResultResponse117,
  ClientProfileSuggestion117,
} from '../../../shared/src/domain/client-profiles-api117';
import { ClientForm117 } from './ClientForm117.web';
import { ClientProfile117 } from './ClientProfile117.web';
import {
  ClientReunification117,
  type ReunificationCard,
  type ReunificationJoin,
  type ReunificationSplit,
} from './ClientReunification117.web';
import { answerStyle117 } from './answerStyle117';
import { formatMoney } from '../catalog/format';
import { clientStyle117 } from './clientStyle117';
import { clubStyle117 } from './clubStyle117';
import { clientV118Style } from './clientV118Style';
import { clientInitials, clientPaidCents, clientToday, deliveryShort, isLiveOrder, nextLiveOrder, orderDueCents, orderState, sortClientsByName, sortClientsByDelivery } from './clientV118';
import { kitCue, kitHaptic } from '../platform/kitWeb';
import { Reward117 } from './Reward117.web';
import {
  clubPendingNotice117,
  clubSettlementNotice117,
  type ClubAck117,
  type Club117,
  type ClubPort117,
  type ClubTrack117,
  type GiftPickup117,
} from '../club/club117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';
import { registrarFilaGestos118 } from './gestosWeb118';
import { hayDomGestos118 } from './gestosAdaptadores118';
import { crearSpecClientes118 } from './gestosFilas118';
import { useAppLocked117 } from './appLock117';

const clientPortraitStyle117 = `.answer117.people117 .clientForm label{display:flex;flex-direction:column;gap:6px}.answer117.people117 .clientClose{display:inline-grid;place-items:center;width:48px;height:48px;min-width:48px;min-height:48px;padding:0;border:2px solid #895d22;border-radius:50%;background:transparent;color:#183551;font:400 1.7rem/1 Georgia,serif;cursor:pointer}.answer117.people117 .clientPortraitBlock{display:flex;flex-direction:column;gap:8px;min-width:0}.answer117.people117 .clientPortrait{display:flex;align-items:flex-start;gap:12px;min-width:0}.answer117.people117 .clientPortraitPreview{width:64px;height:70px;flex:0 0 64px;padding:0;overflow:hidden}.answer117.people117 .clientPortraitPreview img,.answer117.people117 .clientPortraitPhoto img{display:block;width:100%;height:100%;object-fit:cover}.answer117.people117 .clientPortraitPhoto{flex-basis:64px;width:64px;height:70px;padding:0;overflow:hidden}.answer117.people117 .clientPortraitActions{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}.answer117.people117 .clientPhotoAction,.answer117.people117 .clientPhotoUndo{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:6px 4px;border:0;background:transparent;color:#183551;font:600 .95rem/1.2 "Jakarta600",system-ui,sans-serif;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}.answer117.people117 .clientPhotoAction.danger{color:#a3261b}.answer117.people117 .clientPhotoUndo{border:1px solid #895d22;border-radius:6px;padding-inline:10px}.answer117.people117 .clientPhotoUndo::before{content:"← "}.answer117.people117 .clientPhotoStatus{margin:0;color:#5b6b7c;font-size:.86rem;line-height:1.4}.answer117.people117 .clientPhotoStatus:empty{display:none}.answer117.people117 .fieldError{margin:0;color:#a3261b;font-size:.88rem;line-height:1.4}.answer117.people117 .photoUndoNotice{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-left:5px solid #895d22;background:#fff3d6;color:#183551}.answer117.people117 .photoUndoNotice .link{min-height:48px}.answer117.people117 .srOnly117{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.answer117.people117 .clientForm .clientClose{width:48px;padding:0}`;
const clientProfilesStyle117 = `.answer117.people117 .clientSuggestion{display:flex;align-items:center;width:100%;min-height:48px;padding:8px 0 8px 14px;border:0;border-left:5px solid #895d22;background:transparent;color:#152e52;font:600 .92rem/1.3 "Jakarta600",system-ui,sans-serif;text-align:left;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}.answer117.people117 .clientRowSecondary{padding-left:26px;opacity:.86}.answer117.people117 .clientProfilesStatus{margin:0;color:#40566b;font-size:.9rem;line-height:1.4}.answer117.people117 .clientProfilesStatus:empty{display:none}`;

const RETRY_ACK_MS = 500;

function useWideClients(): boolean {
  const read = (): boolean => {
    try {
      if (typeof window === 'undefined') return false;
      if (typeof window.matchMedia === 'function') return window.matchMedia('(min-width: 1100px)').matches;
      return typeof window.innerWidth === 'number' && window.innerWidth >= 1100;
    } catch {
      return false;
    }
  };
  const [wide, setWide] = useState(read);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let media: MediaQueryList | null = null;
    const sync = (): void => setWide(read());
    try {
      if (typeof window.matchMedia === 'function') {
        media = window.matchMedia('(min-width: 1100px)');
        if (typeof media.addEventListener === 'function') media.addEventListener('change', sync);
        else media.addListener?.(sync);
      }
      window.addEventListener('resize', sync);
    } catch { /* Sin ventana real en pruebas. */ }
    sync();
    return () => {
      try {
        if (media) {
          if (typeof media.removeEventListener === 'function') media.removeEventListener('change', sync);
          else media.removeListener?.(sync);
        }
        window.removeEventListener('resize', sync);
      } catch { /* Sin ventana real en pruebas. */ }
    };
  }, []);
  return wide;
}

function useKit118(): void {
  useEffect(() => {
    try {
      const root = typeof document !== 'undefined' ? document.documentElement : null;
      if (!root?.classList) return;
      root.classList.add?.('kit');
      return () => { root.classList.remove?.('kit'); };
    } catch { /* Sin DOM real. */ }
  }, []);
}
const CLUB_ACK_STATUSES: readonly ClubAck117['status'][] = ['pending', 'acknowledged', 'reconciled', 'rejected', 'conflict', 'stale'];

type ClubNotice117 = { scope: string; clientId: string; opId?: string; text: string; tone: 'info' | 'error' };

function isClubAck117(value: unknown, opId: string): value is ClubAck117 {
  if (value === null || typeof value !== 'object') return false;
  const ack = value as { status?: unknown; opId?: unknown; reason?: unknown };
  if (ack.opId !== opId || typeof ack.status !== 'string') return false;
  if (!CLUB_ACK_STATUSES.includes(ack.status as ClubAck117['status'])) return false;
  return ack.status !== 'rejected' || typeof ack.reason === 'string';
}

function readOnline117(): boolean {
  try {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  } catch {
    return true;
  }
}

const initials = (name: string): string => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  const a = p[0]?.charAt(0) ?? '';
  const b = p.length > 1 ? p[p.length - 1]?.charAt(0) ?? '' : '';
  return (a + b).toLocaleUpperCase('es');
};

// #629: client-profile integration helpers. Local orders/quotes never change owner; these only aggregate and
// correlate projection snapshots so a stale or foreign-session response cannot alter the visible list.
type ProfileScope117 = ClientProfilesScope117;

interface PendingProfileAction117 extends ClientProfilesJournalPending117 {
  restored?: boolean;
}

interface ProfileUndoState117 extends ClientProfilesJournalUndo117 {}

interface ProfileRecovery117 {
  kind: 'read' | 'retry';
  scope: ProfileScope117;
  pendingKey?: string;
  message: string;
}

interface ProfileSplitState117 {
  joinId: string;
  scope: ProfileScope117;
  groupId: string;
  groupRevision: number;
  members: readonly { id: string; revision: number }[];
  expectedPrimaryId: string;
  memberIds: readonly string[];
  snapshotVersion: number;
  view: ReunificationSplit;
}

interface SealState117 {
  status: 'loading' | 'ready' | 'error';
  value: number;
}

function newProfileOpId117(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Fall through to the platform UUID generator.
  }
  return Crypto.randomUUID();
}

function sameScope117(left: ProfileScope117 | null | undefined, right: ProfileScope117 | null | undefined): boolean {
  return Boolean(left && right && left.workshop === right.workshop && left.epoch === right.epoch);
}

function readProfileScope117(port: ClientProfilesPort117 | undefined): ProfileScope117 | null {
  if (!port || typeof port.scope !== 'function') return null;
  try {
    const scope = port.scope();
    if (!scope || typeof scope.workshop !== 'string' || scope.workshop === ''
      || typeof scope.epoch !== 'string' || scope.epoch === '') return null;
    return { workshop: scope.workshop, epoch: scope.epoch };
  } catch {
    return null;
  }
}

function scopeStillLive117(port: ClientProfilesPort117 | undefined, scope: ProfileScope117): boolean {
  return sameScope117(readProfileScope117(port), scope);
}

function sealKey117(ids: readonly string[]): string {
  return [...new Set(ids)].sort().join('\u0002');
}

function cleanReceipt117(receipt: ClientProfileReceiptSummary117): ClientProfileReceiptSummary117 {
  return {
    opId: receipt.opId,
    workshop: receipt.workshop,
    epoch: receipt.epoch,
    action: receipt.action,
    at: receipt.at,
    by: receipt.by,
    groupId: receipt.groupId,
    groupRevision: receipt.groupRevision,
    primaryId: receipt.primaryId,
    memberIds: [...receipt.memberIds],
    pair: receipt.pair ? [receipt.pair[0], receipt.pair[1]] : null,
    separationReason: receipt.separationReason,
    reversal: receipt.reversal ? {
      opId: receipt.reversal.opId,
      action: receipt.reversal.action,
      at: receipt.reversal.at,
      by: receipt.reversal.by,
    } : null,
    canUndo: receipt.canUndo,
  };
}

function cleanPeer117(peer: ClientProfileJoinRequest117['primary']): ClientProfileJoinRequest117['primary'] {
  return { id: peer.id, revision: peer.revision, groupId: peer.groupId, groupRevision: peer.groupRevision };
}

function cleanPending117(pending: PendingProfileAction117): ClientProfilesJournalPending117 {
  const cleaned: ClientProfilesJournalPending117 = {
    key: pending.key,
    kind: pending.kind,
    opId: pending.opId,
    scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
  };
  if (pending.join) {
    cleaned.join = {
      opId: pending.join.opId,
      epoch: pending.join.epoch,
      primary: cleanPeer117(pending.join.primary),
      member: cleanPeer117(pending.join.member),
    };
  }
  if (pending.keep) {
    cleaned.keep = {
      opId: pending.keep.opId,
      epoch: pending.keep.epoch,
      primary: cleanPeer117(pending.keep.primary),
      member: cleanPeer117(pending.keep.member),
    };
  }
  if (pending.split) {
    cleaned.split = {
      opId: pending.split.opId,
      epoch: pending.split.epoch,
      groupId: pending.split.groupId,
      groupRevision: pending.split.groupRevision,
      members: pending.split.members.map((member) => ({ id: member.id, revision: member.revision })),
    };
  }
  if (pending.undo) {
    cleaned.undo = { opId: pending.undo.opId, undoOpId: pending.undo.undoOpId, epoch: pending.undo.epoch };
  }
  if (pending.targetReceipt) cleaned.targetReceipt = cleanReceipt117(pending.targetReceipt);
  if (pending.expectedPrimaryId !== undefined) cleaned.expectedPrimaryId = pending.expectedPrimaryId;
  if (pending.expectedJoinMemberIds) cleaned.expectedJoinMemberIds = [...pending.expectedJoinMemberIds];
  if (pending.ackReceipt) cleaned.ackReceipt = cleanReceipt117(pending.ackReceipt);
  return cleaned;
}

export function aggregateIdsForClient117(
  projection: ClientProfileProjectionResponse117 | null,
  clientId: string,
  liveIds: ReadonlySet<string>,
): string[] {
  const profiles = projection?.profiles ?? [];
  const byId = new Map(profiles.map((profile) => [profile.clientId, profile]));
  const profile = byId.get(clientId);
  if (!profile) return [clientId];
  const ids = new Set<string>([
    clientId,
    profile.clientId,
    profile.primaryId,
    ...profile.sourceMemberIds,
    ...profile.legacyAliasIds,
  ]);
  if (profile.activeMembership) {
    for (const memberId of profile.activeMembership.memberIds) ids.add(memberId);
  }
  for (const id of [...ids]) {
    if (id === clientId || id === profile.primaryId) continue;
    const other = byId.get(id);
    if (other && other.primaryId !== profile.primaryId) {
      // After a split, historical group members are not part of this live profile anymore.
      ids.delete(id);
    } else if (!other && !liveIds.has(id) && profile.activeMembership === null) {
      // Historical alias IDs that are not a live client remain part of the history aggregate.
      continue;
    }
  }
  return [...ids].sort();
}

function profileCanonicalId117(
  projection: ClientProfileProjectionResponse117 | null,
  clientsById: ReadonlyMap<string, ClientRecord>,
  clientId: string,
): string {
  const profile = projection?.profiles.find((entry) => entry.clientId === clientId);
  if (!profile) return clientId;
  if (profile.primaryId === clientId) return clientId;
  return clientsById.has(profile.primaryId) ? profile.primaryId : clientId;
}

function splitClubBlockedText117(reason: string | null | undefined): string | null {
  if (!reason) return null;
  if (reason === 'club_attribution_insufficient') {
    return 'No se puede separar: los sellos del Club no se pueden atribuir con certeza.';
  }
  if (reason === 'server_error') return 'No se puede separar ahora: faltan datos para comprobar el Club.';
  return 'No se puede separar: los sellos del Club no coinciden.';
}

function joinClubBlockedText117(reason: string | null | undefined): string | null {
  if (!reason) return null;
  if (reason === 'club_attribution_insufficient') {
    return 'No se puede reunir: los sellos del Club no se pueden atribuir con certeza.';
  }
  if (reason === 'server_error') return 'No se puede reunir ahora: faltan datos para comprobar el Club.';
  return 'No se puede reunir: los sellos del Club no coinciden.';
}

function profileFailureReason117(error: unknown): string | null {
  if (error === null || typeof error !== 'object') return null;
  const record = error as { reason?: unknown; code?: unknown; error?: unknown };
  if (typeof record.reason === 'string') return record.reason;
  if (typeof record.code === 'string') return record.code;
  if (typeof record.error === 'string') return record.error;
  return null;
}

function profileOfflineError117(error: unknown): boolean {
  if (!readOnline117()) return true;
  if (error === null || typeof error !== 'object') return false;
  const record = error as { name?: unknown; message?: unknown };
  const text = `${typeof record.name === 'string' ? record.name : ''} ${typeof record.message === 'string' ? record.message : ''}`;
  return /NetworkError|AbortError|Failed to fetch|Network request failed|Sin internet|sin conexi[oó]n|offline|network/i.test(text);
}

function profileErrorText117(error: unknown): string {
  const reason = profileFailureReason117(error);
  if (reason === 'club_attribution_insufficient' || reason === 'club_changed') {
    return 'No se puede completar: los sellos del Club no se pueden atribuir con certeza.';
  }
  if (reason === 'forbidden' || reason === 'session_revoked' || reason === 'invalid_epoch' || reason === 'workshop_mismatch') {
    return 'La sesión cambió. Vuelve a abrir Clientes.';
  }
  if (reason === 'stale_client_revision' || reason === 'stale_group_revision' || reason === 'stale_separation_revision'
    || reason === 'stale_revision' || reason === 'group_mismatch' || reason === 'already_grouped'
    || reason === 'already_separate' || reason === 'not_grouped' || reason === 'epoch_changed'
    || reason === 'op_id_mismatch' || reason === 'client_gone' || reason === 'client_not_found'
    || reason === 'client_in_papelera' || reason === 'client_anonymized' || reason === 'primary_not_canonical'
    || reason === 'group_member_unavailable' || reason === 'already_reverted' || reason === 'receipt_not_found') {
    return 'Otra persona cambió las fichas. Se conserva la lista; vuelve a abrirla para revisar.';
  }
  if (profileOfflineError117(error)) return 'Sin conexión · se conserva la lista.';
  return 'No se pudo completar el cambio. Se conserva la lista.';
}

function sameIdList117(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((id, index) => id === right[index]);
}

export function validateProfileResult117(
  pending: PendingProfileAction117,
  result: ClientProfileResultResponse117,
): boolean {
  if (!result || (result.status !== 'applied' && result.status !== 'duplicate')) return false;
  const receipt = result.receipt;
  if (!receipt || typeof receipt !== 'object' || typeof receipt.opId !== 'string' || typeof receipt.action !== 'string') return false;
  if (!pending.scope || pending.scope.workshop === '' || pending.scope.epoch === '') return false;
  if (receipt.workshop !== pending.scope.workshop || receipt.epoch !== pending.scope.epoch) return false;
  if (pending.kind === 'undo') {
    const request = pending.undo;
    const target = pending.targetReceipt;
    if (!request || !target) return false;
    if (request.epoch !== pending.scope.epoch) return false;
    if (target.workshop !== pending.scope.workshop || target.epoch !== pending.scope.epoch) return false;
    const reversal = target.action === 'join' ? 'undo_join' : target.action === 'keep_separate' ? 'undo_keep_separate' : 'undo_split';
    if (receipt.action !== target.action) return false;
    if (receipt.opId !== target.opId) return false;
    if (!receipt.reversal || receipt.reversal.opId !== request.undoOpId || receipt.reversal.action !== reversal) return false;
    if (receipt.groupId !== target.groupId || receipt.groupRevision !== target.groupRevision) return false;
    if (receipt.primaryId !== target.primaryId) return false;
    if (!sameIdList117([...receipt.memberIds].sort(), [...target.memberIds].sort())) return false;
    if (receipt.canUndo !== false) return false;
    return true;
  }
  if (receipt.action !== pending.kind || receipt.opId !== pending.opId) return false;
  if (receipt.reversal !== null) return false;
  if (pending.kind === 'join') {
    const request = pending.join;
    if (!request) return false;
    if (request.epoch !== pending.scope.epoch) return false;
    const expectedGroupId = request.primary.groupId ?? request.member.groupId ?? request.opId;
    const expectedGroupRevision = request.primary.groupId !== null
      ? request.primary.groupRevision + 1
      : request.member.groupId !== null ? request.member.groupRevision + 1 : 1;
    if (receipt.groupId !== expectedGroupId || receipt.groupRevision !== expectedGroupRevision) return false;
    if (receipt.primaryId !== request.primary.id || receipt.pair !== null) return false;
    const expectedMembers = pending.expectedJoinMemberIds && pending.expectedJoinMemberIds.length > 0
      ? [...new Set(pending.expectedJoinMemberIds)].sort()
      : [...new Set([request.primary.id, request.member.id])].sort();
    if (!sameIdList117([...receipt.memberIds].sort(), expectedMembers)) return false;
    return true;
  }
  if (pending.kind === 'keep_separate') {
    const request = pending.keep;
    if (!request) return false;
    if (request.epoch !== pending.scope.epoch) return false;
    if (receipt.groupId !== null || receipt.groupRevision !== null || receipt.primaryId !== request.primary.id) return false;
    if (!receipt.memberIds.includes(request.primary.id) || !receipt.memberIds.includes(request.member.id)) return false;
    if (!receipt.pair || receipt.pair.length !== 2) return false;
    const expectedPair = [request.primary.id, request.member.id].sort();
    if (!sameIdList117([...receipt.pair].sort(), expectedPair)) return false;
    return true;
  }
  const request = pending.split;
  if (!request) return false;
  if (request.epoch !== pending.scope.epoch) return false;
  if (receipt.groupId !== request.groupId || receipt.groupRevision !== request.groupRevision + 1) return false;
  if (receipt.primaryId !== pending.expectedPrimaryId) return false;
  if (receipt.pair !== null) return false;
  return sameIdList117([...receipt.memberIds].sort(), [...request.members.map((member) => member.id)].sort());
}

function samePair117(left: readonly string[] | null | undefined, right: readonly string[] | null | undefined): boolean {
  return Boolean(left && right && left.length === 2 && right.length === 2
    && sameIdList117([...left].sort(), [...right].sort()));
}

function groupMatchesReceipt117(
  projection: ClientProfileProjectionResponse117,
  groupId: string | null,
  groupRevision: number | null,
  primaryId: string | null,
  memberIds: readonly string[],
): boolean {
  if (!projection || typeof projection !== 'object' || !groupId || !Array.isArray(projection.groups)) return false;
  return projection.groups.some((group) => group.active
    && group.groupId === groupId
    && (groupRevision === null || group.revision === groupRevision)
    && (primaryId === null || group.primaryId === primaryId)
    && sameIdList117([...group.memberIds].sort(), [...memberIds].sort()));
}

function activeGroupFor117(projection: ClientProfileProjectionResponse117, groupId: string | null): boolean {
  if (!groupId || !Array.isArray(projection.groups)) return false;
  return projection.groups.some((group) => group.active && group.groupId === groupId);
}

function activeSeparationPair117(projection: ClientProfileProjectionResponse117, pair: readonly string[] | null | undefined): boolean {
  if (!pair || !Array.isArray(projection.separations)) return false;
  return projection.separations.some((separation) => separation.active && samePair117(separation.pair, pair));
}

function projectionReceipt117(
  projection: ClientProfileProjectionResponse117,
  opId: string,
  action: string,
): ClientProfileReceiptSummary117 | null {
  if (!projection || !Array.isArray(projection.receipts)) return null;
  return projection.receipts.find((receipt) => receipt.opId === opId && receipt.action === action) ?? null;
}

/** #629: the canonical projection must prove the acknowledged receipt before showing completed/history/focus. */
export function projectionMatchesProfileResult117(
  pending: PendingProfileAction117,
  receipt: ClientProfileReceiptSummary117,
  projection: ClientProfileProjectionResponse117 | null,
): boolean {
  if (!projection || !receipt) return false;
  if (projection.workshop !== pending.scope.workshop || projection.epoch !== pending.scope.epoch) return false;
  if (receipt.workshop !== projection.workshop || receipt.epoch !== projection.epoch) return false;
  const target = pending.kind === 'undo' ? pending.targetReceipt : undefined;
  const expectedAction = pending.kind === 'undo' ? target?.action : pending.kind;
  if (!expectedAction) return false;
  const projected = projectionReceipt117(projection, pending.kind === 'undo' ? (target?.opId ?? '') : pending.opId, expectedAction);
  if (!projected) return false;
  if (!validateProfileResult117(pending, { status: 'duplicate', receipt: projected })) return false;
  if (pending.kind === 'join') {
    return groupMatchesReceipt117(projection, receipt.groupId, receipt.groupRevision, receipt.primaryId, receipt.memberIds);
  }
  if (pending.kind === 'keep_separate') {
    return activeSeparationPair117(projection, receipt.pair);
  }
  if (pending.kind === 'split') {
    if (activeGroupFor117(projection, receipt.groupId)) return false;
    if (Array.isArray(projection.profiles)) {
      for (const id of receipt.memberIds) {
        const profile = projection.profiles.find((entry) => entry.clientId === id);
        if (profile?.activeMembership?.active) return false;
      }
    }
    return true;
  }
  if (!target) return false;
  if (target.action === 'join') return !activeGroupFor117(projection, target.groupId);
  if (target.action === 'keep_separate') return !activeSeparationPair117(projection, target.pair);
  return groupMatchesReceipt117(projection, target.groupId, null, target.primaryId, target.memberIds);
}

export function projectionMatchesUndoReceipt117(
  action: 'join' | 'keep_separate' | 'split',
  receipt: ClientProfileReceiptSummary117,
  projection: ClientProfileProjectionResponse117 | null,
): boolean {
  if (!projection) return false;
  if (projection.workshop !== receipt.workshop || projection.epoch !== receipt.epoch) return false;
  const projected = projectionReceipt117(projection, receipt.opId, action);
  if (!projected || projected.reversal !== null) return false;
  if (projected.workshop !== projection.workshop || projected.epoch !== projection.epoch) return false;
  if (action === 'join') {
    return groupMatchesReceipt117(projection, receipt.groupId, receipt.groupRevision, receipt.primaryId, receipt.memberIds);
  }
  if (action === 'keep_separate') return activeSeparationPair117(projection, receipt.pair);
  return !activeGroupFor117(projection, receipt.groupId);
}

function reviewedMembershipIds117(
  projection: ClientProfileProjectionResponse117 | null,
  clientId: string,
  groupId: string | null,
): string[] {
  const ids = new Set<string>();
  if (projection?.groups && groupId !== null) {
    for (const group of projection.groups) {
      if (!group.active || group.groupId !== groupId) continue;
      if (!group.memberIds.includes(clientId) && group.primaryId !== clientId) continue;
      ids.add(group.primaryId);
      for (const memberId of group.memberIds) ids.add(memberId);
    }
  }
  if (ids.size === 0) {
    ids.add(clientId);
    const profile = projection?.profiles?.find((entry) => entry.clientId === clientId || entry.primaryId === clientId);
    if (profile?.primaryId) ids.add(profile.primaryId);
  }
  return [...ids].sort();
}

function formatHistoryWhen117(at: string): string {
  return typeof at === 'string' && at.length >= 10 ? at.slice(0, 10) : at;
}

function clientProfileCard117(
  record: ClientRecord,
  aggregateIds: readonly string[],
  orders: ClientsProps117['people']['orders'],
  quotes: ClientsProps117['people']['quotes'],
  seals: number,
): ReunificationCard {
  const ids = new Set([record.id, ...aggregateIds]);
  const ownOrders = orders.filter((order) => order.clientId !== null && ids.has(order.clientId) && !order.practice);
  const ownQuotes = quotes.filter((quote) => quote.clientId !== null && ids.has(quote.clientId));
  return {
    profile: {
      id: record.id,
      name: record.name,
      phone: record.phone ?? 'Sin teléfono',
      channel: channels117[record.channel],
      notes: record.notes,
    },
    counts: {
      orders: ownOrders.length,
      quotes: ownQuotes.length,
      seals,
      folios: ownOrders.map((order) => order.folio),
    },
  };
}

interface ProfileJoinDetails117 {
  opId: string;
  groupId: string;
  primaryId: string;
  memberIds: readonly string[];
  at: string;
  by: string;
}

function profileJoinSources117(projection: ClientProfileProjectionResponse117 | null): ProfileJoinDetails117[] {
  if (!projection) return [];
  const fromReceipts = (projection.receipts ?? [])
    .filter((receipt) => receipt.action === 'join' && receipt.reversal?.action !== 'undo_join')
    .map((receipt) => ({
      opId: receipt.opId,
      groupId: receipt.groupId ?? receipt.opId,
      primaryId: receipt.primaryId ?? '',
      memberIds: [...receipt.memberIds],
      at: receipt.at,
      by: receipt.by,
    }))
    .filter((entry) => entry.primaryId !== '' && entry.memberIds.length > 0);
  if (fromReceipts.length > 0) return fromReceipts;
  const seen = new Set<string>();
  const fallback: ProfileJoinDetails117[] = [];
  for (const profile of projection.profiles ?? []) {
    for (const join of profile.priorJoins ?? []) {
      if (join.reversed || seen.has(join.opId) || !join.primaryId || join.memberIds.length === 0) continue;
      seen.add(join.opId);
      fallback.push({
        opId: join.opId,
        groupId: join.groupId ?? join.opId,
        primaryId: join.primaryId,
        memberIds: [...join.memberIds],
        at: join.at,
        by: join.by,
      });
    }
  }
  return fallback;
}

function buildReunificationHistory117(
  projection: ClientProfileProjectionResponse117 | null,
  clientsById: ReadonlyMap<string, ClientRecord>,
): ReunificationJoin[] {
  if (!projection) return [];
  const profilesByClientId = new Map((projection.profiles ?? []).map((profile) => [profile.clientId, profile]));
  const groups = projection.groups ?? [];
  const splits = (projection.receipts ?? [])
    .filter((receipt) => receipt.action === 'split' && receipt.reversal === null && receipt.groupId !== null);
  const sources = [...profileJoinSources117(projection)].sort((left, right) => (
    right.at.localeCompare(left.at) || right.opId.localeCompare(left.opId)
  ));
  return sources.map((join) => {
    const memberIds = [...join.memberIds].sort();
    const titleIds = [join.primaryId, ...memberIds.filter((id) => id !== join.primaryId)];
    const names = titleIds.map((id) => clientsById.get(id)?.name).filter((name): name is string => Boolean(name));
    const split = [...splits]
      .filter((receipt) => receipt.groupId === join.groupId
        && receipt.primaryId === join.primaryId
        && sameIdList117([...receipt.memberIds].sort(), memberIds)
        && receipt.at >= join.at)
      .sort((left, right) => right.at.localeCompare(left.at) || right.opId.localeCompare(left.opId))[0] ?? null;
    const activeGroup = groups.find((group) => group.active
      && group.groupId === join.groupId
      && group.primaryId === join.primaryId
      && sameIdList117([...group.memberIds].sort(), memberIds)) ?? null;
    const primaryProfile = profilesByClientId.get(join.primaryId);
    const blockReason = activeGroup
      ? primaryProfile?.splitBlockedReason ?? profilesByClientId.get(activeGroup.primaryId)?.splitBlockedReason ?? null
      : null;
    const blockedReason = activeGroup && !split ? splitClubBlockedText117(blockReason) : null;
    const allMembersPresent = memberIds.every((id) => profilesByClientId.has(id));
    const canSplit = Boolean(activeGroup) && !split && !blockReason && allMembersPresent;
    const second = memberIds.find((id) => id !== join.primaryId) ?? '';
    return {
      id: join.opId,
      title: names.length > 0 ? names.join(' · ') : join.primaryId,
      by: join.by,
      at: formatHistoryWhen117(join.at),
      keep: join.primaryId,
      second,
      memberIds,
      canSplit,
      ...(blockedReason ? { blockedReason } : {}),
      split: split ? { by: split.by, at: formatHistoryWhen117(split.at) } : null,
    };
  });
}

export function Clients117(props: ClientsProps117) {
  const picker = typeof props.pick === 'function';
  const history = !picker && props.selectedId != null;
  const wide = useWideClients();
  useKit118();
  const appLocked = useAppLocked117();
  const [profileIntent, setProfileIntent] = useState<ClientProfileIntent118 | null>(null);
  const profileIntentSeqRef = useRef(0);
  const appLockedRef = useRef(appLocked);
  appLockedRef.current = appLocked;
  const [mode, setMode] = useState<'list' | 'profile' | 'form' | 'reward' | 'compare'>(
    (props.initialClientId || props.selectedId) && !picker ? 'profile' : 'list',
  );
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(props.initialClientId ?? props.selectedId ?? null);
  const [listStuck, setListStuck] = useState(false);
  const [listClubState, setListClubState] = useState<{ key: string; counts: Record<string, number> }>({ key: '', counts: {} });
  const listSealReqRef = useRef(0);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const listScrollTopRef = useRef(0);
  const [ed, setEd] = useState<ClientRecord | null>(null);
  const [seed, setSeed] = useState('');
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');
  const [photoUndo, setPhotoUndo] = useState<{ id: string; undo: PortraitUndo117 } | null>(null);
  const [headingFocusId, setHeadingFocusId] = useState<string | null>(null);
  const dlg = useRef<HTMLDialogElement | null>(null);
  const formCloseRef = useRef<(() => void) | null>(null);
  // Club Florece (#566): the garden of the open profile, reloaded when the orders or this browser's redemptions change.
  const clubPort: ClubPort117 | undefined = props.people.club;
  const clubRef = useRef(clubPort);
  clubRef.current = clubPort;
  const [club, setClub] = useState<Club117 | null>(null);
  const [clubState, setClubState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [clubTick, setClubTick] = useState(0);
  const [clubBusy, setClubBusy] = useState(false);
  const [clubHeld, setClubHeld] = useState(false);
  const [clubStatus, setClubStatus] = useState<ClubNotice117 | null>(null);
  const [clubTrack, setClubTrack] = useState<ClubTrack117 | null>(null);
  const [online, setOnline] = useState(readOnline117);
  const trackRef = useRef<ClubTrack117 | null>(null);
  const actionBusyRef = useRef(false);
  const clubHeldRef = useRef(false);
  // #629: projected reunification state; local clients/orders/quotes are never rewritten or reassigned.
  const profilePort = props.people.clientProfiles;
  const profilePortRef = useRef(profilePort);
  profilePortRef.current = profilePort;
  const peopleRef = useRef(props.people);
  peopleRef.current = props.people;
  const [projection, setProjection] = useState<ClientProfileProjectionResponse117 | null>(null);
  const projectionRef = useRef<ClientProfileProjectionResponse117 | null>(null);
  const [projectionNotice, setProjectionNotice] = useState('');
  const [reunionNotice, setReunionNotice] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const profileBusyRef = useRef(false);
  const [compareSuggestion, setCompareSuggestion] = useState<ClientProfileSuggestion117 | null>(null);
  const [profileUndo, setProfileUndo] = useState<ProfileUndoState117 | null>(null);
  const profileUndoRef = useRef<ProfileUndoState117 | null>(null);
  const [profileSplit, setProfileSplit] = useState<ProfileSplitState117 | null>(null);
  const [profileRecovery, setProfileRecovery] = useState<ProfileRecovery117 | null>(null);
  const profileRecoveryRef = useRef<ProfileRecovery117 | null>(null);
  profileRecoveryRef.current = profileRecovery;
  const restoredUndoRef = useRef<ProfileUndoState117 | null>(null);
  const profileAliveRef = useRef(true);
  const profileGenerationRef = useRef(0);
  const projectionSeqRef = useRef(0);
  const projectionFailedRef = useRef(false);
  const pendingProfileRef = useRef(new Map<string, PendingProfileAction117>());
  const sealCacheRef = useRef(new Map<string, SealState117>());
  const sealPendingRef = useRef(new Map<string, Promise<number | null>>());
  const [, setSealVersion] = useState(0);
  const sealSnapshotVersionRef = useRef(0);
  const sealInputsRef = useRef<{
    clients: unknown;
    orders: unknown;
    quotes: unknown;
    clubSeals: unknown;
    club: unknown;
  } | null>(null);
  const suggestionRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const compareOpenerRef = useRef<{ suggestionId: string } | null>(null);
  const pendingCompareFocusRef = useRef<{ suggestionId: string; reveal?: boolean } | null>(null);
  const clubReloadVersionRef = useRef(0);
  const clubLoadSeqRef = useRef(0);
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const portScope = clubPort?.scope;
  const clubScopeRef = useRef(portScope ?? '');
  if (portScope !== undefined) clubScopeRef.current = portScope;
  else if (clubScopeRef.current === '' && club?.scope) clubScopeRef.current = club.scope;
  const clubScope = clubScopeRef.current;
  const previousScopeRef = useRef<string | null>(null);
  const hasClub = clubPort !== undefined;
  const bin = useBinMove555(props.people.bin);
  const updateProfileUndo117 = (next: ProfileUndoState117 | null): void => {
    profileUndoRef.current = next;
    setProfileUndo(next);
  };
  const updateProfileRecovery117 = (next: ProfileRecovery117 | null): void => {
    profileRecoveryRef.current = next;
    setProfileRecovery(next);
  };
  const sealApi = props.people as typeof props.people & { clubSeals?: unknown };
  if (sealInputsRef.current === null
    || sealInputsRef.current.clients !== props.people.clients
    || sealInputsRef.current.orders !== props.people.orders
    || sealInputsRef.current.quotes !== props.people.quotes
    || sealInputsRef.current.clubSeals !== sealApi.clubSeals
    || sealInputsRef.current.club !== props.people.club) {
    sealInputsRef.current = {
      clients: props.people.clients,
      orders: props.people.orders,
      quotes: props.people.quotes,
      clubSeals: sealApi.clubSeals,
      club: props.people.club,
    };
    if (sealSnapshotVersionRef.current > 0) {
      sealCacheRef.current.clear();
      sealPendingRef.current.clear();
    }
    sealSnapshotVersionRef.current += 1;
  }
  const updateTrack = (next: ClubTrack117 | null): void => {
    trackRef.current = next;
    setClubTrack(next);
  };
  // Keep Club actions locked until the canonical garden/gift of the settled op has been read back.
  const holdClubReload = (): number => {
    const version = ++clubReloadVersionRef.current;
    clubHeldRef.current = true;
    setClubHeld(true);
    return version;
  };
  const releaseClubReload = (version: number): void => {
    if (!clubHeldRef.current || clubReloadVersionRef.current !== version) return;
    clubHeldRef.current = false;
    setClubHeld(false);
  };
  const clearClubHold = (): void => {
    if (!clubHeldRef.current) return;
    clubReloadVersionRef.current += 1;
    clubHeldRef.current = false;
    setClubHeld(false);
  };

  useEffect(() => { setLive(props.people.current()); }, [props.people, props.people.clients]);

  useEffect(() => {
    const update = (): void => setOnline(readOnline117());
    update();
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    profileAliveRef.current = true;
    return () => {
      profileAliveRef.current = false;
      profileGenerationRef.current += 1;
    };
  }, []);

  async function loadSeals117(
    ids: readonly string[],
    generation: number,
    representativeId?: string,
    force = false,
  ): Promise<number | null> {
    if (ids.length === 0) return 0;
    const snapshotVersion = sealSnapshotVersionRef.current;
    const key = `${snapshotVersion}|${sealKey117(ids)}`;
    const cached = sealCacheRef.current.get(key);
    if (!force && cached?.status === 'ready') return cached.value;
    if (!force && cached?.status === 'error') return null;
    const existing = sealPendingRef.current.get(key);
    if (existing) return existing;
    const port = profilePortRef.current;
    const people = peopleRef.current as typeof peopleRef.current & {
      clubSeals?: (clientIds: readonly string[]) => Promise<number>;
    };
    const provided = typeof people.clubSeals === 'function' || Boolean(people.club);
    if (!port && provided) return null;
    sealCacheRef.current.set(key, { status: 'loading', value: 0 });
    setSealVersion((version) => version + 1);
    const task = (async () => {
      let value: number | null = provided ? null : 0;
      try {
        if (typeof people.clubSeals === 'function') {
          value = await people.clubSeals([...ids]);
        } else if (people.club) {
          value = (await people.club.load(representativeId ?? ids[0] ?? '')).count;
        }
      } catch {
        value = null;
      }
      const clean = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
      if (profileAliveRef.current && generation === profileGenerationRef.current
        && profilePortRef.current === port && snapshotVersion === sealSnapshotVersionRef.current) {
        sealCacheRef.current.set(key, clean === null ? { status: 'error', value: 0 } : { status: 'ready', value: clean });
        setSealVersion((version) => version + 1);
      }
      return clean;
    })();
    sealPendingRef.current.set(key, task);
    void task.then(() => {
      if (sealPendingRef.current.get(key) === task) sealPendingRef.current.delete(key);
    });
    return task;
  }

  async function loadProjection117(targetPort: ClientProfilesPort117, generation: number): Promise<ClientProfileProjectionResponse117 | null> {
    if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== targetPort) return null;
    if (!readOnline117()) {
      projectionFailedRef.current = true;
      setProjectionNotice('Sin conexión · se conserva la lista.');
      return null;
    }
    const seq = ++projectionSeqRef.current;
    try {
      const result = await targetPort.clientProfileProjection();
      if (!profileAliveRef.current || generation !== profileGenerationRef.current
        || profilePortRef.current !== targetPort || seq !== projectionSeqRef.current) return null;
      const scope = readProfileScope117(targetPort);
      if (!scope || scope.workshop !== result.workshop || scope.epoch !== result.epoch) return null;
      projectionRef.current = result;
      projectionFailedRef.current = false;
      setProjection(result);
      setProjectionNotice('');
      return result;
    } catch (error) {
      if (!profileAliveRef.current || generation !== profileGenerationRef.current
        || profilePortRef.current !== targetPort || seq !== projectionSeqRef.current) return null;
      projectionFailedRef.current = true;
      // Keep the existing list/projection; only a short state explains why reunification data is stale.
      setProjectionNotice(profileOfflineError117(error)
        ? 'Sin conexión · se conserva la lista.'
        : 'No se pudieron leer las fichas reunidas; se conserva la lista.');
      return null;
    }
  }

  useEffect(() => {
    profileGenerationRef.current += 1;
    profileBusyRef.current = false;
    setProfileBusy(false);
    pendingProfileRef.current.clear();
    sealCacheRef.current.clear();
    sealPendingRef.current.clear();
    projectionSeqRef.current += 1;
    projectionFailedRef.current = false;
    projectionRef.current = null;
    setProjection(null);
    setProjectionNotice('');
    setReunionNotice('');
    setCompareSuggestion(null);
    profileUndoRef.current = null;
    setProfileUndo(null);
    restoredUndoRef.current = null;
    setProfileSplit(null);
    updateProfileRecovery117(null);
    setSealVersion((version) => version + 1);
    setMode((current) => (current === 'compare' ? 'list' : current));
  }, [profilePort]);

  useEffect(() => {
    if (!profilePort) return;
    const generation = profileGenerationRef.current;
    let cancelled = false;
    const loadJournal = async (): Promise<void> => {
      const read = profilePort.readClientProfilesJournal;
      if (typeof read !== 'function') return;
      try {
        const saved = await read.call(profilePort);
        if (cancelled || !profileAliveRef.current || generation !== profileGenerationRef.current
          || profilePortRef.current !== profilePort || !saved) return;
        const liveScope = readProfileScope117(profilePort);
        let restored = false;
        if (Array.isArray(saved.pending)) {
          for (const entry of saved.pending) {
            if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string' || typeof entry.opId !== 'string') continue;
            if (!entry.scope || typeof entry.scope.workshop !== 'string' || typeof entry.scope.epoch !== 'string') continue;
            if (liveScope && !sameScope117(liveScope, entry.scope)) continue;
            pendingProfileRef.current.set(entry.key, {
              ...entry,
              scope: { workshop: entry.scope.workshop, epoch: entry.scope.epoch },
              restored: true,
            });
            restored = true;
          }
        }
        if (saved.undo && typeof saved.undo === 'object' && typeof saved.undo.key === 'string'
          && saved.undo.scope && typeof saved.undo.scope.workshop === 'string' && typeof saved.undo.scope.epoch === 'string'
          && (!liveScope || sameScope117(liveScope, saved.undo.scope))) {
          restoredUndoRef.current = {
            key: saved.undo.key,
            action: saved.undo.action,
            receipt: saved.undo.receipt,
            scope: { workshop: saved.undo.scope.workshop, epoch: saved.undo.scope.epoch },
            message: saved.undo.message,
          };
          restored = true;
        }
        if (restored && projectionRef.current) {
          reconcileRestoredProfile117(profilePort, generation, projectionRef.current);
        } else if (restored && (!readOnline117() || projectionFailedRef.current)) {
          const restoredPending = [...pendingProfileRef.current.values()].find((entry) => entry.restored);
          if (restoredPending?.ackReceipt) {
            updateProfileRecovery117({
              kind: 'read',
              scope: { workshop: restoredPending.scope.workshop, epoch: restoredPending.scope.epoch },
              pendingKey: restoredPending.key,
              message: 'No se pudo confirmar el cambio.',
            });
          } else if (restoredUndoRef.current) {
            updateProfileRecovery117({
              kind: 'read',
              scope: { workshop: restoredUndoRef.current.scope.workshop, epoch: restoredUndoRef.current.scope.epoch },
              message: 'No se pudo confirmar el cambio.',
            });
          } else if (restoredPending) {
            updateProfileRecovery117({
              kind: 'retry',
              scope: { workshop: restoredPending.scope.workshop, epoch: restoredPending.scope.epoch },
              pendingKey: restoredPending.key,
              message: 'No se confirmó el cambio.',
            });
          }
        }
      } catch {
        // A broken journal is ignored; read-only projection still loads.
      }
    };
    void loadJournal();
    return () => { cancelled = true; };
  }, [profilePort]);

  useEffect(() => {
    if (!profilePort) return;
    const generation = profileGenerationRef.current;
    if (!online) {
      projectionFailedRef.current = true;
      setProjectionNotice('Sin conexión · se conserva la lista.');
      if (restoredUndoRef.current || [...pendingProfileRef.current.values()].some((entry) => entry.ackReceipt)) {
        const scope = restoredUndoRef.current?.scope ?? readProfileScope117(profilePort) ?? undefined;
        if (scope) updateProfileRecovery117({ kind: 'read', scope, message: 'No se pudo confirmar el cambio.' });
      }
      return;
    }
    void (async () => {
      const result = await loadProjection117(profilePort, generation);
      if (result && profileAliveRef.current && generation === profileGenerationRef.current && profilePortRef.current === profilePort) {
        reconcileRestoredProfile117(profilePort, generation, result);
      } else if (!result && profileAliveRef.current && generation === profileGenerationRef.current && profilePortRef.current === profilePort) {
        const restoredPending = [...pendingProfileRef.current.values()].find((entry) => entry.restored);
        if (restoredPending?.ackReceipt) {
          updateProfileRecovery117({
            kind: 'read',
            scope: { workshop: restoredPending.scope.workshop, epoch: restoredPending.scope.epoch },
            pendingKey: restoredPending.key,
            message: 'No se pudo confirmar el cambio.',
          });
        } else if (restoredUndoRef.current) {
          updateProfileRecovery117({
            kind: 'read',
            scope: { workshop: restoredUndoRef.current.scope.workshop, epoch: restoredUndoRef.current.scope.epoch },
            message: 'No se pudo confirmar el cambio.',
          });
        } else if (restoredPending) {
          updateProfileRecovery117({
            kind: 'retry',
            scope: { workshop: restoredPending.scope.workshop, epoch: restoredPending.scope.epoch },
            pendingKey: restoredPending.key,
            message: 'No se confirmó el cambio.',
          });
        }
      }
    })();
  }, [profilePort, online]);

  useEffect(() => {
    if (!compareSuggestion || !projection || !profilePort) return;
    const generation = profileGenerationRef.current;
    const clients = new Map(peopleRef.current.clients.map((client) => [client.id, client]));
    const liveIds = new Set(clients.keys());
    const primaryIds = aggregateIdsForClient117(projection, compareSuggestion.primaryId, liveIds);
    const memberIds = aggregateIdsForClient117(projection, compareSuggestion.memberId, liveIds);
    void loadSeals117(primaryIds, generation, compareSuggestion.primaryId);
    void loadSeals117(memberIds, generation, compareSuggestion.memberId);
  }, [
    compareSuggestion,
    projection,
    profilePort,
    props.people.clients,
    props.people.orders,
    props.people.quotes,
  ]);

  useEffect(() => {
    if (!profileSplit) return;
    if (profileSplit.snapshotVersion !== sealSnapshotVersionRef.current) {
      setProfileSplit(null);
      setReunionNotice('Los sellos cambiaron. Vuelve a abrir Separar fichas.');
    }
  }, [profileSplit, props.people.clients, props.people.orders, props.people.quotes]);

  function sendPendingProfile117(port: ClientProfilesPort117, pending: PendingProfileAction117): Promise<ClientProfileResultResponse117> {
    if (pending.kind === 'join' && pending.join) return port.join(pending.join);
    if (pending.kind === 'keep_separate' && pending.keep) return port.keepSeparate(pending.keep);
    if (pending.kind === 'split' && pending.split) return port.split(pending.split);
    if (pending.kind === 'undo' && pending.undo) return port.undo(pending.undo);
    return Promise.reject(new Error('No se pudo completar el cambio. Se conserva la lista.'));
  }

  async function persistProfileJournal117(port: ClientProfilesPort117): Promise<boolean> {
    const write = port.writeClientProfilesJournal;
    if (typeof write !== 'function') return true;
    const pending = [...pendingProfileRef.current.values()].map(cleanPending117);
    const undoRaw = profileUndoRef.current;
    const undo: ClientProfilesJournalUndo117 | null = undoRaw ? {
      key: undoRaw.key,
      action: undoRaw.action,
      receipt: cleanReceipt117(undoRaw.receipt),
      scope: { workshop: undoRaw.scope.workshop, epoch: undoRaw.scope.epoch },
      message: undoRaw.message,
    } : null;
    const journal: ClientProfilesJournal117 | null = pending.length > 0 || undo !== null ? { pending, undo } : null;
    try {
      await write.call(port, journal);
      return true;
    } catch {
      // Do not send an untracked new operation when the local journal cannot be saved safely.
      return false;
    }
  }

  function applyProfileNavigation117(pending: PendingProfileAction117): void {
    if (pending.kind === 'join' && pending.join) {
      setCompareSuggestion(null);
      setReunionNotice('');
      setSel(pending.join.primary.id);
      setMode('profile');
    } else if (pending.kind === 'keep_separate') {
      setCompareSuggestion(null);
      setReunionNotice('');
      setSel(null);
      setMode('list');
    } else if (pending.kind === 'split') {
      setProfileSplit(null);
      setReunionNotice('');
    } else if (pending.kind === 'undo') {
      setReunionNotice('');
    }
  }

  function staleProfileNotice117(): string {
    return 'Otra persona cambió las fichas. Se conserva la lista; vuelve a abrirla para revisar.';
  }

  function dropStalePending117(pending: PendingProfileAction117, port: ClientProfilesPort117): void {
    pendingProfileRef.current.delete(pending.key);
    updateProfileRecovery117(null);
    updateProfileUndo117(null);
    setProfileSplit(null);
    setCompareSuggestion(null);
    setReunionNotice(staleProfileNotice117());
    setMode((current) => (current === 'compare' ? 'list' : current));
    void persistProfileJournal117(port);
  }

  function rememberRestoredUndoSuggestion117(
    pending: PendingProfileAction117,
    projection: ClientProfileProjectionResponse117,
  ): void {
    const pair = pending.kind === 'undo' && pending.targetReceipt?.action === 'keep_separate'
      ? pending.targetReceipt.pair
      : null;
    if (!pair) return;
    const restored = (projection.suggestions ?? []).find((suggestion) => (
      !suggestion.keptSeparate
      && suggestion.blockedReason !== 'kept_separate'
      && samePair117([suggestion.primaryId, suggestion.memberId], pair)
    ));
    if (restored) pendingCompareFocusRef.current = { suggestionId: restored.suggestionId, reveal: true };
  }

  async function finalizePending117(
    pending: PendingProfileAction117,
    receipt: ClientProfileReceiptSummary117,
    port: ClientProfilesPort117,
    navigate: boolean,
    projection?: ClientProfileProjectionResponse117 | null,
  ): Promise<void> {
    const generation = profileGenerationRef.current;
    if (projection) rememberRestoredUndoSuggestion117(pending, projection);
    pendingProfileRef.current.delete(pending.key);
    updateProfileRecovery117(null);
    if (pending.kind === 'undo') {
      updateProfileUndo117(null);
    } else if (receipt.canUndo) {
      const message = pending.kind === 'join' ? 'Fichas reunidas'
        : pending.kind === 'keep_separate' ? 'Se conservaron las dos fichas'
          : 'Cada ficha recuperó su historial';
      updateProfileUndo117({
        key: receipt.opId,
        action: pending.kind,
        receipt: cleanReceipt117(receipt),
        scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
        message,
      });
    } else {
      updateProfileUndo117(null);
    }
    await persistProfileJournal117(port);
    if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
    if (!scopeStillLive117(port, pending.scope)) return;
    if (navigate) applyProfileNavigation117(pending);
  }

  function expectedReceiptAction117(pending: PendingProfileAction117): string | null {
    if (pending.kind === 'undo') return pending.targetReceipt?.action ?? null;
    return pending.kind;
  }

  function reconcileRestoredProfile117(
    port: ClientProfilesPort117,
    generation: number,
    currentProjection: ClientProfileProjectionResponse117,
  ): void {
    if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
    const scope = readProfileScope117(port);
    if (!scope || scope.workshop !== currentProjection.workshop || scope.epoch !== currentProjection.epoch) return;
    let changed = false;
    for (const pending of [...pendingProfileRef.current.values()]) {
      if (!pending.restored) continue;
      if (!sameScope117(scope, pending.scope)) continue;
      pending.restored = false;
      changed = true;
      if (pending.ackReceipt) {
        if (projectionMatchesProfileResult117(pending, pending.ackReceipt, currentProjection)) {
          void finalizePending117(pending, pending.ackReceipt, port, false, currentProjection);
        } else {
          dropStalePending117(pending, port);
          return;
        }
        continue;
      }
      const expectedAction = expectedReceiptAction117(pending);
      const found = expectedAction
        ? (currentProjection.receipts ?? []).find((receipt) => receipt.opId === (pending.kind === 'undo' ? pending.targetReceipt?.opId : pending.opId)
          && receipt.action === expectedAction) ?? null
        : null;
      if (found && validateProfileResult117(pending, { status: 'duplicate', receipt: found })
        && projectionMatchesProfileResult117(pending, found, currentProjection)) {
        void finalizePending117(pending, found, port, false, currentProjection);
      } else {
        updateProfileRecovery117({
          kind: 'retry',
          scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
          pendingKey: pending.key,
          message: 'No se confirmó el cambio.',
        });
      }
    }
    if (restoredUndoRef.current) {
      const restored = restoredUndoRef.current;
      restoredUndoRef.current = null;
      changed = true;
      if (sameScope117(restored.scope, scope)
        && projectionMatchesUndoReceipt117(restored.action, restored.receipt, currentProjection)) {
        updateProfileUndo117(restored);
      }
    }
    if (changed) void persistProfileJournal117(port);
  }

  async function reconcileAckedAfterRead117(
    pending: PendingProfileAction117,
    receipt: ClientProfileReceiptSummary117,
    port: ClientProfilesPort117,
    generation: number,
    currentProjection: ClientProfileProjectionResponse117,
    navigate: boolean,
  ): Promise<void> {
    if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
    if (!scopeStillLive117(port, pending.scope)) return;
    if (!projectionMatchesProfileResult117(pending, receipt, currentProjection)) {
      dropStalePending117(pending, port);
      return;
    }
    await finalizePending117(pending, receipt, port, navigate, currentProjection);
  }

  function retryProfile117(): void {
    const recovery = profileRecoveryRef.current;
    const port = profilePortRef.current;
    if (!recovery || !port || profileBusyRef.current || !scopeStillLive117(port, recovery.scope)) return;
    const generation = profileGenerationRef.current;
    if (recovery.kind === 'retry') {
      const pending = recovery.pendingKey ? pendingProfileRef.current.get(recovery.pendingKey) : undefined;
      if (!pending) {
        updateProfileRecovery117(null);
        return;
      }
      void runProfileAction117(pending, port);
      return;
    }
    const pending = recovery.pendingKey ? pendingProfileRef.current.get(recovery.pendingKey) : undefined;
    profileBusyRef.current = true;
    setProfileBusy(true);
    void (async () => {
      try {
        if (!readOnline117()) {
          setProjectionNotice('Sin conexión · se conserva la lista.');
          return;
        }
        const result = await loadProjection117(port, generation);
        if (!result || !profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
        if (pending && pending.ackReceipt) {
          await reconcileAckedAfterRead117(pending, pending.ackReceipt, port, generation, result, true);
          return;
        }
        reconcileRestoredProfile117(port, generation, result);
        if (profileRecoveryRef.current === recovery && restoredUndoRef.current === null) {
          updateProfileRecovery117(null);
        }
      } finally {
        if (profileAliveRef.current && generation === profileGenerationRef.current && profilePortRef.current === port) {
          profileBusyRef.current = false;
          setProfileBusy(false);
        }
      }
    })();
  }

  async function runProfileAction117(
    pending: PendingProfileAction117,
    port: ClientProfilesPort117,
  ): Promise<void> {
    if (profileBusyRef.current) return;
    const generation = profileGenerationRef.current;
    if (!profileAliveRef.current || profilePortRef.current !== port) return;
    if (!scopeStillLive117(port, pending.scope)) {
      updateProfileRecovery117(null);
      setReunionNotice('La sesión cambió. Vuelve a abrir Clientes.');
      return;
    }
    if (projectionRef.current?.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    if (pending.ackReceipt) {
      updateProfileRecovery117({
        kind: 'read',
        scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
        pendingKey: pending.key,
        message: 'No se pudo confirmar el cambio.',
      });
      retryProfile117();
      return;
    }
    if (!readOnline117()) {
      await persistProfileJournal117(port);
      if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
      if (!scopeStillLive117(port, pending.scope)) return;
      updateProfileRecovery117({
        kind: 'retry',
        scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
        pendingKey: pending.key,
        message: 'Sin conexión · no se confirmó el cambio.',
      });
      setReunionNotice('');
      return;
    }
    profileBusyRef.current = true;
    setProfileBusy(true);
    setReunionNotice('');
    try {
      const journalSaved = await persistProfileJournal117(port);
      if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
      if (!scopeStillLive117(port, pending.scope)) return;
      if (!journalSaved && !pending.ackReceipt) {
        updateProfileRecovery117({
          kind: 'retry',
          scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
          pendingKey: pending.key,
          message: 'No se pudo guardar el cambio.',
        });
        setReunionNotice('');
        return;
      }
      let result: ClientProfileResultResponse117;
      try {
        result = await sendPendingProfile117(port, pending);
      } catch (error) {
        if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
        const reason = profileFailureReason117(error);
        if (reason === null) {
          await persistProfileJournal117(port);
          if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
          if (!scopeStillLive117(port, pending.scope)) return;
          updateProfileRecovery117({
            kind: 'retry',
            scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
            pendingKey: pending.key,
            message: profileOfflineError117(error) ? 'Sin conexión · no se confirmó el cambio.' : 'No se confirmó el cambio.',
          });
          setReunionNotice('');
          return;
        }
        pendingProfileRef.current.delete(pending.key);
        updateProfileRecovery117(null);
        await persistProfileJournal117(port);
        if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
        if (!scopeStillLive117(port, pending.scope)) return;
        setReunionNotice(profileErrorText117(error));
        if (reason === 'stale_client_revision' || reason === 'stale_group_revision' || reason === 'stale_separation_revision'
          || reason === 'stale_revision' || reason === 'group_mismatch' || reason === 'already_grouped'
          || reason === 'already_separate' || reason === 'not_grouped' || reason === 'epoch_changed'
          || reason === 'op_id_mismatch' || reason === 'client_gone' || reason === 'client_not_found'
          || reason === 'client_in_papelera' || reason === 'client_anonymized' || reason === 'primary_not_canonical'
          || reason === 'group_member_unavailable' || reason === 'already_reverted' || reason === 'receipt_not_found') {
          setProfileSplit(null);
          setCompareSuggestion(null);
          setMode((current) => (current === 'compare' ? 'list' : current));
          void loadProjection117(port, generation);
        }
        return;
      }
      if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
      if (!scopeStillLive117(port, pending.scope)) return;
      if (!validateProfileResult117(pending, result)) {
        await persistProfileJournal117(port);
        if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
        if (!scopeStillLive117(port, pending.scope)) return;
        updateProfileRecovery117({
          kind: 'retry',
          scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
          pendingKey: pending.key,
          message: 'La respuesta no coincide con la operación.',
        });
        setReunionNotice('');
        return;
      }
      pending.ackReceipt = cleanReceipt117(result.receipt);
      await persistProfileJournal117(port);
      if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
      if (!scopeStillLive117(port, pending.scope)) return;
      const canonical = await loadProjection117(port, generation);
      if (!profileAliveRef.current || generation !== profileGenerationRef.current || profilePortRef.current !== port) return;
      if (!scopeStillLive117(port, pending.scope)) return;
      if (!canonical) {
        updateProfileRecovery117({
          kind: 'read',
          scope: { workshop: pending.scope.workshop, epoch: pending.scope.epoch },
          pendingKey: pending.key,
          message: 'No se pudo confirmar el cambio.',
        });
        return;
      }
      await reconcileAckedAfterRead117(pending, result.receipt, port, generation, canonical, true);
    } finally {
      if (profileAliveRef.current && generation === profileGenerationRef.current && profilePortRef.current === port) {
        profileBusyRef.current = false;
        setProfileBusy(false);
      }
    }
  }

  function startJoin117(suggestion: ClientProfileSuggestion117): void {
    const port = profilePortRef.current;
    const scope = readProfileScope117(port);
    if (!port || !scope) {
      setReunionNotice('Las fichas aún no están listas. Vuelve a abrir Clientes.');
      return;
    }
    if (projectionRef.current?.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    if (profileBusyRef.current) return;
    const key = `join|${scope.workshop}|${scope.epoch}|${suggestion.suggestionId}|${suggestion.primaryId}:${suggestion.primaryRevision}:${suggestion.primaryGroupId ?? ''}:${suggestion.primaryGroupRevision}|${suggestion.memberId}:${suggestion.memberRevision}:${suggestion.memberGroupId ?? ''}:${suggestion.memberGroupRevision}`;
    let pending = pendingProfileRef.current.get(key);
    if (!pending) {
      const opId = newProfileOpId117();
      const projectionNow = projectionRef.current;
      const primaryMembers = reviewedMembershipIds117(projectionNow, suggestion.primaryId, suggestion.primaryGroupId);
      const memberMembers = reviewedMembershipIds117(projectionNow, suggestion.memberId, suggestion.memberGroupId);
      pending = {
        key,
        kind: 'join',
        opId,
        scope,
        expectedJoinMemberIds: [...new Set([...primaryMembers, ...memberMembers])].sort(),
        join: {
          opId,
          epoch: scope.epoch,
          primary: {
            id: suggestion.primaryId,
            revision: suggestion.primaryRevision,
            groupId: suggestion.primaryGroupId,
            groupRevision: suggestion.primaryGroupRevision,
          },
          member: {
            id: suggestion.memberId,
            revision: suggestion.memberRevision,
            groupId: suggestion.memberGroupId,
            groupRevision: suggestion.memberGroupRevision,
          },
        },
      };
      pendingProfileRef.current.set(key, pending);
    }
    updateProfileRecovery117(null);
    void runProfileAction117(pending, port);
  }

  function startKeepSeparate117(suggestion: ClientProfileSuggestion117): void {
    const port = profilePortRef.current;
    const scope = readProfileScope117(port);
    if (!port || !scope) {
      setReunionNotice('Las fichas aún no están listas. Vuelve a abrir Clientes.');
      return;
    }
    if (projectionRef.current?.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    if (profileBusyRef.current) return;
    const key = `keep|${scope.workshop}|${scope.epoch}|${suggestion.suggestionId}|${suggestion.primaryId}:${suggestion.primaryRevision}:${suggestion.primaryGroupId ?? ''}:${suggestion.primaryGroupRevision}|${suggestion.memberId}:${suggestion.memberRevision}:${suggestion.memberGroupId ?? ''}:${suggestion.memberGroupRevision}`;
    let pending = pendingProfileRef.current.get(key);
    if (!pending) {
      const opId = newProfileOpId117();
      pending = {
        key,
        kind: 'keep_separate',
        opId,
        scope,
        keep: {
          opId,
          epoch: scope.epoch,
          primary: {
            id: suggestion.primaryId,
            revision: suggestion.primaryRevision,
            groupId: suggestion.primaryGroupId,
            groupRevision: suggestion.primaryGroupRevision,
          },
          member: {
            id: suggestion.memberId,
            revision: suggestion.memberRevision,
            groupId: suggestion.memberGroupId,
            groupRevision: suggestion.memberGroupRevision,
          },
        },
      };
      pendingProfileRef.current.set(key, pending);
    }
    updateProfileRecovery117(null);
    void runProfileAction117(pending, port);
  }

  async function openSplit117(joinId: string): Promise<void> {
    if (profileBusyRef.current) return;
    const port = profilePortRef.current;
    const scope = readProfileScope117(port);
    const currentProjection = projectionRef.current;
    if (!port || !scope || !currentProjection) return;
    if (currentProjection.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    const join = profileJoinSources117(currentProjection).find((entry) => entry.opId === joinId);
    if (!join) return;
    const memberIds = [...join.memberIds].sort();
    const activeGroup = (currentProjection.groups ?? []).find((group) => group.active
      && group.groupId === join.groupId
      && group.primaryId === join.primaryId
      && sameIdList117([...group.memberIds].sort(), memberIds));
    if (!activeGroup) {
      setReunionNotice('La unión ya cambió. Vuelve a abrir la ficha.');
      return;
    }
    const profilesById = new Map((currentProjection.profiles ?? []).map((profile) => [profile.clientId, profile]));
    const primaryProfile = profilesById.get(activeGroup.primaryId);
    const members = [...activeGroup.memberIds].sort().map((id) => {
      const profile = profilesById.get(id);
      return profile ? { id, revision: profile.revision } : null;
    });
    if (!primaryProfile || members.some((member) => member === null)) {
      setReunionNotice('Faltan datos de una ficha para separar. Vuelve a abrirla.');
      return;
    }
    const resolvedMembers = members.filter((member): member is { id: string; revision: number } => member !== null);
    const nonPrimaryIds = resolvedMembers.map((member) => member.id).filter((id) => id !== activeGroup.primaryId);
    const people = peopleRef.current;
    const clientsById = new Map(people.clients.map((client) => [client.id, client]));
    const primaryClient = clientsById.get(activeGroup.primaryId);
    const savedClients = nonPrimaryIds.map((id) => clientsById.get(id)).filter((client): client is ClientRecord => client !== undefined);
    if (!primaryClient || savedClients.length !== nonPrimaryIds.length || savedClients.length === 0) {
      setReunionNotice('Faltan datos de una ficha para separar. Vuelve a abrirla.');
      return;
    }
    const sourceId = savedClients[0]?.id ?? nonPrimaryIds[0];
    if (!sourceId) {
      setReunionNotice('Faltan datos de una ficha para separar. Vuelve a abrirla.');
      return;
    }
    const recoveredIds = new Set(nonPrimaryIds);
    for (const id of nonPrimaryIds) {
      const profile = profilesById.get(id);
      for (const alias of [...(profile?.sourceMemberIds ?? []), ...(profile?.legacyAliasIds ?? [])]) {
        if (!activeGroup.memberIds.includes(alias) && !clientsById.has(alias)) recoveredIds.add(alias);
      }
    }
    const recoveredIdList = [...recoveredIds].sort();
    const generation = profileGenerationRef.current;
    const snapshotVersion = sealSnapshotVersionRef.current;
    profileBusyRef.current = true;
    setProfileBusy(true);
    try {
      const seals = await loadSeals117(recoveredIdList, generation, sourceId, true);
      if (!profileAliveRef.current || generation !== profileGenerationRef.current
        || profilePortRef.current !== port || !scopeStillLive117(port, scope)) return;
      if (projectionRef.current !== currentProjection) return;
      if (seals === null) {
        setProfileSplit(null);
        setReunionNotice('No se pudieron leer los sellos del Club.');
        return;
      }
      if (snapshotVersion !== sealSnapshotVersionRef.current) {
        setProfileSplit(null);
        setReunionNotice('Los sellos cambiaron. Vuelve a abrir Separar fichas.');
        return;
      }
      const recoveredOrders = people.orders.filter((order) => order.clientId !== null
        && recoveredIds.has(order.clientId) && !order.practice);
      const recoveredQuotes = people.quotes.filter((quote) => quote.clientId !== null && recoveredIds.has(quote.clientId));
      const savedProfiles = savedClients.map((client) => ({
        id: client.id,
        name: client.name,
        phone: client.phone ?? 'Sin teléfono',
        channel: channels117[client.channel],
        notes: client.notes,
      }));
      setProfileSplit({
        joinId,
        scope,
        groupId: activeGroup.groupId,
        groupRevision: activeGroup.revision,
        members: resolvedMembers,
        expectedPrimaryId: activeGroup.primaryId,
        memberIds: memberIds,
        snapshotVersion,
        view: {
          joinId,
          saved: savedProfiles[0]!,
          savedMembers: savedProfiles,
          current: {
            id: primaryClient.id,
            name: primaryClient.name,
            phone: primaryClient.phone ?? 'Sin teléfono',
            channel: channels117[primaryClient.channel],
            notes: primaryClient.notes,
          },
          recovery: {
            orders: recoveredOrders.length,
            quotes: recoveredQuotes.length,
            seals,
          },
          notesEditedSinceJoin: false,
        },
      });
      setReunionNotice('');
    } finally {
      if (profileAliveRef.current && generation === profileGenerationRef.current && profilePortRef.current === port) {
        profileBusyRef.current = false;
        setProfileBusy(false);
      }
    }
  }

  function confirmSplit117(joinId: string): void {
    const state = profileSplit;
    const port = profilePortRef.current;
    if (!state || state.joinId !== joinId || !port || profileBusyRef.current) return;
    if (projectionRef.current?.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    if (state.snapshotVersion !== sealSnapshotVersionRef.current) {
      setProfileSplit(null);
      setReunionNotice('Los sellos cambiaron. Vuelve a abrir Separar fichas.');
      return;
    }
    const scope = readProfileScope117(port);
    if (!scope || !sameScope117(scope, state.scope)) {
      setProfileSplit(null);
      setReunionNotice('La sesión cambió. Vuelve a abrir Clientes.');
      return;
    }
    const key = `split|${scope.workshop}|${scope.epoch}|${state.groupId}|${state.groupRevision}|${state.members.map((member) => `${member.id}:${member.revision}`).join(',')}`;
    let pending = pendingProfileRef.current.get(key);
    if (!pending) {
      const opId = newProfileOpId117();
      pending = {
        key,
        kind: 'split',
        opId,
        scope,
        expectedPrimaryId: state.expectedPrimaryId,
        split: {
          opId,
          epoch: scope.epoch,
          groupId: state.groupId,
          groupRevision: state.groupRevision,
          members: state.members.map((member) => ({ id: member.id, revision: member.revision })),
        },
      };
      pendingProfileRef.current.set(key, pending);
    }
    updateProfileRecovery117(null);
    void runProfileAction117(pending, port);
  }

  function startUndo117(): void {
    const state = profileUndo;
    const port = profilePortRef.current;
    if (!state || !port || profileBusyRef.current) return;
    if (projectionRef.current?.writable === false) {
      setReunionNotice('Las fichas están en solo lectura.');
      return;
    }
    const scope = readProfileScope117(port);
    if (!scope || !sameScope117(scope, state.scope)) {
      updateProfileUndo117(null);
      setReunionNotice('La sesión cambió. Vuelve a abrir Clientes.');
      return;
    }
    const key = `undo|${scope.workshop}|${scope.epoch}|${state.receipt.opId}`;
    let pending = pendingProfileRef.current.get(key);
    if (!pending) {
      const undoOpId = newProfileOpId117();
      pending = {
        key,
        kind: 'undo',
        opId: undoOpId,
        scope,
        targetReceipt: state.receipt,
        undo: {
          opId: state.receipt.opId,
          undoOpId,
          epoch: scope.epoch,
        },
      };
      pendingProfileRef.current.set(key, pending);
    }
    updateProfileRecovery117(null);
    void runProfileAction117(pending, port);
  }

  useEffect(() => {
    const previous = previousScopeRef.current;
    previousScopeRef.current = clubScope;
    if (previous === null) return;
    if (previous === clubScope) return;
    // The first scope learned from a loaded garden belongs to the load already in flight; only an actual switch resets.
    if (previous === '' && portScope === undefined) return;
    trackRef.current = null;
    setClubTrack(null);
    actionBusyRef.current = false;
    setClubBusy(false);
    clearClubHold();
    setClubStatus(null);
    setClub(null);
    setClubState('loading');
    setClubTick((tick) => tick + 1);
  }, [clubScope, portScope]);

  useEffect(() => {
    const seq = ++clubLoadSeqRef.current;
    const port = clubRef.current;
    if (!port || !live || sel === null || picker) {
      setClub(null);
      clearClubHold();
      return;
    }
    const requestScope = clubScopeRef.current;
    const requestPortScope = port.scope;
    const reloadVersion = clubReloadVersionRef.current;
    let on = true;
    setClub((before) => (before !== null && before.clientId !== sel ? null : before));
    setClubState('loading');
    port.load(sel).then((next) => {
      if (!on || seq !== clubLoadSeqRef.current) return;
      if (requestPortScope !== undefined) {
        if (clubScopeRef.current !== requestScope) return;
        if (next.scope !== undefined && next.scope !== requestScope) return;
      } else if (next.scope !== undefined) {
        if (clubScopeRef.current !== requestScope) return;
        if (requestScope !== '' && next.scope !== requestScope) return;
        clubScopeRef.current = next.scope;
      }
      if (clubScopeRef.current !== requestScope && next.scope !== clubScopeRef.current) return;
      setClub(next);
      setClubState('ready');
      releaseClubReload(reloadVersion);
    }).catch(() => {
      if (!on || seq !== clubLoadSeqRef.current || clubScopeRef.current !== requestScope) return;
      // Keep the last canonical garden/gift on screen if this reload fails.
      setClub((before) => (before !== null && before.clientId === sel ? before : null));
      setClubState('error');
      releaseClubReload(reloadVersion);
    });
    return () => { on = false; };
  }, [hasClub, live, sel, picker, props.people.orders, clubTick]);

  // Follow the concrete opId until the outbox drops it and the canonical record (or a refusal) proves what happened.
  // A snapshot change, reconnection or the timer re-checks; a scope change or another opId wins over a late answer.
  useEffect(() => {
    if (!clubTrack) return;
    const track = clubTrack;
    if ((track.scope ?? '') !== clubScope) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = (ack: ClubAck117): void => {
      if (cancelled || clubScopeRef.current !== clubScope || trackRef.current?.opId !== track.opId) return;
      trackRef.current = null;
      setClubTrack(null);
      setClubBusy(false);
      const notice = clubSettlementNotice117(track.action, ack);
      if (notice) {
        setClubStatus({ scope: clubScope, clientId: track.clientId, opId: track.opId, text: notice.text, tone: notice.tone });
      } else {
        setClubStatus((previous) => (
          previous && previous.scope === clubScope && previous.clientId === track.clientId && previous.opId === track.opId
            ? null
            : previous
        ));
      }
      if (ack.status !== 'pending' && ack.status !== 'stale') {
        holdClubReload();
        setClubTick((tick) => tick + 1);
      }
    };
    const check = async (): Promise<void> => {
      if (cancelled || clubScopeRef.current !== clubScope) return;
      const port = clubRef.current;
      if (!port) return;
      let ack: ClubAck117 | null = null;
      try {
        const value = await port.state(track);
        ack = isClubAck117(value, track.opId) ? value : null;
      } catch {
        ack = null;
      }
      if (cancelled || clubScopeRef.current !== clubScope || trackRef.current?.opId !== track.opId) return;
      if (!ack) {
        timer = setTimeout(() => { void check(); }, RETRY_ACK_MS);
        return;
      }
      if (ack.status === 'pending') {
        const text = clubPendingNotice117(track.action, onlineRef.current);
        setClubStatus((previous) => (
          previous && previous.scope === clubScope && previous.clientId === track.clientId && previous.opId === track.opId
            && previous.text === text && previous.tone === 'info'
            ? previous
            : { scope: clubScope, clientId: track.clientId, opId: track.opId, text, tone: 'info' }
        ));
        timer = setTimeout(() => { void check(); }, RETRY_ACK_MS);
        return;
      }
      settle(ack);
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
  }, [clubTrack, clubScope, online, props.people.orders, props.people]);

  const dialog = picker || history || mode === 'form';

  useEffect(() => {
    if (!dialog) return;
    setErr('');
    const el = dlg.current;
    if (!el) return;
    try { if (!el.open) el.showModal(); } catch { setErr('No se pudo abrir el selector.'); }
    return () => { if (el.open) el.close(); };
  }, [dialog]);

  const closePicker = () => {
    const el = dlg.current;
    if (el?.open) el.close();
    props.cancel();
  };
  const choose = (id: string) => {
    setProfileIntent(null);
    if (props.pick) { props.pick(id); return; }
    kitHaptic('sel');
    setHeadingFocusId(null); setPhotoUndo(null); setSel(id); setMode('profile');
  };
  const toList = () => { setProfileIntent(null); setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setSel(null); setClubStatus(null); setCompareSuggestion(null); setReunionNotice(''); setMode('list'); };
  const newClient = () => { setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setCompareSuggestion(null); setReunionNotice(''); setSeed(q); setMode('form'); };
  const saved = (id: string, channel?: ClientRecord['channel'], undo?: PortraitUndo117) => {
    setProfileIntent(null);
    setEd(null);
    if (props.pick) { props.pick(id, channel); return; }
    setPhotoUndo(undo ? { id, undo } : null);
    setSel(id);
    setMode('profile');
    setHeadingFocusId(id);
  };

  const closeForm = () => {
    setHeadingFocusId(null);
    if (history) { props.cancel(); return; }
    if (picker) { toList(); return; }
    if (ed) { setEd(null); setMode('profile'); return; }
    toList();
  };
  const dialogCancel = () => {
    if (picker) { closePicker(); return; }
    if (mode === 'form') { const request = formCloseRef.current; if (request) request(); else closeForm(); return; }
    props.cancel();
  };

  useEffect(() => {
    if (bin.moved && sel === bin.moved.id) { setProfileIntent(null); setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setSel(null); setMode('list'); }
  }, [bin.moved, sel]);

  const clientsById = new Map(props.people.clients.map((client) => [client.id, client]));
  const liveIds = new Set(clientsById.keys());
  const canonicalClientId = (id: string): string => profileCanonicalId117(projection, clientsById, id);
  const rawRows = live ? searchClients([...props.people.clients], q) : [];
  const rows: ClientRecord[] = [];
  const seenRowIds = new Set<string>();
  for (const record of rawRows) {
    const canonicalId = canonicalClientId(record.id);
    if (seenRowIds.has(canonicalId)) continue;
    const target = clientsById.get(canonicalId);
    if (!target) continue;
    seenRowIds.add(canonicalId);
    rows.push(target);
  }
  const selectedRaw = live && sel ? clientsById.get(sel) : undefined;
  const selectedCanonicalId = selectedRaw ? canonicalClientId(selectedRaw.id) : null;
  const selected = selectedRaw && selectedCanonicalId && selectedCanonicalId !== selectedRaw.id
    ? clientsById.get(selectedCanonicalId) ?? selectedRaw
    : selectedRaw;
  const profileWritable = projection?.writable !== false;
  const historyRecords = buildReunificationHistory117(projection, clientsById).map((record) => (
    profileWritable ? record : {
      ...record,
      canSplit: false,
      blockedReason: record.blockedReason ?? 'Las fichas están en solo lectura.',
    }
  ));
  const liveProfileScope = readProfileScope117(profilePort);
  const undoProp = profileUndo && sameScope117(liveProfileScope, profileUndo.scope)
    ? {
        key: profileUndo.key,
        label: 'Deshacer',
        message: profileUndo.message,
        disabled: profileBusy || !profileWritable,
        onUndo: startUndo117,
      }
    : null;
  const splitProp = profileSplit && sameScope117(liveProfileScope, profileSplit.scope)
    && profileWritable && profileSplit.snapshotVersion === sealSnapshotVersionRef.current
    ? profileSplit.view
    : null;
  const sealStateFor = (ids: readonly string[]): SealState117 | undefined => (
    sealCacheRef.current.get(`${sealSnapshotVersionRef.current}|${sealKey117(ids)}`)
  );
  const makeCard = (clientId: string): ReunificationCard | null => {
    const record = clientsById.get(clientId);
    if (!record) return null;
    const ids = aggregateIdsForClient117(projection, clientId, liveIds);
    const seals = sealStateFor(ids);
    if (seals?.status !== 'ready') return null;
    return clientProfileCard117(record, ids, props.people.orders, props.people.quotes, seals.value);
  };
  const placeholderCard: ReunificationCard = {
    profile: { id: '', name: '', phone: '', channel: '', notes: null },
    counts: { orders: 0, quotes: 0, seals: 0, folios: [] },
  };
  const suggestionsVisible = picker ? [] : (projection?.suggestions ?? []).filter((suggestion) => (
    !suggestion.keptSeparate
    && suggestion.blockedReason !== 'kept_separate'
    && clientsById.has(suggestion.primaryId)
    && clientsById.has(suggestion.memberId)
    && canonicalClientId(suggestion.primaryId) === suggestion.primaryId
    && suggestion.primaryId !== suggestion.memberId
  ));
  const suggestionsFor = (clientId: string) => suggestionsVisible.filter((suggestion) => suggestion.primaryId === clientId);
  const secondariesFor = (primaryId: string) => (picker ? props.people.clients.filter((client) => (
    client.id !== primaryId && canonicalClientId(client.id) === primaryId
  )) : []);
  const comparePrimary = compareSuggestion ? makeCard(compareSuggestion.primaryId) : null;
  const compareSecondary = compareSuggestion ? makeCard(compareSuggestion.memberId) : null;
  const comparePrimarySealState = compareSuggestion
    ? sealStateFor(aggregateIdsForClient117(projection, compareSuggestion.primaryId, liveIds))
    : undefined;
  const compareSecondarySealState = compareSuggestion
    ? sealStateFor(aggregateIdsForClient117(projection, compareSuggestion.memberId, liveIds))
    : undefined;
  const compareSealsError = comparePrimarySealState?.status === 'error' || compareSecondarySealState?.status === 'error';
  const compareBlocked = compareSuggestion && !profileWritable
    ? 'Las fichas están en solo lectura.'
    : compareSuggestion && !compareSuggestion.canJoin
      ? joinClubBlockedText117(compareSuggestion.blockedReason) ?? 'No se puede reunir: los sellos del Club no coinciden.'
      : null;
  const openCompare = (suggestion: ClientProfileSuggestion117): void => {
    compareOpenerRef.current = { suggestionId: suggestion.suggestionId };
    pendingCompareFocusRef.current = null;
    setReunionNotice('');
    setCompareSuggestion(suggestion);
    setMode('compare');
  };
  const closeCompare = (): void => {
    pendingCompareFocusRef.current = compareOpenerRef.current;
    compareOpenerRef.current = null;
    setCompareSuggestion(null);
    setReunionNotice('');
    setMode('list');
  };
  useEffect(() => {
    if (mode !== 'list' || compareSuggestion) return;
    const pending = pendingCompareFocusRef.current;
    if (!pending) return;
    pendingCompareFocusRef.current = null;
    const opener = suggestionRefs.current.get(pending.suggestionId);
    if (opener?.isConnected) {
      if (pending.reveal) {
        try { opener.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } catch { /* older engines */ }
      }
      try { opener.focus({ preventScroll: true }); } catch { opener.focus?.(); }
    }
  }, [mode, compareSuggestion, projection, q, props.people.clients]);
  const closeSplit = (): void => {
    setProfileSplit(null);
    setReunionNotice('');
  };
  const profileHistory = selected
    ? historyRecords.filter((record) => record.keep === selected.id || record.second === selected.id || record.memberIds?.includes(selected.id) === true)
    : [];
  const profileAggregateIds = selected ? aggregateIdsForClient117(projection, selected.id, liveIds) : undefined;
  const recoveryInScope = profileRecovery && sameScope117(liveProfileScope, profileRecovery.scope) ? profileRecovery : null;
  const profileHasReunification = profileHistory.length > 0 || Boolean(undoProp) || Boolean(splitProp) || Boolean(reunionNotice) || Boolean(recoveryInScope);
  const listHasReunification = historyRecords.length > 0 || Boolean(undoProp) || Boolean(splitProp) || Boolean(reunionNotice) || Boolean(recoveryInScope);
  const reunionActions = {
    onOpenSplit: (joinId: string) => { void openSplit117(joinId); },
    onConfirmSplit: confirmSplit117,
    onCloseSplit: closeSplit,
  };
  const profileRecoveryNotice = recoveryInScope ? (
    <div className="clientProfilesStatus" role="status" data-testid="client-profiles-retry">
      <span>{recoveryInScope.message} </span>
      <button type="button" className="link" disabled={profileBusy} onClick={retryProfile117}>Reintentar</button>
    </div>
  ) : null;
  const toBin = !picker && !history && bin.available && selected
    ? () => { bin.open('client', selected.id, selected.name); }
    : undefined;
  const editarCliente = (cliente: ClientRecord) => {
    setHeadingFocusId(null);
    setPhotoUndo(null);
    setProfileIntent(null);
    setEd(cliente);
    setSeed(cliente.name);
    setMode('form');
  };
  const startEdit = () => {
    if (!selected) { toList(); return; }
    editarCliente(selected);
  };
  const clientesFilaRef = useRef(new Map<string, ClientRecord>());
  clientesFilaRef.current = new Map(rows.map((cliente) => [cliente.id, cliente]));
  const propsRef = useRef(props);
  propsRef.current = props;
  const binRef = useRef(bin);
  binRef.current = bin;
  const binSheetRef = useRef(bin.sheet !== null);
  binSheetRef.current = bin.sheet !== null;
  const chooseRef = useRef<(id: string) => void>(() => undefined);
  chooseRef.current = choose;
  const editarClienteRef = useRef<(cliente: ClientRecord) => void>(() => undefined);
  editarClienteRef.current = editarCliente;
  useEffect(() => {
    if (!profileIntent) return;
    const currentLive = live && Boolean(props.people.current());
    if (appLocked || !currentLive || mode !== 'profile' || sel !== profileIntent.clientId) {
      setProfileIntent(null);
    }
  }, [profileIntent, appLocked, live, mode, sel, props.people]);
  const pedirPerfil118 = (kind: ClientProfileIntent118['kind'], cliente: { id: string }) => {
    if (picker || appLockedRef.current || !propsRef.current.people.current()) return;
    const actual = clientesFilaRef.current.get(cliente.id);
    if (!actual) return;
    chooseRef.current(actual.id);
    setProfileIntent({ token: ++profileIntentSeqRef.current, clientId: actual.id, kind });
  };
  useEffect(() => {
    if (!hayDomGestos118() || picker) return;
    const spec = crearSpecClientes118({
      clienteDe: (el) => clientesFilaRef.current.get(el.getAttribute('data-client-id') ?? '') ?? null,
      puede: () => !picker && !binSheetRef.current && !appLockedRef.current
        && (typeof propsRef.current.people.current === 'function' ? propsRef.current.people.current() : false),
      abrirFicha: (cliente) => { chooseRef.current(cliente.id); },
      editarFicha: (cliente) => {
        const actual = clientesFilaRef.current.get(cliente.id);
        if (actual) editarClienteRef.current(actual);
      },
      puedeEditar: () => !picker && !appLockedRef.current,
      cotizar: (cliente) => { pedirPerfil118('start', cliente); },
      puedeCotizar: () => !appLockedRef.current && typeof propsRef.current.start === 'function',
      contactar: (cliente) => { pedirPerfil118('contact', cliente); },
      puedeContactar: () => !appLockedRef.current
        && (typeof propsRef.current.people.current === 'function' ? propsRef.current.people.current() : false),
      verHistorial: (cliente) => { chooseRef.current(cliente.id); },
      moverPapelera: (cliente) => {
        if (binRef.current.available) binRef.current.open('client', cliente.id, cliente.name);
      },
      puedePapelera: () => binRef.current.available,
    });
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, [picker]);
  const openReward = () => {
    if (clubHeldRef.current || actionBusyRef.current) return;
    setHeadingFocusId(null);
    setClubStatus(null);
    setMode('reward');
  };
  const toProfile = () => { setHeadingFocusId(null); setMode('profile'); };
  const statusFor = (scope: string, clientId: string, text: string, tone: 'info' | 'error', opId?: string): void => {
    setClubStatus({ scope, clientId, ...(opId !== undefined ? { opId } : {}), text, tone });
  };
  const redeem = async (pickup: GiftPickup117): Promise<void> => {
    const port = clubRef.current;
    const currentClub = selected && club && club.clientId === selected.id ? club : null;
    if (!port || !selected || currentClub === null) throw new Error('No se guardó el canje. Vuelve a intentar.');
    const scope = port.scope ?? clubScopeRef.current;
    if (actionBusyRef.current || clubHeldRef.current
      || (trackRef.current && (trackRef.current.scope ?? '') === scope)) return;
    actionBusyRef.current = true;
    const clientId = selected.id;
    setClubStatus((previous) => (previous && previous.clientId === clientId && previous.scope === scope ? null : previous));
    try {
      const result = await port.redeem(clientId, currentClub.cardNumber, pickup);
      if (clubScopeRef.current !== scope) return;
      if (!result.ok) {
        const notice = clubSettlementNotice117('redeem', { status: 'rejected', opId: '', reason: result.reason });
        throw new Error(notice?.text ?? 'No se guardó el canje. Vuelve a intentar.');
      }
      const local = port.local === true;
      updateTrack({
        opId: result.opId, action: 'redeem', clientId, scope,
        cardNumber: currentClub.cardNumber,
        ...(currentClub.clientIds !== undefined ? { clientIds: currentClub.clientIds } : {}),
        ...(local ? { local: true } : {}),
      });
      statusFor(scope, clientId, clubPendingNotice117('redeem', onlineRef.current), 'info', result.opId);
      setClubTick((tick) => tick + 1);
      setHeadingFocusId(null);
      setMode('profile');
    } finally {
      actionBusyRef.current = false;
      if (clubScopeRef.current === scope) setClubBusy(false);
    }
  };
  const undoRedeem = (id: string): void => {
    const port = clubRef.current;
    if (!port || !selected || actionBusyRef.current || clubHeldRef.current) return;
    const scope = port.scope ?? clubScopeRef.current;
    if (trackRef.current && (trackRef.current.scope ?? '') === scope) return;
    const clientId = selected.id;
    actionBusyRef.current = true;
    setClubBusy(true);
    setClubStatus((previous) => (previous && previous.clientId === clientId && previous.scope === scope ? null : previous));
    void (async () => {
      try {
        const result = await port.undo(clientId, id);
        if (clubScopeRef.current !== scope) return;
        if (!result.ok) {
          const notice = clubSettlementNotice117('undo', { status: 'rejected', opId: '', reason: result.reason });
          throw new Error(notice?.text ?? 'No se deshizo el canje. Vuelve a intentar.');
        }
        const local = port.local === true;
        updateTrack({ opId: result.opId, action: 'undo', clientId, scope, redemptionId: id, ...(local ? { local: true } : {}) });
        statusFor(scope, clientId, clubPendingNotice117('undo', onlineRef.current), 'info', result.opId);
        setClubTick((tick) => tick + 1);
      } catch (error: unknown) {
        if (clubScopeRef.current !== scope) return;
        statusFor(
          scope, clientId,
          error instanceof Error && error.message ? error.message : 'No se deshizo el canje. Vuelve a intentar.',
          'error',
        );
      } finally {
        actionBusyRef.current = false;
        if (clubScopeRef.current === scope) setClubBusy(false);
      }
    })();
  };
  const pendingInScope = clubTrack !== null && (clubTrack.scope ?? '') === clubScope;
  const visibleStatus = selected && clubStatus && clubStatus.scope === clubScope && clubStatus.clientId === selected.id
    ? clubStatus
    : null;
  const clubProps = hasClub && selected
    ? {
        club: club?.clientId === selected.id ? club : null,
        state: clubState,
        status: visibleStatus?.text ?? '',
        busy: clubBusy || pendingInScope || clubHeld,
        writable: clubPort.canWrite(),
        reward: openReward,
        undo: undoRedeem,
      }
    : undefined;

  const embeddedReunification = (historyFor: string | null, historyList: readonly ReunificationJoin[]) => (
    <>
      {profileRecoveryNotice}
      <ClientReunification117
        embedded
        primary={placeholderCard}
        history={historyList}
        historyFor={historyFor}
        split={splitProp}
        busy={profileBusy}
        rejected={reunionNotice || null}
        undo={undoProp}
        {...reunionActions}
        onBack={toList}
        onMerge={() => {}}
        onKeepSeparate={() => {}}
      />
    </>
  );

  const listIdsCache = new Map<string, readonly string[]>();
  const listIdsFor = (c: ClientRecord): readonly string[] => {
    let ids = listIdsCache.get(c.id);
    if (ids === undefined) {
      ids = aggregateIdsForClient117(projection, c.id, liveIds);
      listIdsCache.set(c.id, ids);
    }
    return ids;
  };
  const ordersByClient = new Map<string, OrderRecord[]>();
  for (const order of props.people.orders) {
    if (order.practice || order.clientId === null) continue;
    const list = ordersByClient.get(order.clientId);
    if (list) list.push(order);
    else ordersByClient.set(order.clientId, [order]);
  }
  const rowOrdersCache = new Map<string, OrderRecord[]>();
  const clientOrdersFor = (c: ClientRecord): OrderRecord[] => {
    let cached = rowOrdersCache.get(c.id);
    if (cached === undefined) {
      cached = [];
      for (const id of new Set(listIdsFor(c))) {
        const list = ordersByClient.get(id);
        if (list) cached.push(...list);
      }
      rowOrdersCache.set(c.id, cached);
    }
    return cached;
  };
  const today = clientToday();
  const liveNow = live && Boolean(props.people.current());
  const listKey = rows.map((row) => `${row.id}:${listIdsFor(row).join(',')}`).join('|');
  const listScope = `${props.people.club?.scope ?? clubScope}\u0002${liveNow ? '1' : '0'}\u0002${clubTick}\u0002${sealSnapshotVersionRef.current}\u0002${listKey}`;
  const listClubCounts = listClubState.key === listScope ? listClubState.counts : {};
  useEffect(() => {
    const request = ++listSealReqRef.current;
    if (!liveNow || !hasClub || rows.length === 0) {
      setListClubState((previous) => (previous.key === listScope && Object.keys(previous.counts).length === 0 ? previous : { key: listScope, counts: {} }));
      return;
    }
    const scope = props.people.club?.scope ?? clubScope;
    const people = props.people;
    const indexByGroup = new Map<string, number>();
    const uniqueGroups: string[][] = [];
    const rowGroupIndex: number[] = [];
    for (const row of rows) {
      const ids = [...new Set(listIdsFor(row))].sort();
      const key = ids.join('\u0002');
      let index = indexByGroup.get(key);
      if (index === undefined) {
        index = uniqueGroups.length;
        indexByGroup.set(key, index);
        uniqueGroups.push(ids);
      }
      rowGroupIndex.push(index);
    }
    let cancelled = false;
    setListClubState({ key: listScope, counts: {} });
    const stillValid = (): boolean => {
      const latest = peopleRef.current;
      return !cancelled
        && request === listSealReqRef.current
        && latest.current()
        && (latest.club?.scope ?? clubScopeRef.current) === scope;
    };
    const run = async (): Promise<void> => {
      let counts: readonly (number | null)[] = [];
      if (typeof people.clubSealsBatch === 'function') {
        counts = await people.clubSealsBatch(uniqueGroups);
      } else if (typeof people.clubSeals === 'function') {
        counts = await Promise.all(uniqueGroups.map((group) => people.clubSeals!(group).catch(() => null)));
      } else if (people.club) {
        counts = await Promise.all(uniqueGroups.map(async (group) => {
          try { return (await people.club!.load(group[0] ?? '')).count; } catch { return null; }
        }));
      } else {
        return;
      }
      if (!stillValid()) return;
      const next: Record<string, number> = {};
      rows.forEach((row, position) => {
        const value = counts[rowGroupIndex[position] ?? -1];
        if (typeof value === 'number' && Number.isFinite(value) && value >= 0) next[row.id] = Math.floor(value);
      });
      setListClubState({ key: listScope, counts: next });
    };
    void run().catch(() => {
      if (stillValid()) setListClubState({ key: listScope, counts: {} });
    });
    return () => { cancelled = true; };
  }, [listScope, liveNow, hasClub, props.people, props.people.club, props.people.clubSealsBatch, props.people.clubSeals, projection, rows.length, props.people.orders, props.people.payments]);

  const rowFor = (c: ClientRecord) => {
    const portrait = process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED === 'true' ? clientPortrait117(c) : null;
    const orders = clientOrdersFor(c);
    const next = nextLiveOrder(orders, today);
    const state = next ? orderState(next, today) : null;
    const canShowBalance = liveNow && props.people.payments !== undefined;
    const due = next && canShowBalance ? orderDueCents(next, props.people.payments ?? []) : 0;
    const clubCount = listClubCounts[c.id] ?? 0;
    const isCurrent = wide && mode === 'profile' && selected?.id === c.id;
    const label = `${c.name}${clubCount >= 8 ? ', Regalo listo' : ''}${next ? `, entrega ${deliveryShort(next.deliveryDate, today)}${due > 0 ? `, resta ${formatMoney(due)}` : ''}` : ''}`;
    return (
      <Fragment key={c.id}>
        <button
          type="button"
          className="k2-row clientRow"
          data-testid="client-row"
          data-client-id={c.id}
          aria-current={isCurrent ? 'true' : undefined}
          aria-label={label}
          onClick={() => choose(c.id)}
        >
          <span className={`k2-face${portrait ? ' has-photo' : ''}`} aria-hidden="true">
            {portrait ? <img src={portrait} alt="" /> : <span className="k2-ini">{clientInitials(c.name)}</span>}
            <svg className="k2-ring" viewBox="0 0 44 44" aria-hidden="true"><path d="M22.4 3.1c10.7.2 18.7 8.7 18.4 19.1-.3 10.3-8.8 18.7-19.2 18.5C11.2 40.5 3 32 3.3 21.6 3.6 11.4 12.1 2.9 22.4 3.1Z" /></svg>
          </span>
          <span className="k2-mid clientCopy">
            <span className="k2-name">{c.name}{clubCount >= 8 ? <span className="k2-gift">Regalo listo</span> : null}</span>
            <small>{c.phone ?? 'Sin teléfono'} · {channels117[c.channel] ?? c.channel}</small>
          </span>
          {next ? (
            <span className="k2-end">
              <span className={`k2-when${state?.late ? ' late' : ''}`}>{deliveryShort(next.deliveryDate, today)}</span>
              {due > 0 ? <small className="k2-due">Resta <b>{formatMoney(due)}</b></small> : <small className={`k2-st k2-${state?.token ?? 'ap'}`}>{state?.word ?? 'Apartado'}</small>}
            </span>
          ) : null}
        </button>
        {!picker ? suggestionsFor(c.id).map((suggestion) => {
          const other = clientsById.get(suggestion.memberId);
          if (!other) return null;
          return (
            <button
              key={suggestion.suggestionId}
              ref={(node) => {
                if (node) suggestionRefs.current.set(suggestion.suggestionId, node);
                else suggestionRefs.current.delete(suggestion.suggestionId);
              }}
              type="button"
              className="clientSuggestion k2-suggestion"
              data-testid="client-profile-suggestion"
              aria-label={`Posible duplicado con ${other.name}. Comparar fichas`}
              onClick={() => openCompare(suggestion)}
            >
              <span>Posible duplicado con {other.name} · Comparar fichas</span>
            </button>
          );
        }) : null}
        {picker ? secondariesFor(c.id).map((secondary) => (
          <button
            key={`secondary-${secondary.id}`}
            type="button"
            className="clientRow clientSecondaryRow k2-row"
            data-testid="client-secondary-row"
            aria-label={`${secondary.name}, ficha secundaria de ${c.name}. Elegir ${c.name}`}
            onClick={() => choose(c.id)}
          >
            <span className="k2-face" aria-hidden="true"><span className="k2-ini">{clientInitials(secondary.name)}</span></span>
            <span className="k2-mid clientCopy"><span className="k2-name">{secondary.name}</span><small>{secondary.phone ?? 'Sin teléfono'} · {channels117[secondary.channel] ?? secondary.channel}</small></span>
          </button>
        )) : null}
      </Fragment>
    );
  };

  const listRows = picker || q.trim() ? sortClientsByName(rows) : rows;
  const nextByRow = new Map<string, OrderRecord | null>();
  for (const row of rows) nextByRow.set(row.id, nextLiveOrder(clientOrdersFor(row), today));
  const idsForClientId = (id: string): readonly string[] => {
    const record = clientsById.get(id);
    return record ? listIdsFor(record) : [id];
  };
  const busyRows = !picker && !q.trim()
    ? sortClientsByDelivery(rows.filter((c) => nextByRow.get(c.id) != null), props.people.orders, today, idsForClientId)
    : [];
  const restRows = !picker && !q.trim() ? rows.filter((c) => nextByRow.get(c.id) == null).sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }) || a.id.localeCompare(b.id)) : [];
  const splitPane = wide && !picker && !history && (mode === 'list' || mode === 'profile');
  const profileOpen = mode === 'profile' && selected;
  useEffect(() => {
    if (!splitPane) return;
    const el = listScrollRef.current;
    if (!el) return;
    if (listScrollTopRef.current > 0) el.scrollTop = listScrollTopRef.current;
  }, [splitPane]);
  useEffect(() => {
    if (splitPane) return;
    const sync = (): void => {
      try { setListStuck((typeof window !== 'undefined' ? window.scrollY : 0) > 8); } catch { /* Sin ventana real. */ }
    };
    sync();
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [splitPane, mode]);

  const listBody = (
    <>
      <div className={`k2-top${listStuck ? ' k2-stuck' : ''}`}>
        <div className="spread title k2-title">
          {splitPane && profileOpen ? <h2>Clientes</h2> : <h1>Clientes</h1>}
          <div className="actions k2-titleActions">
            {picker && props.selectedId != null ? <button type="button" className="btn light" data-testid="client-clear" onClick={() => props.pick?.(null)}>Sin cliente</button> : null}
            {picker ? <button type="button" className="btn light" data-testid="client-picker-close" aria-label="Cerrar selector de clientes" onClick={closePicker}>Cerrar</button> : null}
            <button type="button" className="link k2-new" data-testid="client-new" onClick={newClient}>+ Nuevo cliente</button>
          </div>
        </div>
        <div className="k2-searchWrap">
          <svg className="k2-searchIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.4-4.4" /></svg>
          <input
            ref={searchRef}
            type="search"
            className="clientSearch k2-search"
            data-testid="client-search"
            aria-label="Buscar nombre o teléfono"
            placeholder="Buscar nombre o teléfono"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div className="k2-listPane" onScroll={(event) => setListStuck(event.currentTarget.scrollTop > 8)}>
        {bin.notice}
        {projectionNotice ? <p className="clientProfilesStatus" role="status" data-testid="client-profiles-status">{projectionNotice}</p> : null}
        {!picker && !q.trim() && suggestionsVisible.length > 0 ? (
          <button type="button" className="k2-warn" data-testid="client-duplicate-summary" onClick={() => openCompare(suggestionsVisible[0]!)}>
            <span>
              <b>{suggestionsVisible.length === 1 ? '2 fichas con el mismo teléfono' : `${suggestionsVisible.length} pares de fichas con el mismo teléfono`}</b>
              <small>Revísalas para unirlas en una.</small>
            </span>
          </button>
        ) : null}
        <div className={`k2-results${picker ? ' k2-resultsPicker' : ''}`} data-testid="client-directory">
          <span className="k2-folderTab" aria-hidden="true">Directorio</span>
          <div data-testid="client-list" className="k2-list">
          {rows.length === 0 && live ? (
            q.trim() ? (
              <div className="k2-empty">
                <p>Ninguna clienta con «{q.trim()}».</p>
                <button
                  type="button"
                  className="link"
                  data-testid="client-search-clear"
                  onClick={() => { setQ(''); searchRef.current?.focus?.(); }}
                >Borrar búsqueda</button>
                <button type="button" className="link" onClick={newClient}>Nuevo cliente</button>
              </div>
            ) : <div className="msg">No hay clientes.</div>
          ) : picker || q.trim() ? (
            listRows.map(rowFor)
          ) : (
            <>
              {busyRows.length ? (
                <>
                  <h2 className="k2-grp">Con pedido en curso <span className="k2-cnt">{busyRows.length}</span></h2>
                  {busyRows.map(rowFor)}
                </>
              ) : null}
              {restRows.length ? (
                <>
                  <h2 className="k2-grp">{busyRows.length ? 'Las demás' : 'Todas'} <span className="k2-cnt">{restRows.length}</span></h2>
                  {restRows.map(rowFor)}
                </>
              ) : null}
            </>
          )}
          </div>
        </div>
      </div>
      {listHasReunification ? embeddedReunification(null, historyRecords) : null}
    </>
  );

  const compareReady = Boolean(compareSuggestion && comparePrimary && compareSecondary);
  const compareBody = mode === 'compare' && compareSuggestion ? (
    compareReady ? (
      <>
        {profileRecoveryNotice}
        <ClientReunification117
          primary={comparePrimary!}
          secondary={compareSecondary!}
          history={[]}
          split={null}
          busy={profileBusy}
          rejected={reunionNotice || null}
          joinBlockedReason={compareBlocked}
          undo={undoProp}
          {...reunionActions}
          onBack={closeCompare}
          onMerge={() => startJoin117(compareSuggestion)}
          onKeepSeparate={() => startKeepSeparate117(compareSuggestion)}
        />
      </>
    ) : (
      <section className="panel stack" aria-label="Comparar fichas" data-testid="client-compare-seals">
        <button type="button" className="btn light" disabled={profileBusy} onClick={closeCompare}>Volver a Clientes</button>
        {profileRecoveryNotice}
        {compareSealsError
          ? <p className="r-alert" role="alert">No se pudieron leer los sellos del Club.</p>
          : <p role="status">Leyendo sellos del Club…</p>}
      </section>
    )
  ) : null;

  const profileReunificationNode = profileHasReunification
    ? embeddedReunification(selected?.id ?? null, historyRecords)
    : null;

  const profileNode = mode === 'profile' && selected ? (
    <ClientProfile117
      client={selected}
      props={props}
      back={history ? props.cancel : toList}
      edit={startEdit}
      club={clubProps}
      aggregateClientIds={profileAggregateIds}
      reunification={profileReunificationNode}
      inSplit={splitPane}
      {...(toBin ? { toBin } : {})}
      {...(photoUndo?.id === selected.id ? { photoUndo: photoUndo.undo, onPhotoUndone: () => setPhotoUndo(null) } : {})}
      focusHeading={headingFocusId === selected.id}
      onHeadingFocused={() => setHeadingFocusId((current) => (current === selected.id ? null : current))}
      profileIntent={profileIntent && profileIntent.clientId === selected.id ? profileIntent : null}
      onProfileIntentHandled={(token) => {
        setProfileIntent((current) => (current !== null && current.token === token ? null : current));
      }}
    />
  ) : null;

  const normalBody = compareBody !== null
    ? compareBody
    : mode === 'form'
      ? <ClientForm117 people={props.people} original={ed} seed={seed} close={closeForm} saved={saved} requestCloseRef={formCloseRef} />
      : profileNode
        ? profileNode
      : mode === 'reward' && selected && hasClub
        ? (clubState === 'loading' && club === null
          ? <p role="status">Cargando el jardín…</p>
          : <Reward117 key={`${selected.id}-${club?.cardNumber ?? 0}`} name={selected.name} club={club?.clientId === selected.id ? club : null} back={toProfile} confirm={redeem} />)
      : mode === 'profile' && history
        ? (
          <div className='msg warn' role='alert'>
            <div>No se encontró el cliente seleccionado.</div>
            <button type='button' onClick={props.cancel}>Volver</button>
          </div>
        )
        : listBody;

  const splitBody = (
    <div className="k12-split">
      <div
        className="k12-lista"
        ref={listScrollRef}
        onScroll={(event) => {
          listScrollTopRef.current = event.currentTarget.scrollTop;
          setListStuck(event.currentTarget.scrollTop > 8);
        }}
      >{listBody}</div>
      <section className={`k12-ficha${profileNode ? '' : ' k12-nada'}`} aria-label={profileNode && selected ? `Ficha de ${selected.name}` : 'Ficha'}>
        {profileNode ?? (
          <div className="k12-nada-in">
            <p className="k12-nada-t">Elige una clienta</p>
            <p className="small">Su ficha abre aquí, sin perder la lista.</p>
          </div>
        )}
      </section>
    </div>
  );

  const body = splitPane ? splitBody : normalBody;

  return (
    <div className="answer117 people117 k118">
      <style>{answerStyle117 + clientStyle117 + clientPortraitStyle117 + clientProfilesStyle117 + clubStyle117 + binStyle555 + clientV118Style}</style>
      <div className="wrap">
        {dialog ? (
          <dialog ref={dlg} className='clientDialog' aria-label={mode === 'form' ? 'Formulario de cliente' : history ? 'Historial del cliente' : picker ? 'Selector de clientes' : 'Clientes'} style={{ maxHeight: '90vh', overflowY: 'auto' }} onCancel={(e) => { e.preventDefault(); dialogCancel(); }}>
            {err ? <div className='msg warn' role='alert'>{err}</div> : null}
            {body}
          </dialog>
        ) : body}
        {bin.sheet}
      </div>
    </div>
  );
}
