// Preferencias v1.17 (#117, #548): versión web con el vocabulario visual medido (prefijo .prefs548).
// Guarda en la misma clave local compartida y el shell aplica el tema a toda la app al momento.
import { useEffect, useState } from 'react';
import { successHaptic } from '../platform/haptics';
import { playSound, soundsSupported } from '../platform/sounds';
import { loadPrefs117, readPrefs117, resolveTheme117, savePrefs117, type Prefs117 } from './prefs117';
import { PinCreate117 } from './PinLock117.web';
import { clearPin117, hasPin117 } from './pinLock117';
import { prefsStyle117 } from './prefsStyle117';
import { purchaseStyle117 } from './purchaseStyle117';

export function Preferences117(props: { onBack(): void; onGuide(): void; onLockNow?(): void }) {
  const [prefs, setPrefs] = useState<Prefs117>(() => {
    const loaded = loadPrefs117();
    const pin = hasPin117();
    if (loaded.pin !== pin) {
      const next = { ...loaded, pin };
      savePrefs117(next);
      return next;
    }
    return loaded;
  });
  const [systemDark, setSystemDark] = useState(false);
  const [pinDialog, setPinDialog] = useState(false);
  const [confirmRemovePin, setConfirmRemovePin] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(media.matches);
    sync();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', sync);
      return () => media.removeEventListener('change', sync);
    }
    media.addListener?.(sync);
    return () => media.removeListener?.(sync);
  }, []);

  const update = (patch: Partial<Prefs117>) => {
    setPrefs((previous) => {
      const next = { ...previous, ...patch };
      savePrefs117(next);
      return next;
    });
  };

  const theme = resolveTheme117(prefs.appearance, systemDark);
  const hasPin = prefs.pin && hasPin117();

  return (
    <div
      className="buy117 prefs548"
      data-workshop-screen="Preferences117"
      data-testid="prefs-page"
      data-theme={theme}
      data-reduce-motion={prefs.reduceMotion ? 'true' : 'false'}
      data-large={prefs.large ? 'true' : 'false'}
    >
      <style>{`${purchaseStyle117}\n${prefsStyle117}`}</style>
      <main className="wrap">
        <header className="head">
          <button
            type="button"
            className="link back"
            data-testid="prefs-back"
            onClick={props.onBack}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7 7 7" />
            </svg>
            Volver
          </button>
          <h1 data-testid="prefs-title">Preferencias</h1>
        </header>

        <section className="panel stack">
          <h2>Sonido y movimiento</h2>

          <label className="field">
            <span>Apariencia</span>
            <select
              data-testid="prefs-appearance"
              value={prefs.appearance}
              onChange={(event) => update({ appearance: readPrefs117({ appearance: event.target.value }).appearance })}
            >
              <option value="day">Día</option>
              <option value="night">Noche</option>
              <option value="device">Como en este dispositivo</option>
            </select>
          </label>

          <label className="spread toggle">
            <span className="toggleCopy">
              <span>Sonidos de florería</span>
              <small data-testid="prefs-fine">Pestañas, ramos, pagos y entregas. El volumen depende de tu equipo.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              data-testid="prefs-audio"
              checked={prefs.audio}
              onChange={(event) => update({ audio: event.target.checked })}
            />
          </label>

          <label className="spread toggle">
            <span className="toggleCopy">
              <span>Vibración al tocar</span>
              <small>Depende del modo del dispositivo.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              data-testid="prefs-vibration"
              checked={prefs.vibration}
              onChange={(event) => update({ vibration: event.target.checked })}
            />
          </label>

          <label className="spread toggle">
            <span className="toggleCopy">
              <span>Reducir movimiento</span>
              <small>Listón y reflejo al avanzar.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              data-testid="prefs-reduce-motion"
              checked={prefs.reduceMotion}
              onChange={(event) => update({ reduceMotion: event.target.checked })}
            />
          </label>

          {soundsSupported ? (
            <button
              type="button"
              className="btn tint"
              data-testid="prefs-trial"
              onClick={() => {
                playSound('agua');
                successHaptic();
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 9C3 1 21 1 12 9ZM15 11C20 0 26 17 15 11ZM14 14C26 15 12 26 14 14ZM10 14C12 26-2 15 10 14ZM9 11C-2 17 4 0 9 11ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0" />
              </svg>
              Probar entrega
            </button>
          ) : null}

          <details>
            <summary>Créditos de sonido</summary>
            <small>Sonniss · GDC 2026 Game Audio Bundle. InMotionAudio, Cinematic Sound Design, Just Sound Effects y Sonic Bat. Uso integrado. Prohibido redistribuir como biblioteca o usar para entrenar IA.</small>
          </details>
        </section>

        <section className="panel stack">
          <h2>En este dispositivo</h2>

          {hasPin ? (
            <button
              type="button"
              className="btn light prefs548-lockNow"
              data-testid="prefs-lock-now"
              onClick={() => props.onLockNow?.()}
            >
              Bloquear ahora
            </button>
          ) : null}

          <label className="check">
            <input
              type="checkbox"
              data-testid="prefs-large"
              checked={prefs.large}
              onChange={(event) => update({ large: event.target.checked })}
            />
            <span>Usar texto grande</span>
          </label>

          <label className="field prefs548-presentationField">
            <span>Cómo ver insumos y ramos</span>
            <select
              className="prefs548-presentationView"
              data-testid="prefs-presentation-view"
              value={prefs.presentationView}
              onChange={(event) =>
                update({
                  presentationView: readPrefs117({ presentationView: event.target.value }).presentationView,
                })
              }
            >
              <option value="grouped">Agrupadas</option>
              <option value="separate">Por separado</option>
            </select>
          </label>

          <label className="spread toggle">
            <span className="toggleCopy">
              <span>Bloqueo con PIN</span>
              <small>Si lo activas, te pediremos el PIN que elijas al abrir o tras 15 minutos sin usar el taller. Los datos locales no están cifrados.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              data-testid="prefs-pin"
              checked={prefs.pin}
              onChange={(event) => {
                if (event.target.checked) {
                  setPinDialog(true);
                } else {
                  setConfirmRemovePin(true);
                }
              }}
            />
          </label>

          {confirmRemovePin ? (
            <div className="prefs548-confirm" role="group" aria-label="Quitar bloqueo con PIN">
              <small>¿Quitar el bloqueo con PIN de este dispositivo?</small>
              <div className="prefs548-confirmActions">
                <button
                  type="button"
                  className="btn"
                  data-testid="prefs-pin-remove"
                  onClick={() => {
                    clearPin117();
                    update({ pin: false });
                    setConfirmRemovePin(false);
                  }}
                >
                  Quitar PIN
                </button>
                <button
                  type="button"
                  className="btn light"
                  data-testid="prefs-pin-keep"
                  onClick={() => setConfirmRemovePin(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <button
          type="button"
          className="link guide"
          data-testid="prefs-guide"
          onClick={(event) => {
            event.currentTarget.focus();
            props.onGuide();
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.5" />
          </svg>
          Ayuda y recorrido
        </button>
      </main>
      {pinDialog ? (
        <PinCreate117
          onDone={() => {
            setPinDialog(false);
            update({ pin: true });
          }}
          onCancel={() => setPinDialog(false)}
        />
      ) : null}
    </div>
  );
}
