// Bloqueo con PIN local v1.17 (#548): diálogos modales de creación, desbloqueo y «Olvidé mi PIN».
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  PIN_FIRST_WAIT_MS,
  createPin117,
  pinLockoutRemaining117,
  pinWaitText117,
  recordPinFailure117,
  resetPinAttempts117,
  verifyPin117,
} from './pinLock117';
import { prefsStyle117 } from './prefsStyle117';
import { pinV118Style } from './pinV118Style';
import { purchaseStyle117 } from './purchaseStyle117';
import { useKit118Surface } from './kit118Surface';

const PIN_KEYS: Array<string | null> = ['1', '2', '3', '4', '5', '6', '7', '8', '9', null, '0', 'del'];

function focusLockDialog117(dialog: HTMLDialogElement): void {
  try {
    const target = typeof dialog.querySelector === 'function'
      ? dialog.querySelector('.pin548-keypad, [autofocus], button, input') as HTMLElement | null
      : null;
    if (target && typeof target.focus === 'function') {
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
      return;
    }
    if (typeof dialog.focus === 'function') dialog.focus({ preventScroll: true });
  } catch {
    // El diálogo nativo ya coloca el foco al abrirse.
  }
}

/** Si «Atrás» o el navegador cierra el diálogo mientras sigue el bloqueo, lo vuelve a abrir de inmediato. */
export function reopenLockDialog117(dialog: HTMLDialogElement | null, alive: boolean): void {
  if (!alive || !dialog || dialog.open) return;
  try {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      focusLockDialog117(dialog);
      return;
    }
    dialog.setAttribute('open', '');
    focusLockDialog117(dialog);
  } catch {
    try {
      dialog.setAttribute('open', '');
      focusLockDialog117(dialog);
    } catch {
      // Sin diálogo disponible queda el contenido visible en el árbol.
    }
  }
}

/** Abre un <dialog> modal y lo cierra al desmontar; devuelve el foco a donde estaba si se pide. */
function useModalDialog(restoreFocus = true) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<Element | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    try {
      previousFocus.current = typeof document !== 'undefined' ? document.activeElement : null;
    } catch {
      previousFocus.current = null;
    }
    try {
      if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } catch {
      try {
        dialog.setAttribute('open', '');
      } catch {
        // Sin diálogo nativo queda el contenido visible en el árbol.
      }
    }
  }, [restoreFocus]);
  useLayoutEffect(() => {
    return () => {
      const dialog = dialogRef.current;
      // El ref se anula antes de cerrar para que el onClose de Atrás no reabra un diálogo que se desmonta.
      dialogRef.current = null;
      try {
        if (dialog && dialog.open && typeof dialog.close === 'function') dialog.close();
      } catch {
        // Ya estaba cerrado.
      }
      if (!restoreFocus) return;
      try {
        const previous = previousFocus.current as HTMLElement | null;
        if (previous && typeof previous.focus === 'function' && previous.isConnected !== false) previous.focus();
      } catch {
        // El foco anterior pudo desaparecer.
      }
    };
  }, [restoreFocus]);
  return dialogRef;
}

