// Más v1.18 (#651, P-134): cuatro grupos sin repetidos. Mi cuenta vive en el gafete de cabecera,
// Preferencias se absorbe en Ajustes y cada fila conserva un destino real y sus permisos existentes.
import type { MoreAccess117, MoreIcon117, MoreRow117, MoreTarget117 } from './moreMenu117';

export type MoreGroupId118 = 'pedidos' | 'taller' | 'tienda' | 'tu-app';

export type MoreGroup118 = {
  id: MoreGroupId118;
  title: string;
  icon: MoreIcon117;
  rows: MoreRow117[];
};

export type MoreAccess118 = MoreAccess117 & {
  /** Mis pedidos solo aparece cuando #648 u otro destino real ya existe en el shell. */
  hasOrders?: boolean;
};

type RowSpec118 = readonly [Exclude<MoreRow117['id'], 'account' | 'preferences'>, string, string, MoreIcon117];

const GROUPS_118: readonly {
  id: MoreGroupId118;
  title: string;
  icon: MoreIcon117;
  rows: readonly RowSpec118[];
}[] = Object.freeze([
  {
    id: 'pedidos',
    title: 'Pedidos y cotizaciones',
    icon: 'quote',
    rows: [
      ['quotes', 'Mis cotizaciones', 'Borradores, enviadas y archivadas', 'quote'],
      ['review', 'Pagos por revisar', 'Movimientos que necesitan revisión', 'wallet'],
      ['alerts', 'Avisos', 'Lo de hoy y lo que viene', 'bell'],
    ],
  },
  {
    id: 'taller',
    title: 'El taller',
    icon: 'bag',
    rows: [
      ['supply', 'Compras', 'Faltantes por periodo y existencias', 'bag'],
      ['stock', 'Flores e insumos', 'Precios habituales y de temporada', 'flower'],
      ['catalog', 'Administrar ramos', 'Recetas y tamaños', 'list'],
    ],
  },
  {
    id: 'tienda',
    title: 'Tu tienda y tus ventas',
    icon: 'storefront',
    rows: [
      ['manage', 'Mi página', 'Vitrina, ramos, fotos, reseñas y blog', 'storefront'],
      ['dates', 'Fechas y promociones', 'Fechas especiales y días sin envío', 'cal'],
      ['season', 'Ventas por temporada', 'Cobros, promedio y ramos más vendidos', 'graph'],
      ['rules', 'Reglas y precios', 'Anticipo, turnos, zonas y márgenes', 'wallet'],
    ],
  },
  {
    id: 'tu-app',
    title: 'Tú y la app',
    icon: 'gear',
    rows: [
      ['workshopSettings', 'Ajustes', 'Apariencia, Agenda, sonido, compras y PIN', 'gear'],
      ['people', 'Personas del taller', 'Acceso y permisos', 'people'],
      ['bin', 'Papelera', 'Lo que borraste, por si lo quieres de vuelta', 'back'],
      ['guide', 'Ayuda y recorrido', 'Recorridos, decisiones y supuestos', 'info'],
    ],
  },
]);

function pendingLabel118(pending: number): string {
  if (!Number.isSafeInteger(pending) || pending <= 0) return 'Acceso y permisos';
  return pending === 1 ? '1 solicitud por aprobar' : `${pending} solicitudes por aprobar`;
}

/**
 * Construye Más v1.18 sin mutar la entrada. Mis pedidos se inserta solo si hay destino real;
 * Personas del taller exige administración; Papelera solo aparece si hay tipos recuperables.
 */
export function moreGroups118(access: MoreAccess118): MoreGroup118[] {
  return GROUPS_118.map((group) => {
    const rows: MoreRow117[] = [];
    for (const [id, title, subtitle, icon] of group.rows) {
      if (id === 'people' && access.admin !== true) continue;
      if (id === 'bin' && access.hasBin !== true) continue;
      const target: MoreTarget117 =
        id === 'manage' && access.admin !== true && access.canEditCatalog !== true
          ? 'catalogPermission'
          : id;
      rows.push({
        id,
        target,
        title,
        subtitle: id === 'people' ? pendingLabel118(access.pending) : subtitle,
        icon,
      });
      if (id === 'quotes' && group.id === 'pedidos' && access.hasOrders === true) {
        rows.push({
          id: 'k16orders' as MoreRow117['id'],
          target: 'k16orders' as MoreTarget117,
          title: 'Mis pedidos',
          subtitle: 'Entregados, archivados y cancelados',
          icon: 'list',
        });
      }
    }
    return { id: group.id, title: group.title, icon: group.icon, rows };
  });
}

/** Cuenta las filas visibles (sin gafete de cuenta ni Preferencias duplicadas). */
export function moreRowCount118(access: MoreAccess118): number {
  return moreGroups118(access).reduce((total, group) => total + group.rows.length, 0);
}
