// Rutas de la app (#416, F1): cuatro pestañas y una pila de pantallas encima. React Navigation 7.
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { OrderSource } from '../order/repository';
import type { QuoteDraft, QuoteRecord } from '../quote/repository';
import type { OrdersTab } from '../ui/ordersView';

export type TabParams = { Hoy: undefined; Pedidos: { vista?: OrdersTab } | undefined; Catalogo: undefined; Clientas: undefined };

export interface ReserveParams { source: Extract<OrderSource, { kind: 'quote' }>; orderId: string }

export type StackParams = {
  Inicio: NavigatorScreenParams<TabParams> | undefined;
  /** Elegir el ramo. Desde la ficha de una clienta, la cotización ya es para ella. */
  NuevaCotizacion: { clientId: string | null };
  Especial: undefined;
  /** `version` cambia cuando el registro guardado sustituye al borrador: la pantalla se monta otra vez con él. */
  Ajustar: { quote: QuoteDraft; version?: number };
  ParaQuien: { quote: QuoteRecord };
  Cotizacion: { quote: QuoteRecord };
  /** Apartar en tres pasos: cuándo, cómo se entrega y el anticipo. Lo elegido vive en `Flow.reserve`. */
  Apartar: ReserveParams;
  ApartarEntrega: ReserveParams;
  ApartarAnticipo: ReserveParams;
  Apartado: { id: string };
  Comprobante: { id: string };
  VentaRamos: undefined;
  Venta: { source: Extract<OrderSource, { kind: 'counter' }>; orderId: string };
  Pedido: { id: string; notice?: string };
  /** Cobrar lo que falta y anotar la entrega; al guardar la sustituye «Entregado». */
  Entregar: { id: string };
  Entregado: { id: string };
  /** Sin `id` es uno nuevo; `name` llega escrito desde la búsqueda. */
  Ramo: { id: string | null; name?: string };
  Insumo: { id: string | null; name?: string };
  Clienta: { id: string };
  /** Sin `id` es una nueva; `name` y `phone` llegan escritos desde la búsqueda. */
  DatosClienta: { id: string | null; name?: string; phone?: string };
  Ajustes: undefined;
  /** `promo`: la promoción que preparó el aviso de una fecha; abre su precio ya escrito. */
  Precios: { promo?: { key: string; name: string } } | undefined;
  Reglas: undefined;
  Envios: undefined;
  Zonas: undefined;
  Avisos: undefined;
  Fechas: undefined;
  Temporada: undefined;
  Cuenta: { notice?: string } | undefined;
  Personas: undefined;
  Contrasena: undefined;
  Guardado: undefined;
  Ayuda: undefined;
};

export const TAB_LABELS: Record<keyof TabParams, string> = { Hoy: 'Hoy', Pedidos: 'Pedidos', Catalogo: 'Catálogo', Clientas: 'Clientas' };

const STACK_LABELS: Record<Exclude<keyof StackParams, 'Inicio'>, string> = {
  NuevaCotizacion: 'Ramos', Especial: 'Desde cero', Ajustar: 'Receta', ParaQuien: 'Clienta',
  Cotizacion: 'Cotización', Apartar: 'Día', ApartarEntrega: 'Entrega', ApartarAnticipo: 'Anticipo', Apartado: 'Apartado', Comprobante: 'Comprobante', VentaRamos: 'Ramos', Venta: 'Venta en tienda',
  Pedido: 'Pedido', Entregar: 'Entrega', Entregado: 'Entregado', Ramo: 'Ramo', Insumo: 'Flor o insumo', Clienta: 'Clienta', DatosClienta: 'Datos de la clienta', Ajustes: 'Ajustes',
  Precios: 'Precios', Reglas: 'Reglas', Envios: 'Envíos', Zonas: 'Zonas', Avisos: 'Avisos', Fechas: 'Tus fechas', Temporada: 'Resultados', Cuenta: 'Cuenta',
  Personas: 'Personas', Contrasena: 'Contraseña', Guardado: 'Guardado', Ayuda: 'Ayuda',
};

interface RouteLike { name: string; state?: { index?: number; routes: readonly { name: string }[] }; params?: unknown }

/** El nombre de una ruta como lo lee la florista; «Inicio» dice la pestaña que se ve. */
export function routeLabel(route: RouteLike | undefined): string {
  if (!route) return 'Hoy';
  if (route.name !== 'Inicio') return STACK_LABELS[route.name as keyof typeof STACK_LABELS] ?? 'Atrás';
  const tab = route.state ? route.state.routes[route.state.index ?? 0]?.name : (route.params as { screen?: string } | undefined)?.screen;
  return TAB_LABELS[(tab ?? 'Hoy') as keyof TabParams] ?? 'Hoy';
}

/** A dónde regresa «‹»: la pantalla que está debajo de esta en la pila. */
export function previousLabel(routes: readonly (RouteLike & { key: string })[], key: string): string {
  const index = routes.findIndex((route) => route.key === key);
  return routeLabel(index > 0 ? routes[index - 1] : undefined);
}

/** Al cambiar de cuenta la pila empieza de nuevo: estas pantallas se vuelven a abrir, con Ajustes debajo. */
export function settingsTrail(name: string | undefined): string[] {
  if (name === 'Cuenta' || name === 'Guardado') return ['Ajustes', name];
  return name && ['Ajustes', 'Precios', 'Reglas', 'Envios', 'Zonas', 'Avisos', 'Fechas', 'Temporada', 'Personas', 'Contrasena', 'Ayuda'].includes(name) ? ['Ajustes'] : [];
}