export function PinCreate117(props: { onDone(): void; onCancel(): void }) {
  useKit118Surface();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useModalDialog();

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await createPin117(first, second);
      if (result.ok) {
        props.onDone();
        return;
      }
      setError(result.error);
    } catch {
      setError('No se pudo crear el PIN en este navegador.');
    }
    setBusy(false);
  };

  return (
    <dialog
      ref={dialogRef}
      className="pin548 pin548-createDialog"
      data-testid="pin-create"
      aria-labelledby="pin548-create-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) props.onCancel();
      }}
    >
      <style>{`${purchaseStyle117}\n${prefsStyle117}\n${pinV118Style}`}</style>
      <form className="pin548-panel" onSubmit={submit} noValidate>
        <button
          type="button"
          className="pin548-close"
          data-testid="pin-close"
          aria-label="Cerrar"
          onClick={() => {
            if (!busy) props.onCancel();
          }}
        >
          ×
        </button>
        <span className="pin548-tag">Taller floral</span>
        <h2 id="pin548-create-title" className="pin548-title">Crear PIN local</h2>
        <p className="pin548-copy">
          Se pedirá al abrir o tras 15 minutos sin actividad. Los datos de este navegador siguen sin cifrar.
        </p>
        <label className="pin548-field">
          <span>PIN de 4 dígitos</span>
          <input
            ref={firstRef}
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            data-testid="pin-first"
            value={first}
            onChange={(event) => {
              setFirst(event.target.value);
              if (error) setError('');
            }}
          />
        </label>
        <label className="pin548-field">
          <span>Repite el PIN</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            data-testid="pin-second"
            value={second}
            onChange={(event) => {
              setSecond(event.target.value);
              if (error) setError('');
            }}
          />
        </label>
        <small role="alert" className="pin548-alert" data-testid="pin-create-error">{error}</small>
        <div className="pin548-actions">
          <button
            type="submit"
            className="btn pin548-primary"
            data-testid="pin-on"
            disabled={busy}
          >
            Activar bloqueo
          </button>
          <button
            type="button"
            className="btn light"
            data-testid="pin-cancel"
            disabled={busy}
            onClick={props.onCancel}
          >
            Volver
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function PinLock117(props: { name?: string; onUnlock(): void; onForgot(): void }) {
  useKit118Surface();
  const initialWait = (): number => {
    try {
      return pinLockoutRemaining117(Date.now());
    } catch {
      return 0;
    }
  };
  const [value, setValue] = useState('');
  const [error, setError] = useState<'' | 'mismatch' | 'check' | 'wait'>(() => (initialWait() > 0 ? 'wait' : ''));
  const [waitMs, setWaitMs] = useState<number>(() => initialWait());
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const dialogRef = useModalDialog(false);
  const keypadRef = useRef<HTMLDivElement | null>(null);
  const waiting = waitMs > 0;

  useEffect(() => {
    keypadRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const tick = (): void => {
      const remaining = pinLockoutRemaining117(Date.now());
      setWaitMs(remaining);
      if (remaining <= 0) {
        setError('');
        setValue('');
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [waiting]);

  const check = async (candidate: string) => {
    busyRef.current = true;
    try {
      const ok = await verifyPin117(candidate);
      if (!mountedRef.current) return;
      if (ok) {
        resetPinAttempts117();
        props.onUnlock();
        return;
      }
      const failure = recordPinFailure117(Date.now());
      if (failure.remainingMs > 0) {
        setError('wait');
        setWaitMs(failure.remainingMs);
      } else {
        setError('mismatch');
      }
      setValue('');
    } catch {
      if (!mountedRef.current) return;
      setError('check');
      setValue('');
    } finally {
      busyRef.current = false;
    }
  };

  const pressDigit = (digit: string) => {
    if (busyRef.current || waitMs > 0) return;
    if (error) setError('');
    const next = (value + digit).slice(0, 4);
    setValue(next);
    if (next.length === 4) void check(next);
  };

  const pressDelete = () => {
    if (busyRef.current || waitMs > 0) return;
    if (error) setError('');
    setValue((previous) => previous.slice(0, -1));
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      event.stopPropagation();
      return;
    }
    if (/^[0-9]$/.test(key)) {
      event.preventDefault();
      event.stopPropagation();
      pressDigit(key);
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      event.stopPropagation();
      pressDelete();
      return;
    }
    // Captura el resto de las teclas para que no actúen sobre el taller inerte; Tab, Enter y espacio siguen usando el teclado.
    event.stopPropagation();
    if (key !== 'Tab' && key !== 'Enter' && key !== ' ') event.preventDefault();
  };

  const errorText =
    error === 'wait'
      ? `Demasiados intentos. Espera ${pinWaitText117(waitMs > 0 ? waitMs : PIN_FIRST_WAIT_MS)} antes de intentar de nuevo.`
      : error === 'mismatch'
        ? 'El PIN no coincide. Inténtalo de nuevo.'
        : error === 'check'
          ? 'No pudimos comprobar el PIN.'
          : '';

  return (
    <dialog
      ref={dialogRef}
      className="buy117 pin548 pin548-lock"
      data-testid="pin-lock"
      aria-labelledby="pin548-lock-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
      }}
      onClose={() => reopenLockDialog117(dialogRef.current, mountedRef.current)}
      onKeyDown={onKeyDown}
    >
      <style>{`${purchaseStyle117}\n${prefsStyle117}\n${pinV118Style}`}</style>
      <main className="pin548-lockBody k118" data-workshop-screen="PinLock117">
        <span className="pin548-tag">Taller floral</span>
        <h1 id="pin548-lock-title" className="pin548-lockTitle">Bienvenida</h1>
        <p className="pin548-lead">Ingresa tu PIN</p>
        <p className="pin548-name">{props.name ? props.name : 'Solo en este dispositivo'}</p>

        <div className="pin548-dots" role="status" aria-label="PIN de cuatro dígitos">
          <span className="pin548-sr">{`${value.length} de 4 dígitos`}</span>
          {[0, 1, 2, 3].map((index) => (
            <span
              key={index}
              className={index < value.length ? 'pin548-dot pin548-dotOn' : 'pin548-dot'}
              aria-hidden="true"
            />
          ))}
        </div>

        <div role="alert" className="pin548-alert pin548-lockAlert" data-testid="pin-error">
          {errorText}
        </div>

        <div
          ref={keypadRef}
          className="pin548-keypad"
          aria-label="Teclado numérico"
          role="group"
          tabIndex={-1}
        >
          {PIN_KEYS.map((key, index) => {
            if (key === null) {
              return <span key={`gap-${index}`} className="pin548-keyGap" aria-hidden="true" />;
            }
            if (key === 'del') {
              return (
                <button
                  key="del"
                  type="button"
                  className="pin548-key pin548-keyGhost"
                  data-testid="pin-del"
                  aria-label="Borrar dígito"
                  onClick={pressDelete}
                >
                  ⌫
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                className="pin548-key"
                data-testid={`pin-digit-${key}`}
                onClick={() => pressDigit(key)}
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="pin548-forgot"
          data-testid="pin-forgot"
          onClick={props.onForgot}
        >
          Olvidé mi PIN
        </button>
      </main>
    </dialog>
  );
}

export function PinForgot117(props: { onConfirm(): Promise<boolean>; onCancel(): void }) {
  useKit118Surface();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useModalDialog();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    cancelRef.current?.focus();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    let ok = false;
    try {
      ok = await props.onConfirm();
    } catch {
      ok = false;
    }
    if (!mountedRef.current) return;
    if (!ok) {
      setError('No se pudo cerrar sesión. El PIN sigue activo.');
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="pin548 pin548-forgotDialog"
      data-testid="pin-forgot-dialog"
      aria-labelledby="pin548-forgot-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) props.onCancel();
      }}
    >
      <style>{`${purchaseStyle117}\n${prefsStyle117}\n${pinV118Style}`}</style>
      <span className="pin548-tag">Taller floral</span>
      <h2 id="pin548-forgot-title" className="pin548-title">¿Olvidaste tu PIN?</h2>
      <p className="pin548-copy">Se cerrará la sesión en este dispositivo y se quitará el PIN. Los cambios sin enviar quedan guardados en este dispositivo para cuando vuelva a entrar. Los datos del taller no se borran.</p>
      <small role="alert" className="pin548-alert" data-testid="pin-forgot-error">{error}</small>
      <div className="pin548-actions">
        <button
          type="button"
          className="btn"
          data-testid="pin-forgot-confirm"
          disabled={busy}
          onClick={() => void confirm()}
        >
          {busy ? 'Cerrando sesión…' : 'Cerrar sesión y quitar PIN'}
        </button>
        <button
          ref={cancelRef}
          type="button"
          className="btn light"
          data-testid="pin-forgot-cancel"
          disabled={busy}
          onClick={props.onCancel}
        >
          Cancelar
        </button>
      </div>
    </dialog>
  );
}
