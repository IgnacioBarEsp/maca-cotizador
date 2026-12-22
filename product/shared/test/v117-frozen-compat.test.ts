import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../src/domain/seed';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import type { LocalRecord } from '../src/protocol/store';
import type { Fields } from '../src/protocol/types';
import { encodeCalendarMeta118, encodePageMeta118, readCalendarMeta118, readPageMeta118 } from '../src/domain/sidecars118';
import { buildPublicPage117 } from '../src/domain/public-page117';
import {
  defaultDates547 as frozenDefaultDates547,
  encodeDates547 as frozenEncodeDates547,
  readDates547 as frozenReadDates547,
} from './fixtures/v117/dates117';
import {
  checkModelPage117 as frozenCheckModelPage117,
  checkPagePosts117 as frozenCheckPagePosts117,
  checkSettingPage117 as frozenCheckSettingPage117,
  readModelPage117 as frozenReadModelPage117,
  readPagePosts117 as frozenReadPagePosts117,
  readSettingPage117 as frozenReadSettingPage117,
  type ModelPage117 as FrozenModelPage117,
  type PagePost117 as FrozenPagePost117,
  type SettingPage117 as FrozenSettingPage117,
} from './fixtures/v117/page117';
import datesRaw from './fixtures/v117/dates117.ts?raw';
import pageRaw from './fixtures/v117/page117.ts?raw';
import pinned from './fixtures/v117/pinned.json';

// Copias congeladas de v1.17 (commit 9dad1011), fijadas por SHA-256 en pinned.json. No son las funciones actuales.
const FROZEN_ENTITIES_117 = ['setting', 'material', 'model', 'client', 'quote', 'order', 'payment', 'redemption'] as const;
const FROZEN_DATE_SHA256 = '4e2d6fd67830da49d657be7ee35b0f4188d0cdb4265a19fbf1e28f882521de9c';
const FROZEN_PAGE_SHA256 = 'd8c91dbf85422ee205244d06e272845dbf0d2ad953351faffc844528ff11edaf';
const frozenRead = (records: readonly LocalRecord[]) => {
  const known = records.filter((record) => !record.deleted && (FROZEN_ENTITIES_117 as readonly string[]).includes(record.entity));
  const setting = known.find((record) => record.entity === 'setting' && record.id === SETTING_ID);
  const models = known.filter((record) => record.entity === 'model');
  const pageValid = setting ? frozenCheckSettingPage117(setting.fields.page117) === null : false;
  const postsValid = setting ? frozenCheckPagePosts117(setting.fields.pagePosts117) === null : false;
  return {
    known,
    setting,
    models,
    dates: setting ? frozenReadDates547(setting.fields.dates117) : null,
    page: setting && pageValid ? frozenReadSettingPage117(setting.fields.page117) : null,
    posts: setting && postsValid ? frozenReadPagePosts117(setting.fields.pagePosts117) : [],
    modelPages: models.map((entry) => frozenCheckModelPage117(entry.fields.page117) === null
      ? frozenReadModelPage117(entry.fields.page117)
      : null),
  } satisfies {
    known: LocalRecord[];
    setting?: LocalRecord;
    models: LocalRecord[];
    dates: unknown;
    page: FrozenSettingPage117 | null;
    posts: FrozenPagePost117[];
    modelPages: (FrozenModelPage117 | null)[];
  };
};

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text.replace(/\r\n/g, '\n'));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const KEY_A = 'a'.repeat(32);
const KEY_B = 'b'.repeat(32);
const js = (value: unknown) => JSON.stringify(value);

function record(entity: LocalRecord['entity'], id: string, fields: Fields, seq: number): LocalRecord {
  return { entity, id, revision: 1, lastOpId: null, updatedBy: 'ficticio', seq, deleted: false, fields };
}

const review = { id: 'r1', key: KEY_A, alt: 'Reseña ficticia original', visible: true };

async function seeded(): Promise<MemoryRecordStore> {
  const store = new MemoryRecordStore();
  await store.applyPullPage([
    record('setting', SETTING_ID, {
      ...SEED_SETTINGS,
      dates117: frozenEncodeDates547(frozenDefaultDates547()),
      page117: js({ prices: 'off', reviews: [review] }),
    }, 1),
    record('model', 'ramo-1', {
      createdBy: 'ficticio', createdAt: '2026-11-13T18:00:00Z', name: 'Ramo ficticio', active: true,
      recipe: js([{ materialId: 'mat-1', measure: 'unidad', qty: '1', alternatives: [] }]),
      page117: js({ visible: true }),
    }, 2),
    record('calendarMeta118', 'global', encodeCalendarMeta118({ version: 1, removedAnnual: ['navidad'] }), 3),
    record('pageMeta118', 'global', encodePageMeta118({
      version: 1,
      featuredReviewId: 'r1',
      reviews: [{ id: 'r1', key: KEY_A, source: 'whatsapp', quote: 'Cita ficticia de la reseña', tag: 'Pedido ficticio', background: '#F5E6D8' }],
    }), 4),
  ], {});
  return store;
}

