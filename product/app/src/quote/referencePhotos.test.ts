// Modelo de vista de las fotos de referencia (#92, P-26 A2). Claves ficticias.
import { describe, expect, it } from 'vitest';
import { createReferencePhoto } from '../../../shared/src/domain/reference-photos';
import { addPhoto, noteCounter, noteLength, photosView, removePhoto, restorePhoto, writeNote } from './referencePhotos';
import { buildQuoteText, buildSharedQuote } from './share';

const k = (digit: string) => digit.repeat(32);
const three = [createReferencePhoto(k('a'), 'así, pero en rojo'), createReferencePhoto(k('b')), createReferencePhoto(k('c'))];

describe('fotos de referencia: modelo de vista', () => {
  it('agrega hasta 3 y, lleno, dice «3 de 3 · Quita una para agregar»', () => {
    let photos = addPhoto([], k('a'));
    expect(photosView(photos, 'cotizacion')).toMatchObject({ count: '1 de 3', canAdd: true, addLine: '+ Agregar foto' });
    photos = addPhoto(addPhoto(photos, k('b')), k('c'));
    expect(addPhoto(photos, k('d'))).toHaveLength(3);
    expect(addPhoto(photos.slice(0, 2), k('a'))).toHaveLength(2);
    expect(photosView(photos, 'cotizacion')).toMatchObject({ count: '3 de 3', canAdd: false, addLine: '3 de 3 · Quita una para agregar' });
  });

  it('la nota es el texto alternativo y cuenta como el dominio (puntos de código, sin espacios de borde)', () => {
    const view = photosView(three, 'cotizacion');
    expect(view.cells.map((cell) => cell.name)).toEqual(['Foto 1 de 3. así, pero en rojo', 'Foto 2 de 3. Foto de referencia', 'Foto 3 de 3. Foto de referencia']);
    expect(noteLength('  🌹🌹  ')).toBe(2);
    expect(noteCounter('🌹'.repeat(80))).toBe('80 de 80');
    expect(writeNote(three, k('b'), '🌹'.repeat(80))).toMatchObject({ problem: null });
    const long = writeNote(three, k('b'), '🌹'.repeat(81));
    expect(long.problem).toBe('La nota admite hasta 80 caracteres.');
    expect(long.photos).toEqual(three);
    expect(writeNote(three, k('a'), '   ').photos[0]).toEqual({ key: k('a') });
  });

  it('«Quitar» y «Deshacer» devuelven la foto a su lugar, con su nota', () => {
    const { photos, removed } = removePhoto(three, k('a'));
    expect(photos.map((photo) => photo.key)).toEqual([k('b'), k('c')]);
    expect(restorePhoto(photos, removed!)).toEqual(three);
    expect(removePhoto(three, k('z')).removed).toBeNull();
  });

  it('en el pedido son de solo lectura y dicen de qué cotización vienen', () => {
    expect(photosView(three.slice(0, 1), 'pedido', 'C-0012')).toMatchObject({
      canAdd: false, privacy: 'Vienen de la cotización C-0012 · No salen en lo que compartes',
    });
    expect(photosView([], 'cotizacion').privacy).toBe('Pasan al pedido · No salen en lo que compartes');
  });

  it('nunca entran a la tarjeta, el PDF ni el mensaje (shareablePayload)', () => {
    const record = { title: 'Ramo ficticio', finalPriceCents: 50000, validUntil: '2026-12-20', photos: three, imageKeys: three.map((photo) => photo.key), internalNote: 'PRIVADA' };
    const shared = buildSharedQuote({ ...record }, { depositPercent: 50, now: new Date('2026-12-14T12:00:00') });
    expect(Object.keys(shared).sort()).toEqual(['deposit', 'description', 'finalPrice', 'shopName', 'title', 'validity']);
    const text = JSON.stringify(shared) + buildQuoteText(shared);
    for (const secret of [k('a'), k('b'), 'así, pero en rojo', 'photos', 'imageKeys', record.internalNote]) expect(text).not.toContain(secret);
  });
});
