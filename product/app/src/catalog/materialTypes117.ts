import type { MaterialInput, MaterialRecord } from './repository';

export type MaterialsProps117 = {
  items: readonly MaterialRecord[];
  save: (
    id: string | null,
    input: MaterialInput,
    base?: MaterialInput,
  ) => Promise<void>;
  back: () => void;
  purchase: () => void;
  today: string;
  /** Current `ctx.data.season` of the quote engine; omitted falls back to false. */
  season?: boolean;
  sheet: import('./sheetService117').SheetPort117 | null;
};

export type MoreProps117 = {
  stock: () => void;
  quotes: () => void;
  pending: () => void;
  admin: boolean;
};

export type MaterialFormProps117 = MaterialsProps117 & {
  original: MaterialRecord | null;
  close: () => void;
  done: () => void;
};
