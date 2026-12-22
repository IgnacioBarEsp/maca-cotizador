import type { AgendaItem117, OrdersProps117 } from './orderTypes117';
import { readAgenda117 } from './agenda117';
import { projectOrderMarks118, type OrderProjection118 } from './marks118';

export type MisPedidosTab118 = 'entregados' | 'archivados' | 'cancelados';

export const MIS_PEDIDOS_TABS_118: readonly { id: MisPedidosTab118; label: string; stamp: string; stampClass: string }[] = [
  { id: 'entregados', label: 'Entregados', stamp: 'Entregado', stampClass: 'k16-ok' },
  { id: 'archivados', label: 'Archivados', stamp: 'Archivado', stampClass: 'k16-arch' },
  { id: 'cancelados', label: 'Cancelados', stamp: 'Cancelado', stampClass: 'k16-cx' },
];

export type MisPedidoRow118 = {
  item: AgendaItem117;
  projection: OrderProjection118;
  when: string;
};

const fold118 = (value: string): string =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

function when118(row: AgendaItem117, tab: MisPedidosTab118): string {
  const o = row.order;
  if (tab === 'archivados') return o.archivedAt118 ?? '';
  if (tab === 'cancelados') return o.cancelledAt118 ?? String(o.fields.cancelledAt ?? '') ?? '';
  return String(o.fields.deliveredAt ?? '') || o.deliveryDate || '';
}

/** Orders eligible for Mis pedidos: delivered, archived and cancelled, never those already in the single Papelera. */
export function selectMisPedidos118(
  rows: readonly AgendaItem117[],
  tab: MisPedidosTab118,
  query = '',
): MisPedidoRow118[] {
  const needle = fold118(query);
  const out: MisPedidoRow118[] = [];
  for (const item of rows) {
    const projection = projectOrderMarks118(item.order.fields, {
      orderId: item.order.id,
      archivedAt: item.order.archivedAt118 ?? null,
      binnedAt: item.order.binnedAt117 ?? null,
      cancelledAt: item.order.cancelledAt118 ?? null,
      autoArchiveExcludedFor: item.order.autoArchiveExcludedFor118 ?? null,
    });
    if (projection.binned) continue;
    const state = item.order.state;
    const eligible = tab === 'entregados'
      ? state === 'entregado' && !projection.archived
      : tab === 'archivados'
        ? projection.archived
        : state === 'cancelado';
    if (!eligible) continue;
    if (needle) {
      const haystack = fold118([
        item.meta.buyer, item.order.folio, item.order.description, item.meta.job,
      ].filter(Boolean).join(' '));
      if (!haystack.includes(needle)) continue;
    }
    out.push({ item, projection, when: when118(item, tab) });
  }
  return out.sort((a, b) => b.when.localeCompare(a.when)
    || a.item.order.folio.localeCompare(b.item.order.folio));
}

export function misPedidosCounts118(rows: readonly AgendaItem117[]): Record<MisPedidosTab118, number> {
  return {
    entregados: selectMisPedidos118(rows, 'entregados').length,
    archivados: selectMisPedidos118(rows, 'archivados').length,
    cancelados: selectMisPedidos118(rows, 'cancelados').length,
  };
}

export async function readMisPedidos118(props: OrdersProps117): Promise<AgendaItem117[]> {
  return readAgenda117(props, { includeHidden: true });
}
