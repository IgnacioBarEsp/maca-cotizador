// Fixture E0 de navegador real (#657): filas + host protegido + acciones de prueba; sin dominio ni datos reales.
import { useEffect, useRef, useState } from 'react';
import { obtenerGestorGestos118, type MotorGestos118, type FilaGestos118 } from '../../src/ui/gestosWeb118';

type ClickState = { clicks: number; last: string };

export function GestosEngineFixture() {
  const [clicks, setClicks] = useState<ClickState>({ clicks: 0, last: '' });
  const [locked, setLocked] = useState(false);
  const [lockAfter, setLockAfter] = useState(false);
  const lockAfterRef = useRef(false);
  const motorRef = useRef<MotorGestos118 | null>(null);
  const clicksRef = useRef(clicks);
  clicksRef.current = clicks;
  lockAfterRef.current = lockAfter;

  useEffect(() => {
    const host = document.querySelector<HTMLElement>('[data-gestos-host]');
    const run = (name: string) => {
      const next = { clicks: clicksRef.current.clicks + 1, last: name };
      clicksRef.current = next;
      setClicks(next);
      (globalThis as unknown as { __gestosClicks?: ClickState }).__gestosClicks = next;
    };
    const motor = obtenerGestorGestos118(document, window, host);
    motorRef.current = motor;
    (globalThis as unknown as { __macaGestosMotor?: MotorGestos118 }).__macaGestosMotor = motor;
    const rowId = (x: HTMLElement) => x.dataset.gestosRow ?? '';
    const spec: FilaGestos118 = {
      id: 'gestos-engine-row',
      sel: '[data-gestos-row]',
      puede: (el) => !document.body.hasAttribute('data-app-lock')
        && !el.closest('[inert],[hidden],[aria-hidden="true"]')
        && el.isConnected,
      izq: (el) => [
        { t: 'Compartir', ico: 'compartir', tono: 'verde', run: (x) => run(`${rowId(x)}:Compartir`) },
        { t: 'Archivar', ico: 'archivar', tono: 'tinta', run: (x) => run(`${rowId(x)}:Archivar`) },
      ],
      der: (el) => ({
        t: 'Avanzar', ico: 'check', tono: 'verde', boton: false,
        run: (x) => run(`${rowId(x)}:Avanzar`),
      }),
      menu: (el) => {
        const row = rowId(el);
        return {
          t: `Acciones ${row}`, s: 'Ficticio',
          items: [
            { t: 'Abrir', ico: 'abrir', run: (x) => run(`${rowId(x)}:Abrir`) },
            { t: 'Cancelar', ico: 'cancelar', tono: 'rojo', color: 'var(--k-red)', run: (x) => run(`${rowId(x)}:Cancelar`) },
          ],
        };
      },
    };
    const unregister = motor.registrarFila(spec);
    const onPointerUp = (event: PointerEvent) => {
      if (lockAfterRef.current && event.target instanceof Element && event.target.closest('[data-gestos-row]')) {
        document.body.setAttribute('data-app-lock', 'locked');
        document.getElementById('gestos-superficie')?.setAttribute('inert', '');
        document.getElementById('gestos-superficie')?.setAttribute('aria-hidden', 'true');
        setLocked(true);
      }
    };
    document.addEventListener('pointerup', onPointerUp, true);
    return () => {
      document.removeEventListener('pointerup', onPointerUp, true);
      unregister();
      motor.destruir();
      motorRef.current = null;
    };
  }, []);

  const toggleLock = () => {
    const next = !locked;
    setLocked(next);
    if (next) {
      document.body.setAttribute('data-app-lock', 'locked');
      document.getElementById('gestos-superficie')?.setAttribute('inert', '');
      document.getElementById('gestos-superficie')?.setAttribute('aria-hidden', 'true');
    } else {
      document.body.removeAttribute('data-app-lock');
      document.getElementById('gestos-superficie')?.removeAttribute('inert');
      document.getElementById('gestos-superficie')?.removeAttribute('aria-hidden');
    }
  };

  return (
    <div>
      <button type="button" data-testid="gestos-lock" onClick={toggleLock}>{locked ? 'Desbloquear' : 'Bloquear'}</button>
      <button type="button" data-testid="gestos-lock-after" onClick={() => setLockAfter((v) => !v)}>{lockAfter ? 'Bloquear al soltar: sí' : 'Bloquear al soltar: no'}</button>
      <output data-testid="gestos-clicks">{clicks.clicks}|{clicks.last}</output>
      <div id="gestos-superficie" data-locked={locked ? 'true' : 'false'} style={{ width: 350 }}>
        <div data-testid="gestos-list" style={{ width: 350 }}>
          <button type="button" data-gestos-row="a" data-testid="gestos-row-a"
            style={{ display: 'block', width: 350, minHeight: 64, textAlign: 'left' }}>Fila A ficticia</button>
          <button type="button" data-gestos-row="b" data-testid="gestos-row-b"
            style={{ display: 'block', width: 350, minHeight: 64, textAlign: 'left' }}>Fila B ficticia</button>
        </div>
        <div data-gestos-host="1" data-testid="gestos-host" />
      </div>
    </div>
  );
}
