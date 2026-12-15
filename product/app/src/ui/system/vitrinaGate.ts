// Puerta de la vitrina del sistema base: solo en desarrollo (`__DEV__`) o en una exportación de QA con EXPO_PUBLIC_VITRINA=1.
// En producción la condición es falsa al compilar, así que la vitrina ni siquiera entra al paquete. En la web se abre con
// `/vitrina` o `?vitrina`; sus controles también se leen del enlace para capturarla sin tocar nada.
import type { Scheme } from './tokens';

export const SECTIONS = [
  'tokens', 'botones', 'pie', 'campo', 'buscador', 'hoja', 'confirmacion', 'aviso', 'vacio', 'esqueleto', 'pildoras', 'guardado',
  'navegacion', 'iconos', 'chips', 'lista', 'importe',
] as const;
export type Section = (typeof SECTIONS)[number];

export function vitrinaAllowed(dev: boolean, flag: string | undefined): boolean {
  return dev || flag === '1';
}

export function vitrinaRequested(location: { pathname: string; search: string } | null): boolean {
  if (!location) return false;
  return /^\/vitrina\/?$/.test(location.pathname) || new URLSearchParams(location.search).has('vitrina');
}

export interface VitrinaState {
  scheme: Scheme;
  section: Section;
  /** `undefined` hereda «Reducir movimiento» del sistema; `reducido=1` o `reducido=0` lo fijan. */
  reduced: boolean | undefined;
  /** false con `controles=0`: solo el componente, para las capturas. */
  controls: boolean;
}

const pick = <T extends string>(value: string | null, options: readonly T[], fallback: T): T =>
  value !== null && (options as readonly string[]).includes(value) ? (value as T) : fallback;

export function readVitrinaState(search: string): VitrinaState {
  const q = new URLSearchParams(search);
  return {
    scheme: pick(q.get('tema'), ['dia', 'noche'] as const, 'dia'),
    section: pick(q.get('seccion'), SECTIONS, 'tokens'),
    reduced: q.get('reducido') === '1' ? true : q.get('reducido') === '0' ? false : undefined,
    controls: q.get('controles') !== '0',
  };
}

export function writeVitrinaState(state: VitrinaState): string {
  const q = new URLSearchParams({ vitrina: '', tema: state.scheme, seccion: state.section });
  if (state.reduced !== undefined) q.set('reducido', state.reduced ? '1' : '0');
  if (!state.controls) q.set('controles', '0');
  return '?' + q.toString().replace('vitrina=', 'vitrina');
}

/**
 * Tema de una pantalla ya montada sobre el sistema base antes del lote 7 (lote 4, orquestador, 15 dic): Día siempre, para
 * que no haya una sola pantalla en Noche entre pantallas en Día. Solo en desarrollo o en una exportación de QA
 * (EXPO_PUBLIC_VITRINA=1), `?tema=noche` en la web la pinta en Noche para capturar la especificación de Fable.
 */
export function qaScheme(dev: boolean, flag: string | undefined, search: string): Scheme {
  return vitrinaAllowed(dev, flag) && new URLSearchParams(search).get('tema') === 'noche' ? 'noche' : 'dia';
}
