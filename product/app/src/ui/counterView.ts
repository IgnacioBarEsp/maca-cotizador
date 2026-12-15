// La vista de mostrador del editor (P-50): empieza apagada cada vez que se abre el editor. Vive en su propio módulo para
// que las pruebas monten el editor ya en mostrador (revisión de QA del PR A, m3) sin un atajo en la pantalla.
import { useState, type Dispatch, type SetStateAction } from 'react';

export function useCounterView(): [boolean, Dispatch<SetStateAction<boolean>>] {
  return useState(false);
}
