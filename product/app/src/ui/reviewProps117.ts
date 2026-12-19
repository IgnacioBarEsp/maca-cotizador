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
}
