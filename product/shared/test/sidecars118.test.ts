import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547, readDates547 } from '../src/domain/dates117';
import { checkSettingPage117, type PageReview117 } from '../src/domain/page117';
import {
  CALENDAR_META_ENTITY_118,
  PAGE_META_ENTITY_118,
  SIDECAR_ID_118,
  encodeCalendarMeta118,
  encodePageMeta118,
  emptyPageMeta118,
  mergeCalendarDates118,
  readCalendarMeta118,
  readPageMeta118,
  resolveFeaturedReview118,
  reviewMeta118For,
  toggleRetiredAnnual118,
} from '../src/domain/sidecars118';
import { buildPublicPage117, type PublicPageInput117 } from '../src/domain/public-page117';
import { checkModelPage117, checkPagePosts117 } from '../src/domain/page117';
import { validateRecord } from '../src/domain/dictionary';
import { permissionFor } from '../src/domain/accounts';

const KEY_A = 'a'.repeat(32);
const KEY_B = 'b'.repeat(32);
const js = (value: unknown) => JSON.stringify(value);

describe('sidecars versionados v1.18', () => {
  it('calendarMeta118 solo guarda ids fijos únicos con versión 1 y nunca cambia dates117', () => {
    const canonical = defaultDates547();
    const original = encodeDates547(canonical);
    const fields = encodeCalendarMeta118({ version: 1, removedAnnual: ['navidad'] });
    expect(validateRecord(CALENDAR_META_ENTITY_118, fields)).toBeNull();
    const meta = readCalendarMeta118(fields)!;
    expect(meta.removedAnnual).toEqual(['navidad']);
    expect(mergeCalendarDates118(canonical, meta).annual.some((entry) => entry.id === 'navidad')).toBe(false);
    expect(mergeCalendarDates118(canonical, meta).annual.filter((entry) => entry.custom)).toEqual(canonical.annual.filter((entry) => entry.custom));
    expect(encodeDates547(canonical)).toBe(original);
    expect(readDates547(original)?.annual).toHaveLength(8);
    expect(toggleRetiredAnnual118(meta, 'navidad', false).removedAnnual).toEqual([]);
    expect(toggleRetiredAnnual118(meta, 'valentin', true).removedAnnual).toEqual(['valentin', 'navidad']);
  });

  it('rechaza versión, ids, duplicados, tipos y claves desconocidas', () => {
    const badFields = [
      { version: 2, removedAnnual: '[]' },
      { version: 1, removedAnnual: js(['inventada']) },
      { version: 1, removedAnnual: js(['navidad', 'navidad']) },
      { version: 1, removedAnnual: '{}' },
      { version: 1, removedAnnual: '[]', extra: true },
    ];
    for (const fields of badFields) {
      expect(validateRecord(CALENDAR_META_ENTITY_118, fields as never), js(fields)).not.toBeNull();
      expect(readCalendarMeta118(fields as never)).toBeNull();
    }
    expect(readCalendarMeta118({ version: 1, removedAnnual: '{"roto":true}' })).toBeNull();
    expect(checkModelPage117(js({ visible: true }))).toBeNull();
  });

  it('pageMeta118 valida límites, metadatos, color, red y no admite costos ni claves extra', () => {
    const valid = encodePageMeta118({
      version: 1,
      featuredReviewId: 'r1',
      reviews: [{
        id: 'r1', key: KEY_A, source: 'whatsapp', quote: 'Cita ficticia', tag: 'Pedido ficticio', background: '#F5E6D8',
      }],
    });
    expect(validateRecord(PAGE_META_ENTITY_118, valid)).toBeNull();
    expect(readPageMeta118(valid)).toMatchObject({ version: 1, featuredReviewId: 'r1' });
    expect(readPageMeta118({ version: 2, reviews: '[]' })).toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A, costCents: 500 }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A, quote: 'x'.repeat(261) }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A, tag: 'x'.repeat(41) }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A, background: 'rojo' }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A, source: 'tiktok' }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: 'x' }]) })).not.toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { version: 1, reviews: js([{ id: 'r1', key: KEY_A }, { id: 'r1', key: KEY_B }]) })).not.toBeNull();
    const marked = encodePageMeta118({ version: 1, publishedBouquets: true, reviews: [] });
    expect(marked.publishedBouquets).toBe(true);
    expect(validateRecord(PAGE_META_ENTITY_118, marked)).toBeNull();
    expect(readPageMeta118(marked)).toMatchObject({ version: 1, publishedBouquets: true });
    expect(readPageMeta118({ ...marked, publishedBouquets: 'sA-' })).toBeNull();
    expect(validateRecord(PAGE_META_ENTITY_118, { ...marked, publishedBouquets: 'sA-' })).not.toBeNull();
  });

  it('los laterales exigen permiso catalogo y página canónica sigue estricta', () => {
    expect(permissionFor(CALENDAR_META_ENTITY_118)).toBe('catalogo');
    expect(permissionFor(PAGE_META_ENTITY_118)).toBe('catalogo');
    expect(SIDECAR_ID_118).toBe('global');
    expect(emptyPageMeta118()).toEqual({ version: 1, reviews: [] });
    const page = {
      prices: 'off' as const,
      reviews: [
        { id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true },
        { id: 'r2', key: KEY_B, alt: 'Reseña oculta', visible: false },
      ],
    };
    expect(checkSettingPage117(js(page))).toBeNull();
    expect(checkSettingPage117(js({ ...page, reviews: [{ ...page.reviews[0], source: 'whatsapp' }] }))).toBe('reseña');
    expect(checkPagePosts117(js([]))).toBeNull();
  });

  it('los metadatos solo aplican a la reseña canónica con mismo id y key; destacada oculta no sale', () => {
    const reviews: PageReview117[] = [
      { id: 'r1', key: KEY_A, alt: 'Reseña ficticia visible', visible: true },
      { id: 'r2', key: KEY_B, alt: 'Reseña ficticia oculta', visible: false },
    ];
    const meta = {
      version: 1 as const,
      featuredReviewId: 'r2',
      reviews: [
        { id: 'r1', key: KEY_A, source: 'instagram' as const, quote: 'Cita visible ficticia', tag: 'Pedido visible', background: '#F5E6D8' },
        { id: 'r2', key: KEY_B, source: 'whatsapp' as const, quote: 'Cita oculta que no debe salir', tag: 'Pedido oculto' },
      ],
    };
    expect(reviewMeta118For(reviews[0]!, meta)?.quote).toBe('Cita visible ficticia');
    expect(reviewMeta118For({ id: 'r1', key: KEY_B }, meta)).toBeUndefined();
    expect(resolveFeaturedReview118(reviews, meta)).toBe('r1');
    expect(resolveFeaturedReview118(reviews.slice(1), meta)).toBeNull();

    const setting = {
      factors: js([{ id: 'f1', label: 'Base', multiplier: '2.6', isBase: true }]),
      depositPercent: 50, leadTimeHours: 48, shifts: '[]', cancelWindowHours: 24, settleBeforeShipping: true,
      zones: '[]', retentionClientMonths: 24, retentionRecipientDays: 90, retentionOpenQuoteDays: 30,
      page117: js({ prices: 'off', reviews }),
    };
    const base: PublicPageInput117 = {
      models: [],
      setting,
      materials: new Map(),
      blockedKeys: new Set(),
      pageMeta: encodePageMeta118(meta),
      now: '2026-12-18T22:00:00Z',
    };
    const page = buildPublicPage117(base);
    expect(page.featuredReviewId).toBe('r1');
    expect(page.reviews).toEqual([{
      key: KEY_A,
      alt: 'Reseña ficticia visible',
      id: 'r1',
      source: 'instagram',
      quote: 'Cita visible ficticia',
      tag: 'Pedido visible',
      background: '#F5E6D8',
    }]);
    const text = JSON.stringify(page);
    expect(text).not.toContain('r2');
    expect(text).not.toContain(KEY_B);
    expect(text).not.toContain('Cita oculta');
    expect(text).not.toContain('Pedido oculto');
    expect(text).not.toContain('Clave reciclada');
    // Una respuesta antigua sin lateral conserva exactamente la forma v1.17.
    const legacy = buildPublicPage117({ ...base, pageMeta: null });
    expect(legacy.featuredReviewId).toBeUndefined();
    expect(legacy.reviews).toEqual([{ key: KEY_A, alt: 'Reseña ficticia visible' }]);
  });

  it('un lateral inválido o una versión futura se leen como vacío, nunca rompen la página', () => {
    expect(readPageMeta118({ version: 9, reviews: '[]' })).toBeNull();
    expect(readCalendarMeta118({ version: 2, removedAnnual: '[]' })).toBeNull();
  });
});
