import { describe, expect, it } from 'vitest';
import {
  canAddPhoto, createReferencePhoto, photoAltText, photosToPurge, shareablePayload, type ReferencePhotoEntity,
} from '../src/domain/reference-photos';

describe('fotos de referencia', () => {
  it('avisa «3 de 3» y bloquea agregar a una colección llena', () => {
    const photos = ['a', 'b', 'c'].map((key) => createReferencePhoto(key));
    expect(canAddPhoto([])).toEqual({ canAdd: true, label: '0 de 3' });
    expect(canAddPhoto(photos.slice(0, 2))).toEqual({ canAdd: true, label: '2 de 3' });
    expect(canAddPhoto(photos)).toEqual({ canAdd: false, label: '3 de 3' });
    expect(canAddPhoto([...photos, photos[0]!])).toEqual({ canAdd: false, label: '3 de 3' });
  });

  it('usa la nota opcional como texto alternativo y permite hasta 80 caracteres', () => {
    const note = 'á'.repeat(79) + '🌹';
    const photo = createReferencePhoto('a', ` ${note} `);
    expect(photoAltText(photo)).toBe(note);
    expect(createReferencePhoto('b', '  ')).toEqual({ key: 'b' });
    expect(photoAltText(createReferencePhoto('c'))).toBe('Foto de referencia');
    expect(() => createReferencePhoto('d', `${note}é`)).toThrow(RangeError);
  });
});

describe('retención de fotos de referencia', () => {
  it('cumple 30 días de calendario desde la entrega a medianoche en Ciudad de México', () => {
    const orders: ReferencePhotoEntity[] = [
      { entity: 'order', deliveredAt: '2026-12-02T05:59:00Z', photos: [{ key: 'entregada' }] },
      { entity: 'order', deliveredAt: '2026-12-02T06:00:00Z', photos: [{ key: 'otra-fecha' }] },
      { entity: 'order', photos: [{ key: 'sin-entregar' }] },
      { entity: 'order', deliveredAt: 'inválida', photos: [{ key: 'sin-fecha-válida' }] },
      { entity: 'order' },
    ];
    expect(photosToPurge(orders, new Date('2026-12-31T05:59:59.999Z'))).toEqual([]);
    expect(photosToPurge(orders, new Date('2026-12-31T06:00:00.000Z'))).toEqual(['entregada']);
  });

  it('conserva la foto hasta que acabe el último día de vigencia o se cancele la cotización', () => {
    const quotes: ReferencePhotoEntity[] = [
      { entity: 'quote', id: 'enviada', status: 'enviada', validUntil: '2026-12-14', photos: [{ key: 'por-vencer' }] },
      { entity: 'quote', id: 'cancelada', status: 'cancelada', closedAt: '2026-12-15T05:00:00Z', photos: [{ key: 'cancelada' }] },
      { entity: 'quote', id: 'borrador', status: 'borrador', photos: [{ key: 'borrador' }] },
      { entity: 'quote', id: 'aceptada', status: 'aceptada', validUntil: '2026-12-01', photos: [{ key: 'aceptada' }] },
    ];
    expect(photosToPurge(quotes, new Date('2026-12-15T04:59:59Z'))).toEqual([]);
    expect(photosToPurge(quotes, new Date('2026-12-15T05:00:00Z'))).toEqual(['cancelada']);
    expect(photosToPurge(quotes, new Date('2026-12-15T06:00:00Z'))).toEqual(['por-vencer', 'cancelada']);
  });

  it('conserva las referencias usadas por un pedido y devuelve cada llave vencida una vez', () => {
    const entities: ReferencePhotoEntity[] = [
      { entity: 'quote', id: 'q1', status: 'aceptada', photos: [{ key: 'traspasada' }, { key: 'solo-cotización' }] },
      { entity: 'order', quoteId: 'q1', deliveredAt: '2026-12-01T18:00:00Z', photos: [{ key: 'traspasada' }, { key: 'en-uso' }] },
      { entity: 'quote', id: 'q2', status: 'cancelada', photos: [{ key: 'traspasada' }, { key: 'en-uso' }] },
      { entity: 'order', quoteId: 'q3', photos: [{ key: 'en-uso' }] },
    ];
    expect(photosToPurge(entities, new Date('2026-12-30T18:00:00Z'))).toEqual([]);
    expect(photosToPurge(entities, new Date('2026-12-31T06:00:00Z'))).toEqual(['traspasada']);
  });
});

describe('datos para compartir', () => {
  it('excluye llaves, fotos y sus notas de los datos para el PDF, el mensaje y el enlace', () => {
    const privateFields = {
      photos: [{ key: 'llave-privada', note: 'nota privada' }],
      imageKeys: '["llave-privada"]',
      imageNotes: '{"llave-privada":"nota privada"}',
      shareImage: true,
      sharePhotoKey: 'llave-privada',
      photoUrl: 'https://example.invalid/llave-privada',
    };
    const quote = { entity: 'quote', title: 'Ramo', finalPriceCents: 35000, validUntil: '2026-12-20' } as const;
    const order = { entity: 'order', folio: 'P-0001', description: 'Ramo', totalCents: 35000 } as const;
    for (const data of [quote, order]) {
      const stored = { ...data, ...privateFields, fields: privateFields };
      const payload = shareablePayload(stored);
      expect(payload).toStrictEqual(data);
      expect(JSON.stringify(payload)).not.toMatch(/llave-privada|nota privada/);
    }
  });

  it('purga las fotos de una cotización rechazada y de un pedido cancelado, y conserva las de uno activo', () => {
    const records: ReferencePhotoEntity[] = [
      { entity: 'quote', id: 'r', status: 'rechazada', closedAt: '2026-12-10T05:00:00Z', photos: [{ key: 'rechazada' }] },
      { entity: 'order', state: 'cancelado', cancelledAt: '2026-12-10T05:00:00Z', photos: [{ key: 'pedido-cancelado' }] },
      { entity: 'order', state: 'entregado', deliveredAt: '2026-12-14T05:00:00Z', photos: [{ key: 'reciente' }] },
    ];
    expect(photosToPurge(records, new Date('2026-12-15T06:00:00Z'))).toEqual(['rechazada', 'pedido-cancelado']);
  });
});
