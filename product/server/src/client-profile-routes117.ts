// #629 · Rutas autenticadas aditivas de fichas reunidas. No cambian `/api/v1/push` ni los
// registros `client`: la app p7 sigue leyendo las mismas fichas y el taller nuevo consulta esta
// proyección para membresías, fuentes, uniones previas y recibos sin datos personales.

import {
  CLIENT_PROFILES_JOIN_PATH117,
  CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  CLIENT_PROFILES_PATH117,
  CLIENT_PROFILES_SPLIT_PATH117,
  CLIENT_PROFILES_UNDO_PATH117,
  type ClientProfileErrorReason117,
  type ClientProfileProjectionResponse117,
  type ClientProfileResultResponse117,
} from '../../shared/src/domain/client-profiles-api117';
import { currentEpoch } from './auth';
import {
  joinClientProfiles117,
  keepClientProfilesSeparate117,
  readClientProfilesProjection117,
  splitClientProfiles117,
  undoClientProfileOperation117,
  type ClientProfileStoreResult117,
} from './client-profile-store117';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';

async function epochMeta(env: Env): Promise<{ epoch?: string; restoredAtSeq?: number }> {
  try {
    const current = await currentEpoch(env);
    return { epoch: current.epoch, restoredAtSeq: current.restoredAtSeq };
  } catch {
    return {};
  }
}

async function toResponse117(
  env: Env,
  result: ClientProfileStoreResult117,
): Promise<ClientProfileResultResponse117> {
  if ('receipt' in result) {
    return { status: result.status, receipt: result.receipt };
  }
  const reason = result.reason as ClientProfileErrorReason117;
  const message = result.message;
  if (result.status === 'not_found') {
    throw new HttpError('not_found', { ...(message === undefined ? {} : { message }), reason } as never);
  }
  if (result.status === 'invalid') {
    if (reason === 'session_revoked' || reason === 'forbidden') {
      throw new HttpError('not_allowed', { ...(message === undefined ? {} : { message }), reason } as never);
    }
    if (reason === 'client_not_found') {
      throw new HttpError('not_found', { ...(message === undefined ? {} : { message }), reason } as never);
    }
    throw new HttpError('bad_request', { ...(message === undefined ? {} : { message }), reason } as never);
  }
  if (reason === 'workshop_mismatch') {
    throw new HttpError('not_allowed', { ...(message === undefined ? {} : { message }), reason } as never);
  }
  if (reason === 'server_error') throw new HttpError('server_error');
  if (reason === 'club_attribution_insufficient') {
    throw new HttpError('bad_request', {
      message: message ?? 'El Club no puede atribuir los sellos con seguridad; no se cambió la membresía.',
      reason,
    } as never);
  }
  if (reason === 'already_grouped' || reason === 'already_separate' || reason === 'not_grouped'
    || reason === 'not_eligible' || reason === 'client_gone' || reason === 'client_anonymized' || reason === 'client_in_papelera') {
    throw new HttpError('bad_request', { ...(message === undefined ? {} : { message }), reason } as never);
  }
  if (reason === 'epoch_changed') {
    const meta = await epochMeta(env);
    throw new HttpError('epoch_changed', {
      ...(message === undefined ? {} : { message }),
      reason,
      ...meta,
    } as never);
  }
  throw new HttpError('bad_request', { ...(message === undefined ? {} : { message }), reason } as never);
}

export async function readClientProfiles117(env: Env): Promise<ClientProfileProjectionResponse117> {
  return readClientProfilesProjection117(env);
}

export async function joinClientProfilesRoute117(
  env: Env,
  device: DeviceContext,
  body: unknown,
): Promise<ClientProfileResultResponse117> {
  return toResponse117(env, await joinClientProfiles117(env, device, body));
}

export async function keepClientProfilesSeparateRoute117(
  env: Env,
  device: DeviceContext,
  body: unknown,
): Promise<ClientProfileResultResponse117> {
  return toResponse117(env, await keepClientProfilesSeparate117(env, device, body));
}

export async function splitClientProfilesRoute117(
  env: Env,
  device: DeviceContext,
  body: unknown,
): Promise<ClientProfileResultResponse117> {
  return toResponse117(env, await splitClientProfiles117(env, device, body));
}

export async function undoClientProfileOperationRoute117(
  env: Env,
  device: DeviceContext,
  body: unknown,
): Promise<ClientProfileResultResponse117> {
  return toResponse117(env, await undoClientProfileOperation117(env, device, body));
}

export const CLIENT_PROFILES_ROUTES117 = {
  read: CLIENT_PROFILES_PATH117,
  join: CLIENT_PROFILES_JOIN_PATH117,
  keepSeparate: CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  split: CLIENT_PROFILES_SPLIT_PATH117,
  undo: CLIENT_PROFILES_UNDO_PATH117,
} as const;
