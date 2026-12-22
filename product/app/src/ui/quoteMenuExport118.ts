import { readReview117 } from '../quote/review117';
import { present117 } from '../quote/present117';
import { downloadCard117, printCard117 } from '../quote/offerCard117';
import type { ReviewProps117 } from './reviewProps117';

export type QuoteMenuExportKind118 = 'copyMessage' | 'download' | 'print';

export type QuoteMenuExportResult118 = { ok: boolean; message: string };

const CHANGED = 'La cotización cambió. Vuelve a abrirla.';
const PREPARE_FAILED = 'No se pudo preparar la presentación. Comprueba la imagen seleccionada.';

function isLive(current: () => boolean): boolean {
  try {
    return current();
  } catch {
    return false;
  }
}

async function copyPlainText118(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined'
      && navigator.clipboard !== undefined
      && typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* cae al respaldo local */
  }
  if (typeof document === 'undefined') return false;
  let area: HTMLTextAreaElement | null = null;
  try {
    area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-10000px';
    area.style.top = '0';
    document.body.appendChild(area);
    area.select();
    return typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area?.remove();
  }
}

/** Reutiliza la misma lectura y arte público de Compartir (readReview117 + present117), sin red ni compartir automático. */
export async function exportQuoteMenu118(
  kind: QuoteMenuExportKind118,
  made: ReviewProps117,
  current: () => boolean,
): Promise<QuoteMenuExportResult118> {
  const failCopy = 'No se pudo copiar. Usa «Compartir» para enviarlo.';
  const failDownload = 'No se pudo descargar la imagen.';
  const failPrint = 'No se pudo imprimir.';
  try {
    if (!isLive(current)) return { ok: false, message: CHANGED };
    const review = await readReview117(made);
    if (!isLive(current)) return { ok: false, message: CHANGED };
    if (review === null) return { ok: false, message: PREPARE_FAILED };
    const proof = await present117(review, made.photos, current);
    if (!isLive(current)) return { ok: false, message: CHANGED };
    if (proof === null) return { ok: false, message: PREPARE_FAILED };
    if (kind === 'copyMessage') {
      const caption = proof.caption.trim();
      if (caption.length === 0) return { ok: false, message: failCopy };
      const copied = await copyPlainText118(caption);
      return copied
        ? { ok: true, message: 'Mensaje copiado. Pégalo en el chat de la clienta.' }
        : { ok: false, message: failCopy };
    }
    if (kind === 'download') {
      const ok = typeof document !== 'undefined' && downloadCard117(proof.blob);
      return ok
        ? { ok: true, message: 'Cotización descargada como imagen.' }
        : { ok: false, message: failDownload };
    }
    if (kind === 'print') {
      if (typeof document === 'undefined') return { ok: false, message: failPrint };
      const ok = await printCard117(proof.blob, 'Tarjeta de cotización', current);
      return ok
        ? { ok: true, message: 'Listo para imprimir.' }
        : { ok: false, message: failPrint };
    }
    return { ok: false, message: 'Esta función aún no está disponible.' };
  } catch {
    return {
      ok: false,
      message: kind === 'copyMessage' ? failCopy : kind === 'download' ? failDownload : failPrint,
    };
  } finally {
    try {
      made.photos.clear();
    } catch {
      /* sin fotos que liberar */
    }
  }
}
