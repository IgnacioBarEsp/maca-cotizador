import type { SoundCue } from './sound-cues';

/** The takes Ignacio chose by ear on 9 Dec 2026; sources and licence in assets/sounds/LICENCIAS.md. */
export const SOUND_FILES: Readonly<Record<SoundCue, number>> = {
  liston: require('../../assets/sounds/liston-canasta.m4a') as number,
  firma: require('../../assets/sounds/firma-punteo.m4a') as number,
  pago: require('../../assets/sounds/pago-moneda.m4a') as number,
  pagoCompleto: require('../../assets/sounds/pago-monedas.m4a') as number,
  agua: require('../../assets/sounds/agua-ola.m4a') as number,
  petalo: require('../../assets/sounds/petalo-hoja.m4a') as number,
  clienta: require('../../assets/sounds/clienta-cajita.m4a') as number,
};
