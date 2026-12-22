export type MoreAccess117 = {
  admin: boolean;
  canEditCatalog: boolean;
  hasBin: boolean;
  pending: number;
  accountName: string | null;
};

export type MoreIcon117 =
  | 'bag'
  | 'quote'
  | 'flower'
  | 'list'
  | 'storefront'
  | 'graph'
  | 'gear'
  | 'wallet'
  | 'cal'
  | 'bell'
  | 'people'
  | 'back'
  | 'info';

export type MoreTarget117 =
  | 'supply'
  | 'quotes'
  | 'orders'
  | 'stock'
  | 'catalog'
  | 'manage'
  | 'season'
  | 'workshopSettings'
  | 'rules'
  | 'review'
  | 'dates'
  | 'alerts'
  | 'people'
  | 'bin'
  | 'account'
  | 'preferences'
  | 'guide'
  | 'catalogPermission';

export type MoreRow117 = {
  id: Exclude<MoreTarget117, 'catalogPermission'>;
  target: MoreTarget117;
  title: string;
  subtitle: string;
  icon: MoreIcon117;
};

type MoreRowId117 = MoreRow117['id'];
type MoreRowTuple117 = readonly [MoreRowId117, string, string, MoreIcon117];

const MORE_ROWS117: readonly MoreRowTuple117[] = [
  ['supply', 'Compras', 'Faltantes por periodo y existencias', 'bag'],
  ['quotes', 'Mis cotizaciones', 'Borradores, enviadas y aceptadas', 'quote'],
  ['orders', 'Mis pedidos', 'Entregados, archivados y cancelados', 'bag'],
  ['stock', 'Flores e insumos', 'Precios habituales y de temporada', 'flower'],
  ['catalog', 'Administrar ramos', 'Recetas y tamaños', 'list'],
  ['manage', 'Mi página', 'Vitrina, ramos, fotos, reseñas y blog', 'storefront'],
  ['season', 'Ventas por temporada', 'Cobros, promedio y ramos más vendidos', 'graph'],
  ['workshopSettings', 'Ajustes del taller', 'Existencias y seguimiento de pedidos', 'gear'],
  ['rules', 'Reglas y precios', 'Anticipo, turnos, zonas y referencias', 'gear'],
  ['review', 'Pagos por revisar', 'Movimientos que necesitan revisión', 'wallet'],
  ['dates', 'Fechas y promociones', 'Fechas especiales y días sin envío', 'cal'],
  ['alerts', 'Avisos', 'Resumen del día y recordatorios', 'bell'],
  ['people', 'Personas del taller', 'Acceso y permisos', 'people'],
  ['bin', 'Papelera', 'Recuperar registros y pedidos cancelados', 'back'],
  ['account', 'Mi cuenta', 'Iniciar sesión o crear cuenta', 'people'],
  ['preferences', 'Preferencias', 'Apariencia, sonido, movimiento y PIN', 'gear'],
  ['guide', 'Ayuda y recorrido', 'Recorridos, decisiones y supuestos', 'info'],
];

export function moreRows117(access: MoreAccess117): MoreRow117[] {
  const rows: MoreRow117[] = [];
  const pending = access.pending;
  const hasPending = Number.isSafeInteger(pending) && pending > 0;
  const accountName = access.accountName;

  for (const [id, title, defaultSubtitle, icon] of MORE_ROWS117) {
    if (id === 'people' && access.admin !== true) {
      continue;
    }
    if (id === 'bin' && access.hasBin !== true) {
      continue;
    }

    let subtitle = defaultSubtitle;

    if (id === 'people' && hasPending) {
      subtitle = pending === 1
        ? '1 solicitud por aprobar'
        : `${pending} solicitudes por aprobar`;
    }

    if (id === 'account' && accountName !== null && accountName.trim() !== '') {
      subtitle = accountName;
    }

    const target: MoreTarget117 =
      id === 'manage' && access.admin !== true && access.canEditCatalog !== true
        ? 'catalogPermission'
        : id;

    rows.push({ id, target, title, subtitle, icon });
  }

  return rows;
}
