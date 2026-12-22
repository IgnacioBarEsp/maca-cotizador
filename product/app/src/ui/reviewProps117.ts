import type { Port117, writeReview117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { Permission } from '../../../shared/src/domain/accounts';
import type { BookForm117 } from '../order/bookingRules117';

export interface ReviewProps117 {
  port: Port117;
  ctx: Catalog117;
  proposal: string;
  base: Fields;
  bookDraft?: {
    current: {
      base: Fields;
      proposal: string;
      workshop: string;
      session: string;
      form: BookForm117;
    } | null;
  };
  photos: PrivatePhotos117;
  night: boolean;
  receivers?: readonly string[];
  recorder?: string;
  onOrder?: (id: string) => void;
  big: boolean;
  current: () => boolean;
  canWrite?: (permission: Permission | null) => boolean;
  reserve: (version: string) => Promise<string | null>;
  write: (
    base: Fields,
    action: Parameters<typeof writeReview117>[4],
    staged?: ReadonlyMap<string, string>,
  ) => Promise<Fields | null>;
  mutate?: <T>(work: (deps: Port117['deps'], live?: () => boolean) => Promise<T>) => Promise<T | null>;
  close: (result: 'draft' | 'sent' | 'undo' | 'answered') => void;
  /** #597 · Apartar abierto desde el borrador: empieza en Apartar y su «Volver» recibe la cotización vigente. */
  fromEditor117?: {
    back: (base: Fields) => void;
    /** La opción que se aparta tal como la nombra el borrador («Opción 2 · Brisa · Normal»). */
    label?: string;
    /** El formulario de Apartar, que sobrevive a «Volver» y a volver a apartar la misma opción. */
    bookDraft: NonNullable<ReviewProps117['bookDraft']>;
    /** Mientras se deshace, Apartar no acepta otra acción. */
    leaving?: boolean;
  };
  /** #657 Major 2: intención declarativa de Compartir/Copiar mensaje para la cotización exacta. */
  shareIntent118?: { token: number; kind: 'share' | 'copyMessage' } | null;
  onShareIntentDone118?: (token: number) => void;
  copyIntent118?: { token: number } | null;
  onCopyIntentDone118?: (token: number) => void;
}
