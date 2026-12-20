import type { MaterialRecord, ModelInput, ModelRecord } from './repository';
import type { HomeData117 } from '../ui/quoteHome117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import type { Part117 } from '../../../shared/src/domain/quote-options117';

export type BouquetPort117 = {
  models: readonly ModelRecord[];
  items: readonly MaterialRecord[];
  data: HomeData117;
  photos: PrivatePhotos117;
  canEdit: boolean;
  newId: () => string;
  save: (base: ModelRecord | null, input: ModelInput) => Promise<string>;
  favorite: (base: ModelRecord) => Promise<void>;
  /** Papelera (#555): move a bouquet to the bin and undo it. */
  bin?: import('./bin555').BinPort555;
  leaveRef?: { current: (() => void) | null };
};

export type BouquetsProps117 = {
  port: BouquetPort117;
  back: () => void;
  quote: (model: { id: string; sizeId: string | null } | null) => void;
  pending: () => void;
  stock: () => void;
  initialId?: string;
  pageEdit?: (id: string) => void;
};

export type SaveBouquetProps117 = {
  port: BouquetPort117;
  part: Part117;
  initialName?: string;
  close: () => void;
  done: (id: string, name: string) => void;
};
