// Capa visual v1.18: activa los tokens del kit en la raíz mientras una pantalla del taller los consume.
import { useEffect } from 'react';

export function useKit118Surface(): void {
  useEffect(() => {
    try {
      const root = typeof document !== 'undefined' ? document.documentElement : null;
      root?.classList?.add('kit');
    } catch {
      // Sin DOM (SSR o pruebas sin navegador) se usan los valores de respaldo del CSS.
    }
  }, []);
}
