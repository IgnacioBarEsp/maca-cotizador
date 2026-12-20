import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';
import type { StockAliases117 } from '../../../shared/src/domain/stock-aliases117';
import type { OrderRecord } from './repository';
import type { MaterialRecord } from '../catalog/repository';

export type Material541 = {
  key: string;
  name: string;
  unit: string;
  pack: number;
};

export type PurchaseOrder541 = {
  id: string;
  title: string;
  day: string;
  folio: string;
  mode: Mode541;
  ready: boolean;
  taken: {
    key: string;
    name: string;
    unit: string;
    qty: number;
  }[];
  ingredients: {
    key: string;
    name: string;
    unit: string;
    qty: number;
  }[];
};

export type ShelfRow541 = Material541 & {
  total: number;
  held: number;
  available: number;
  required: number;
  need: number;
  token: string;
  orders: {
    id: string;
    qty: number;
  }[];
};

export type View541 = {
  rows: ShelfRow541[];
  orders: PurchaseOrder541[];
  mode: Mode541;
  bought: string[];
};

export type Range541 = {
  from: string;
  to: string;
};

export type Change541 =
  | { kind: 'mode'; mode: Mode541 }
  | { kind: 'count'; values: { key: string; total: number }[] }
  | { kind: 'mark'; token: string; on: boolean };

export type Source541 = {
  orders: readonly OrderRecord[];
  items: readonly MaterialRecord[];
  stock: Stock541;
  raw: string | null;
  /** Alias históricos del taller; ausentes en datos anteriores (#609). */
  stockAliases117?: StockAliases117;
};

export type Props541 = {
  today: string;
  canEdit: boolean;
  load: () => Promise<Source541>;
  save: (base: Source541, change: Change541) => Promise<Source541>;
  back: () => void;
  stock: () => void;
  openOrder: (id: string) => void;
};
