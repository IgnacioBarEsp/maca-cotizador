// El tema de las pantallas de cotizar (lote 4: editor P-50 y tarjeta P-51). Vive aparte para que QuoteFlow y
// QuoteShareScreen lo compartan sin importarse en círculo.
import { Platform } from 'react-native';
import type { SchemeChoice } from './system/SystemProvider';
import { qaScheme } from './system/vitrinaGate';

/**
 * Día fijo hasta el lote 7 (orquestador, 15 dic): Noche se enciende para toda la app de una vez cuando el lote 7 monte
 * SystemProvider arriba. Estas pantallas ya están hechas solo con tokens, así que están listas para Noche; las capturas
 * de Noche usan `?tema=noche` en una exportación de QA (`qaScheme`), y la florista no llega a ese modo.
 */
export const EDITOR_SCHEME: SchemeChoice = qaScheme(
  typeof __DEV__ !== 'undefined' && __DEV__,
  process.env.EXPO_PUBLIC_VITRINA,
  Platform.OS === 'web' && typeof window !== 'undefined' && window.location ? window.location.search : '',
);
