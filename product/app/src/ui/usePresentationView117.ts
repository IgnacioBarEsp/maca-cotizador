// Vista de insumos y ramos (#614): preferencia local del dispositivo, sin tocar clases de tema.
import { useSyncExternalStore } from 'react';
import {
  loadPrefs117,
  subscribePrefs117,
  type PresentationView117,
} from './prefs117';

function getPresentationView117(): PresentationView117 {
  return loadPrefs117().presentationView;
}

function getServerPresentationView117(): PresentationView117 {
  return 'grouped';
}

/** Lee la vista guardada como cadena primitiva estable; en SSR arranca en Agrupadas. */
export function usePresentationView117(): PresentationView117 {
  return useSyncExternalStore(
    subscribePrefs117,
    getPresentationView117,
    getServerPresentationView117,
  );
}
