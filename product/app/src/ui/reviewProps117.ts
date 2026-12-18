import type { Port117, writeReview117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import type { Fields } from '../../../shared/src/protocol/types';

export interface ReviewProps117 {
  port: Port117;
  ctx: Catalog117;
  proposal: string;
  base: Fields;
  photos: PrivatePhotos117;
  night: boolean;
  big: boolean;
  current: () => boolean;
  reserve: (version: string) => Promise<string | null>;
  write: (
    base: Fields,
    action: Parameters<typeof writeReview117>[4],
    staged?: ReadonlyMap<string, string>,
  ) => Promise<Fields | null>;
  close: (result: 'draft' | 'sent' | 'undo' | 'answered') => void;
}
