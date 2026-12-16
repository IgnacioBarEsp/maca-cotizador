// View model of the reference photos of a quote and its order (#92, P-26 A2). The rules live in the shared domain
// (reference-photos.ts); this file only says what the screen shows and how a change is undone.
import {
  canAddPhoto, createReferencePhoto, photoAltText, REFERENCE_PHOTO_LIMIT, type ReferencePhoto,
} from '../../../shared/src/domain/reference-photos';

export const NOTE_MAX = 80;

export type PhotoMode = 'cotizacion' | 'pedido';

export interface PhotoCell {
  key: string;
  index: number;
  /** «Foto 1 de 3»: the visible title of the viewer and the start of every name. */
  position: string;
  /** Accessible name of the photo: its position and its note, which is the alternative text. */
  name: string;
  note: string;
}

export interface PhotosView {
  heading: string;
  count: string;
  canAdd: boolean;
  /** «+ Agregar foto», or what to do when it is full. */
  addLine: string;
  privacy: string;
  cells: PhotoCell[];
}

/** Counts like the domain: the trimmed text in code points, so an emoji is one character. */
export function noteLength(note: string): number {
  return [...note.trim()].length;
}

export function noteCounter(note: string): string {
  return `${noteLength(note)} de ${NOTE_MAX}`;
}

export function photosView(photos: readonly ReferencePhoto[], mode: PhotoMode, quoteLabel?: string): PhotosView {
  const { canAdd, label } = canAddPhoto(photos);
  const editable = mode === 'cotizacion';
  return {
    heading: 'Fotos de referencia',
    count: label,
    canAdd: editable && canAdd,
    addLine: canAdd ? '+ Agregar foto' : `${label} · Quita una para agregar`,
    privacy: editable
      ? 'Pasan al pedido · No salen en lo que compartes'
      : `${quoteLabel ? `Vienen de la cotización ${quoteLabel}` : 'Vienen de la cotización'} · No salen en lo que compartes`,
    cells: photos.map((photo, index) => {
      const position = `Foto ${index + 1} de ${photos.length}`;
      return { key: photo.key, index, position, name: `${position}. ${photoAltText(photo)}`, note: photo.note ?? '' };
    }),
  };
}

export function addPhoto(photos: readonly ReferencePhoto[], key: string): ReferencePhoto[] {
  if (photos.length >= REFERENCE_PHOTO_LIMIT || photos.some((photo) => photo.key === key)) return [...photos];
  return [...photos, createReferencePhoto(key)];
}

/** Writes the note as the domain stores it; past 80 characters it keeps the photo as it was and says why. */
export function writeNote(photos: readonly ReferencePhoto[], key: string, note: string): { photos: ReferencePhoto[]; problem: string | null } {
  try {
    return { photos: photos.map((photo) => (photo.key === key ? createReferencePhoto(key, note) : photo)), problem: null };
  } catch (error) {
    return { photos: [...photos], problem: (error as Error).message };
  }
}

export interface RemovedPhoto { photo: ReferencePhoto; index: number }

export function removePhoto(photos: readonly ReferencePhoto[], key: string): { photos: ReferencePhoto[]; removed: RemovedPhoto | null } {
  const index = photos.findIndex((photo) => photo.key === key);
  if (index < 0) return { photos: [...photos], removed: null };
  return { photos: photos.filter((_, at) => at !== index), removed: { photo: photos[index]!, index } };
}

/** «Deshacer» puts the photo back in the place it had, with its note. */
export function restorePhoto(photos: readonly ReferencePhoto[], removed: RemovedPhoto): ReferencePhoto[] {
  if (photos.length >= REFERENCE_PHOTO_LIMIT || photos.some((photo) => photo.key === removed.photo.key)) return [...photos];
  const next = [...photos];
  next.splice(Math.min(removed.index, next.length), 0, removed.photo);
  return next;
}

/** Las fotos como las guarda una cotización o un pedido: sus llaves y, si hay, una nota por llave. */
export function readPhotos(fields: { imageKeys?: unknown; imageNotes?: unknown }): ReferencePhoto[] {
  try {
    const keys: unknown = JSON.parse(String(fields.imageKeys ?? '[]'));
    const notes = JSON.parse(String(fields.imageNotes ?? '{}')) as Record<string, string>;
    return Array.isArray(keys) ? keys.filter((key) => typeof key === 'string').map((key) => createReferencePhoto(key, notes[key])) : [];
  } catch {
    return [];
  }
}

/** Solo escribe notas si las hay o las hubo: un servidor anterior no conoce ese campo. */
export function photoFields(photos: readonly ReferencePhoto[], had: { imageNotes?: unknown }): { imageKeys: string | null; imageNotes?: string | null } {
  const notes = Object.fromEntries(photos.filter((photo) => photo.note).map((photo) => [photo.key, photo.note]));
  const noted = Object.keys(notes).length > 0;
  return {
    imageKeys: photos.length > 0 ? JSON.stringify(photos.map(({ key }) => key)) : null,
    ...(noted ? { imageNotes: JSON.stringify(notes) } : had.imageNotes != null ? { imageNotes: null } : {}),
  };
}
