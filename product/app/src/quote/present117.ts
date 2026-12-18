import { caption117, makeCard117, publicText117, type Card117 } from './publicCard117';
import { renderCard117 } from './renderCard117';
import type { PrivatePhotos117 } from './privatePhotos117';
import type { Review117 } from './review117';
import type { Confirmation117, Selection117 } from '../../../shared/src/domain/confirmation117';

export type Presentation117 = {
  card: Card117;
  choice: Confirmation117;
  canvas: HTMLCanvasElement;
  blob: Blob;
  caption: string;
  text: string;
  staged: ReadonlyMap<string, string>;
};

export async function present117(data: Review117, photos: PrivatePhotos117, current: () => boolean): Promise<Presentation117 | null> {
  try {
    if (!current()) return null;
    const options: { name: string; size: string; description: string; priceCents: number; image: string | null }[] = [];
    const selections: Selection117[] = [];
    const chosenKeys: string[] = [];
    for (const part of data.parts) {
      let key: string | null = null;
      if (part.source === 'attached') key = part.attached;
      else if (part.source === 'catalog') key = part.catalog;
      else if (part.source === 'chosen') key = part.chosen;
      let image: string | null = null;
      if (part.source !== 'none') {
        if (key === null) return null;
        const preview = await photos.preview(key);
        if (!current() || preview === null) return null;
        image = preview;
        if (part.source === 'chosen') chosenKeys.push(key);
      }
      options.push({ name: part.name, size: part.size, description: part.description, priceCents: part.priceCents, image });
      selections.push({ option: part.option, size: part.size, source: part.source, key });
    }
    let staged: ReadonlyMap<string, string> = new Map<string, string>();
    if (!data.sent && chosenKeys.length > 0) {
      const prepared = await photos.prepare(chosenKeys);
      if (!current()) return null;
      for (const key of chosenKeys) if (!prepared.has(key)) return null;
      staged = prepared;
    }
    const card = makeCard117({ folio: data.folio, expiry: data.expiry, percent: data.percent, terms: data.terms, how: data.how, options });
    if (card === null) return null;
    const choice: Confirmation117 = { version: data.version, percent: data.percent, terms: data.terms, how: data.how, folio: data.folio, options: selections };
    const rendered = await renderCard117(card);
    if (!current()) return null;
    return { card, choice, canvas: rendered.canvas, blob: rendered.blob, caption: caption117(card), text: publicText117(card), staged };
  } catch {
    return null;
  }
}