function publicPage(store: MemoryRecordStore) {
  const records = new Map<string, LocalRecord>();
  return (async () => {
    for (const item of await store.listRecords()) records.set(`${item.entity}:${item.id}`, item);
    const setting = records.get(`setting:${SETTING_ID}`)!.fields;
    const meta = records.get('pageMeta118:global');
    return buildPublicPage117({
      models: [...records.values()].filter((entry) => entry.entity === 'model' && !entry.deleted).map((entry) => ({ id: entry.id, fields: entry.fields })),
      setting,
      materials: new Map(),
      blockedKeys: new Set(),
      pageMeta: meta ? meta.fields : null,
      now: '2026-12-18T22:00:00Z',
    });
  })();
}

describe('compatibilidad con lector/escritor v1.17 congelados (#653)', () => {
  it('las copias congeladas v1.17 coinciden con su fuente y los hashes fijados', async () => {
    expect(pinned.sourceCommit).toBe('9dad101118bb4c7fe3e72e03647bb65e3f1a08f2');
    expect(pinned.files['dates117.ts']?.sha256).toBe(FROZEN_DATE_SHA256);
    expect(pinned.files['page117.ts']?.sha256).toBe(FROZEN_PAGE_SHA256);
    expect(await sha256Hex(datesRaw)).toBe(FROZEN_DATE_SHA256);
    expect(await sha256Hex(pageRaw)).toBe(FROZEN_PAGE_SHA256);
    expect(frozenReadDates547(frozenEncodeDates547(frozenDefaultDates547()))).toEqual(frozenDefaultDates547());
    expect(frozenCheckSettingPage117(JSON.stringify({ prices: 'off' }))).toBeNull();
  });

  it('el lector v1.17 recibe pull con canónicos nuevos y laterales sin fallar y lee lo mismo', async () => {
    const store = await seeded();
    const pulled = frozenRead(await store.listRecords());
    expect(pulled.known.some((entry) => entry.entity === 'calendarMeta118' || entry.entity === 'pageMeta118')).toBe(false);
    expect(pulled.dates?.enabled).toBe(false);
    expect(pulled.dates?.annual).toHaveLength(8);
    expect((pulled.page?.reviews as PageReviewLike[] | undefined)?.length).toBe(1);
    expect(pulled.models).toHaveLength(1);
    // Los laterales siguen guardados intactos en el almacén genérico.
    expect(await store.getRecord('calendarMeta118', 'global')).toMatchObject({ revision: 1 });
    expect(await store.getRecord('pageMeta118', 'global')).toMatchObject({ revision: 1 });
  });

  it('el escritor v1.17 actualiza canónicos y conserva id, versión y contenido de los laterales', async () => {
    const store = await seeded();
    const beforeCalendar = await store.getRecord('calendarMeta118', 'global');
    const beforeMeta = await store.getRecord('pageMeta118', 'global');
    const setting = (await store.getRecord('setting', SETTING_ID))!;
    const dates = frozenDefaultDates547();
    dates.enabled = true;
    // Old writer only knows setting.fields and never emits a sidecar operation.
    await store.applyPullPage([{
      ...setting,
      revision: 2,
      seq: 5,
      fields: {
        ...setting.fields,
        dates117: frozenEncodeDates547(dates),
        page117: js({ prices: 'off', reviews: [{ ...review, alt: 'Reseña ficticia editada por v1.17' }] }),
      },
    }], {});
    expect(await store.getRecord('calendarMeta118', 'global')).toEqual(beforeCalendar);
    expect(await store.getRecord('pageMeta118', 'global')).toEqual(beforeMeta);
    const page = await publicPage(store);
    // The metadata still binds by id+key after the old edit and the retired fixed date remains hidden to the new reader.
    expect(page.reviews).toEqual([{
      key: KEY_A, alt: 'Reseña ficticia editada por v1.17', id: 'r1', source: 'whatsapp', quote: 'Cita ficticia de la reseña', tag: 'Pedido ficticio', background: '#F5E6D8',
    }]);
    expect(page.featuredReviewId).toBe('r1');
    expect(readCalendarMeta118((await store.getRecord('calendarMeta118', 'global'))!.fields)?.removedAnnual).toEqual(['navidad']);
  });

  it('si v1.17 cambia la clave o quita la reseña, el lateral queda huérfano y nunca se publica parcial', async () => {
    const store = await seeded();
    const setting = (await store.getRecord('setting', SETTING_ID))!;
    await store.applyPullPage([{
      ...setting,
      revision: 2,
      seq: 5,
      fields: { ...setting.fields, page117: js({ prices: 'off', reviews: [{ ...review, key: KEY_B }] }) },
    }], {});
    const page = await publicPage(store);
    expect(page.reviews).toEqual([{ key: KEY_B, alt: review.alt, id: 'r1' }]);
    expect(page.featuredReviewId).toBe('r1');
    expect(JSON.stringify(page)).not.toContain('Cita ficticia');
    // Removed review: nothing of it or its metadata/featured id may leak.
    await store.applyPullPage([{
      ...setting,
      revision: 3,
      seq: 6,
      fields: { ...setting.fields, page117: js({ prices: 'off', reviews: [] }) },
    }], {});
    const empty = await publicPage(store);
    expect(empty.reviews).toEqual([]);
    expect(empty.featuredReviewId).toBeUndefined();
    expect(JSON.stringify(empty)).not.toContain('r1');
    expect(await store.getRecord('pageMeta118', 'global')).not.toBeNull();
  });

  it('rollback solo de código y re-despliegue: IDs/versiones estables, sin instantánea ni pérdida', async () => {
    const store = await seeded();
    // Rollback: the frozen v1.17 reader ignores laterals while reading canonical data.
    const rolledBack = frozenRead(await store.listRecords());
    expect(rolledBack.page?.prices).toBe('off');
    expect(readPageMeta118((await store.getRecord('pageMeta118', 'global'))!.fields)?.version).toBe(1);
    // Old edit after the rollback remains when the new version is deployed again.
    const setting = (await store.getRecord('setting', SETTING_ID))!;
    await store.applyPullPage([{ ...setting, revision: 2, seq: 5, fields: { ...setting.fields, page117: js({ prices: 'some', reviews: [review] }) } }], {});
    const page = await publicPage(store);
    expect(page.reviews[0]?.quote).toBe('Cita ficticia de la reseña');
    expect(page.featuredReviewId).toBe('r1');
    // Invalid/future lateral versions are ignored by the new reader and never crash.
    const future = record('pageMeta118', 'global', { version: 2, reviews: '[]' }, 7);
    expect(readPageMeta118(future.fields)).toBeNull();
    expect(readCalendarMeta118({ version: 2, removedAnnual: '[]' })).toBeNull();
    expect(await store.getRecord('calendarMeta118', 'global')).not.toBeNull();
  });

  it('dos sesiones concurrentes: canónico y lateral cambian por separado y el lector v1.17 congelado no los mezcla', async () => {
    const store = await seeded();
    const setting = (await store.getRecord('setting', SETTING_ID))!;
    const meta = (await store.getRecord('pageMeta118', 'global'))!;
    // Sesión A: cambia el canónico (oculta r1, agrega r2 visible).
    const reviewsA = [
      { id: 'r1', key: KEY_A, alt: 'Reseña ficticia original', visible: false },
      { id: 'r2', key: KEY_B, alt: 'Reseña ficticia nueva', visible: true },
    ];
    await store.applyPullPage([{
      ...setting,
      revision: 2,
      seq: 5,
      updatedBy: 'D1',
      fields: { ...setting.fields, page117: js({ prices: 'off', reviews: reviewsA }) },
    }], {});
    // Sesión B: actualiza el lateral, conservando r1 oculto y destacando r2.
    const metaB = encodePageMeta118({
      version: 1,
      featuredReviewId: 'r2',
      reviews: [
        { id: 'r1', key: KEY_A, source: 'whatsapp', quote: 'Cita ficticia de r1', tag: 'Pedido ficticio' },
        { id: 'r2', key: KEY_B, source: 'instagram', quote: 'Cita ficticia de r2', tag: 'Graduación ficticia', background: '#F5E6D8' },
      ],
    });
    await store.applyPullPage([{
      ...meta,
      revision: 2,
      seq: 6,
      updatedBy: 'D2',
      fields: metaB,
    }], {});
    const frozen = frozenRead(await store.listRecords());
    expect(frozen.page?.reviews).toEqual(reviewsA);
    expect(frozen.known.some((entry) => entry.entity === 'pageMeta118' || entry.entity === 'calendarMeta118')).toBe(false);
    const page = await publicPage(store);
    expect(page.reviews).toEqual([{
      key: KEY_B, alt: 'Reseña ficticia nueva', id: 'r2', source: 'instagram',
      quote: 'Cita ficticia de r2', tag: 'Graduación ficticia', background: '#F5E6D8',
    }]);
    expect(page.featuredReviewId).toBe('r2');
    expect(JSON.stringify(page)).not.toContain('r1');
    expect(JSON.stringify(page)).not.toContain('Cita ficticia de r1');
  });
});

type PageReviewLike = { id: string; key: string };
