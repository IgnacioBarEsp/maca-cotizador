import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLIENT_PROFILES_JOIN_PATH117,
  CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  CLIENT_PROFILES_PATH117,
  CLIENT_PROFILES_SPLIT_PATH117,
  CLIENT_PROFILES_UNDO_PATH117,
} from '../../../shared/src/domain/client-profiles-api117';
import {
  MATERIAL_MERGE_PATH117,
  MATERIAL_MERGE_PREVIEW_PATH117,
} from '../../../shared/src/domain/material-merge-api117';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';
import { AccountClient, ClientProfilesError, MaterialMergeError } from './identity';

const BASE = 'https://maca.test';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function mockedClient(credential: string | null = 'device-credential') {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => jsonResponse({}));
  vi.stubGlobal('fetch', fetchMock);
  const client = new AccountClient(BASE, () => credential);
  return { fetchMock, client };
}

function lastCall(fetchMock: { mock: { calls: unknown[][] } }): { url: string; init: RequestInit } {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error('fetch was not called');
  return { url: call[0] as string, init: call[1] as RequestInit };
}

const MERGE_HEADERS = {
  authorization: 'Device device-credential',
  'content-type': 'application/json',
  'x-protocol-version': String(PROTOCOL_VERSION),
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AccountClient material merges (#609)', () => {
  it('previews with the shared route, JSON body and protocol header', async () => {
    const response = { previewToken: 'preview-1', preview: {} };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(response));
    const request = { sourceId: 'mat-1', targetId: 'mat-2', name: 'Insumo fusionado' };

    await expect(client.previewMaterialMerge(request)).resolves.toEqual(response);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${MATERIAL_MERGE_PREVIEW_PATH117}`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(request));
    expect(init.headers).toEqual(MERGE_HEADERS);
  });

  it('confirms with the UI-generated opId unchanged and reuses it on retry', async () => {
    const response = { status: 'applied', receipt: { opId: 'ui-op-1' } };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValue(jsonResponse(response));
    const request = { previewToken: 'preview-1', opId: 'ui-op-1' };

    await expect(client.confirmMaterialMerge(request)).resolves.toEqual(response);
    await expect(client.confirmMaterialMerge(request)).resolves.toEqual(response);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const call of fetchMock.mock.calls) {
      expect(call[0]).toBe(`${BASE}${MATERIAL_MERGE_PATH117}`);
      const init = call[1] as RequestInit;
      expect(init.method).toBe('POST');
      expect(init.body).toBe(JSON.stringify(request));
      expect(JSON.parse(String(init.body))).toMatchObject({ opId: 'ui-op-1' });
      expect(init.headers).toEqual(MERGE_HEADERS);
    }
  });

  it('lists receipts with GET and no body', async () => {
    const receipts = [{ opId: 'ui-op-1' }];
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(receipts));

    await expect(client.listMaterialMerges()).resolves.toEqual(receipts);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${MATERIAL_MERGE_PATH117}`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.headers).toEqual(MERGE_HEADERS);
  });

  it('undoes the receipt in the encoded path with only undoOpId and reuses it on retry', async () => {
    const response = { status: 'applied', receipt: { opId: 'ui-undo-1' } };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValue(jsonResponse(response));
    const mergeOpId = 'ui-op/1 con espacios';
    const request = { undoOpId: 'ui-undo-1' };

    await expect(client.undoMaterialMerge(mergeOpId, request)).resolves.toEqual(response);
    await expect(client.undoMaterialMerge(mergeOpId, request)).resolves.toEqual(response);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const call of fetchMock.mock.calls) {
      expect(call[0]).toBe(`${BASE}${MATERIAL_MERGE_PATH117}/${encodeURIComponent(mergeOpId)}/undo`);
      const init = call[1] as RequestInit;
      expect(init.method).toBe('POST');
      expect(init.body).toBe(JSON.stringify({ undoOpId: 'ui-undo-1' }));
      expect(JSON.parse(String(init.body))).toEqual(request);
      expect(init.headers).toEqual(MERGE_HEADERS);
    }
  });

  it('preserves the typed merge_conflict reason and diagnostics', async () => {
    const payload = {
      error: 'bad_request',
      reason: 'merge_conflict',
      message: 'Otra persona cambió el material.',
      diagnostics: ['target revision changed'],
      epoch: 'epoch-1',
      restoredAtSeq: 12,
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(payload, 409));

    const error = await client.confirmMaterialMerge({ previewToken: 'p', opId: 'o' }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(MaterialMergeError);
    expect(error).toMatchObject({
      name: 'MaterialMergeError',
      status: 409,
      error: 'bad_request',
      code: 'bad_request',
      reason: 'merge_conflict',
      conflict: true,
      deleted: false,
      message: payload.message,
      diagnostics: payload.diagnostics,
      epoch: payload.epoch,
      restoredAtSeq: 12,
      body: payload,
    });
  });

  it('preserves a revoked account and deleted reason', async () => {
    const payload = { error: 'device_revoked', revoked: 'account', reason: 'deleted' };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(payload, 401));

    const error = await client.listMaterialMerges().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(MaterialMergeError);
    expect(error).toMatchObject({
      status: 401,
      error: 'device_revoked',
      code: 'device_revoked',
      revoked: 'account',
      reason: 'deleted',
      deleted: true,
      conflict: false,
      body: payload,
    });
  });

  it('does not call the server without the linked device credential', async () => {
    const { fetchMock, client } = mockedClient(null);

    await expect(client.previewMaterialMerge({ sourceId: 'a', targetId: 'b' })).rejects.toThrow('Entra con tu cuenta primero.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

const PROFILE_HEADERS = MERGE_HEADERS;
const PROFILE_PRIMARY = { id: 'client-1', revision: 3, groupId: null, groupRevision: 0 };
const PROFILE_MEMBER = { id: 'client-2', revision: 4, groupId: null, groupRevision: 0 };
const PROFILE_RESULT = { status: 'applied', receipt: { opId: 'profile-op-1' } };

describe('AccountClient client profiles (#629)', () => {
  it('reads the projection with GET, the shared route, Device session and protocol header', async () => {
    const projection = {
      workshop: 'taller-1',
      epoch: 'epoch-1',
      baseSeq: 12,
      profiles: [],
      groups: [],
      suggestions: [],
      separations: [],
      receipts: [],
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(projection));

    await expect(client.clientProfileProjection()).resolves.toEqual(projection);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${CLIENT_PROFILES_PATH117}`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.headers).toEqual(PROFILE_HEADERS);
  });

  it('joins with the shared route and keeps opId, epoch and peers exact', async () => {
    const request = {
      opId: 'join-op-1',
      epoch: 'epoch-1',
      primary: PROFILE_PRIMARY,
      member: PROFILE_MEMBER,
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(PROFILE_RESULT));

    await expect(client.join(request)).resolves.toEqual(PROFILE_RESULT);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${CLIENT_PROFILES_JOIN_PATH117}`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(request));
    expect(init.headers).toEqual(PROFILE_HEADERS);
  });

  it('keeps separate with the shared route and exact request body', async () => {
    const request = {
      opId: 'keep-op-1',
      epoch: 'epoch-1',
      primary: PROFILE_PRIMARY,
      member: PROFILE_MEMBER,
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(PROFILE_RESULT));

    await expect(client.keepSeparate(request)).resolves.toEqual(PROFILE_RESULT);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${CLIENT_PROFILES_KEEP_SEPARATE_PATH117}`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(request));
    expect(init.headers).toEqual(PROFILE_HEADERS);
  });

  it('splits with the shared route and exact member revisions', async () => {
    const request = {
      opId: 'split-op-1',
      epoch: 'epoch-1',
      groupId: 'group-1',
      groupRevision: 5,
      members: [
        { id: 'client-1', revision: 3 },
        { id: 'client-2', revision: 4 },
      ],
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(PROFILE_RESULT));

    await expect(client.split(request)).resolves.toEqual(PROFILE_RESULT);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${CLIENT_PROFILES_SPLIT_PATH117}`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(request));
    expect(init.headers).toEqual(PROFILE_HEADERS);
  });

  it('undoes with the shared route and keeps opId, undoOpId and epoch exact', async () => {
    const request = { opId: 'join-op-1', undoOpId: 'undo-op-1', epoch: 'epoch-1' };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(PROFILE_RESULT));

    await expect(client.undo(request)).resolves.toEqual(PROFILE_RESULT);

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${BASE}${CLIENT_PROFILES_UNDO_PATH117}`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(request));
    expect(init.headers).toEqual(PROFILE_HEADERS);
  });

  it('preserves a typed refusal with its structured reason, epoch and restored sequence', async () => {
    const payload = {
      error: 'bad_request',
      reason: 'epoch_changed',
      message: 'La época cambió.',
      epoch: 'epoch-2',
      restoredAtSeq: 42,
    };
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse(payload, 409));

    const error = await client.join({
      opId: 'join-op-1',
      epoch: 'epoch-1',
      primary: PROFILE_PRIMARY,
      member: PROFILE_MEMBER,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ClientProfilesError);
    expect(error).toMatchObject({
      name: 'ClientProfilesError',
      status: 409,
      error: 'bad_request',
      code: 'bad_request',
      reason: 'epoch_changed',
      message: payload.message,
      epoch: payload.epoch,
      restoredAtSeq: 42,
      body: payload,
    });
  });

  it('does not silently succeed on an invalid success body', async () => {
    const { fetchMock, client } = mockedClient();
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'applied' }));

    const error = await client.split({
      opId: 'split-op-1',
      epoch: 'epoch-1',
      groupId: 'group-1',
      groupRevision: 5,
      members: [{ id: 'client-1', revision: 3 }],
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ClientProfilesError);
    expect(error).toMatchObject({
      status: 200,
      error: 'server_error',
      reason: 'server_error',
    });
  });

  it('does not call the server without the linked device credential for profiles', async () => {
    const { fetchMock, client } = mockedClient(null);

    await expect(client.clientProfileProjection()).rejects.toThrow('Entra con tu cuenta primero.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
