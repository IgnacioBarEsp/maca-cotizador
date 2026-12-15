// Puerta de la vitrina del sistema base: solo en desarrollo (`__DEV__`) o en una exportación de QA con EXPO_PUBLIC_VITRINA=1.
// En producción la condición es falsa al compilar, así que la vitrina ni siquiera entra al paquete. En la web se abre con
// `/vitrina` o `?vitrina`; sus controles también se leen del enlace para capturarla sin tocar nada.
import type { Scheme } from './tokens';
import { DEFAULT_VARIANTS, type Variants } from './variants';

export const SECTIONS = ['tokens', 'botones', 'pie', 'campo', 'buscador', 'hoja', 'confirmacion', 'aviso', 'vacio', 'esqueleto', 'pildoras', 'guardado'] as const;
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
  variants: Variants;
  reduced: boolean;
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
    reduced: q.get('reducido') === '1',
    controls: q.get('controles') !== '0',
    variants: {
      serif: pick(q.get('serif'), ['regular', 'bold'] as const, DEFAULT_VARIANTS.serif),
      toast: pick(q.get('aviso'), ['A', 'B'] as const, DEFAULT_VARIANTS.toast),
      saveIndicator: pick(q.get('indicador'), ['A', 'B'] as const, DEFAULT_VARIANTS.saveIndicator),
      skeleton: pick(q.get('esqueleto'), ['A', 'B'] as const, DEFAULT_VARIANTS.skeleton),
      statusTone: pick(q.get('estado'), ['A', 'B'] as const, DEFAULT_VARIANTS.statusTone),
    },
  };
}

export function writeVitrinaState(state: VitrinaState): string {
  const q = new URLSearchParams({ vitrina: '', tema: state.scheme, seccion: state.section });
  const v = state.variants;
  if (v.serif !== DEFAULT_VARIANTS.serif) q.set('serif', v.serif);
  if (v.toast !== DEFAULT_VARIANTS.toast) q.set('aviso', v.toast);
  if (v.saveIndicator !== DEFAULT_VARIANTS.saveIndicator) q.set('indicador', v.saveIndicator);
  if (v.skeleton !== DEFAULT_VARIANTS.skeleton) q.set('esqueleto', v.skeleton);
  if (v.statusTone !== DEFAULT_VARIANTS.statusTone) q.set('estado', v.statusTone);
  if (state.reduced) q.set('reducido', '1');
  if (!state.controls) q.set('controles', '0');
  return '?' + q.toString().replace('vitrina=', 'vitrina');
}
