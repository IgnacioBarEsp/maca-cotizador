import type { ClientInput, ClientRecord, QuoteRecord, saveClient } from "../quote/repository";
import type { OrderRecord } from "../order/repository";

export const channels117: Record<ClientInput["channel"], string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  visita: "Mostrador",
  plataforma: "Plataforma",
  otro: "Otro",
  telefono: "Teléfono",
};

export type ClientPort117 = {
  clients: readonly ClientRecord[];
  orders: readonly OrderRecord[];
  quotes: readonly QuoteRecord[];
  models: readonly { id: string; sizeId: string | null; name: string; price: number }[];
  current: () => boolean;
  paired: () => Promise<import('./listDrafts117').DraftRow117[] | null>;
  save: (
    id: string | null,
    input: ClientInput,
    base?: ClientInput
  ) => ReturnType<typeof saveClient>;
};

export type ClientsProps117 = {
  people: ClientPort117;
  pick?: (id: string | null, channel?: ClientPort117['clients'][number]['channel']) => void;
  selectedId?: string | null;
  cancel: () => void;
  start?: (id: string, model?: { id: string; sizeId: string | null }) => void;
  order?: (id: string) => void;
};
