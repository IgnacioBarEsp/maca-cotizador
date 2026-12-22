// Common modal dialog hook for the web port (#648): native showModal, initial focus inside, focus return,
// a single safe Escape/cancel path, and suspension while Root or the local PIN lock is active.
import { useEffect, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { useAppLocked117 } from './appLock117';

export type ModalFocusTarget = (dialog: HTMLDialogElement) => HTMLElement | null;

export type UseModalDialogOptions = {
  restoreFocus?: boolean;
  initialFocus?: ModalFocusTarget;
  /** Trigger captured explicitly before opening; falls back to document.activeElement. */
  returnFocusTo?: HTMLElement | null;
  /** New port dialogs close while either app lock is active; the PIN dialogs themselves opt out. */
  respectAppLock?: boolean;
};

function firstFocusable(dialog: HTMLDialogElement): HTMLElement | null {
  for (const selector of ['button', 'input', 'select', 'textarea', 'a', '[tabindex]'] as const) {
    for (const node of Array.from(dialog.querySelectorAll<HTMLElement>(selector))) {
      if ((node as HTMLButtonElement).disabled || node.getAttribute('aria-hidden') === 'true') continue;
      if (selector === 'a' && !node.hasAttribute('href')) continue;
      if (selector === '[tabindex]' && node.getAttribute('tabindex') === '-1') continue;
      return node;
    }
  }
  return null;
}

/** Abre un <dialog> modal con showModal, enfoca un control lógico y devuelve el foco al salir. */
export function useModalDialog(arg: boolean | UseModalDialogOptions = true) {
  const options: UseModalDialogOptions = typeof arg === 'boolean'
    ? { restoreFocus: arg, respectAppLock: false }
    : { respectAppLock: true, ...arg };
  const restoreFocus = options.restoreFocus !== false;
  const appLocked = useAppLocked117();
  const suspended = options.respectAppLock === true && appLocked;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<Element | null>(null);
  const previousCaptured = useRef(false);
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (suspended) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!previousCaptured.current) {
      try {
        const explicit = optionsRef.current.returnFocusTo;
        previousFocus.current = explicit ?? (typeof document !== 'undefined' ? document.activeElement : null);
      } catch {
        previousFocus.current = null;
      }
      previousCaptured.current = true;
    }
    try {
      if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
      else if (!dialog.open) dialog.setAttribute('open', '');
    } catch {
      try {
        dialog.setAttribute('open', '');
      } catch {
        // Sin diálogo nativo queda el contenido visible en el árbol.
      }
    }
    let target: HTMLElement | null = null;
    try {
      const custom = optionsRef.current.initialFocus?.(dialog);
      if (custom && custom.isConnected !== false) target = custom;
      if (!target) target = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector<HTMLElement>('[autofocus]');
      if (!target) target = firstFocusable(dialog);
    } catch {
      target = null;
    }
    if (target && typeof target.focus === 'function') {
      try {
        target.focus({ preventScroll: true });
      } catch {
        try { target.focus(); } catch { /* Sin foco disponible. */ }
      }
    } else if (typeof dialog.focus === 'function') {
      try { dialog.focus({ preventScroll: true }); } catch { /* Sin foco disponible. */ }
    }
  }, [suspended]);

  // While a lock covers the app, remove the top-layer dialog before paint; unlocking reopens it in place.
  useLayoutEffect(() => {
    if (!suspended) return;
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || typeof dialog.close !== 'function') return;
    try {
      dialog.close();
    } catch {
      // Ya estaba cerrado.
    }
  }, [suspended]);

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
      if (suspendedRef.current) return;
      const focusBack = (): boolean => {
        const previous = previousFocus.current as HTMLElement | null;
        if (!previous || typeof previous.focus !== 'function' || previous.isConnected === false) return false;
        if ((previous as HTMLButtonElement).disabled === true) return false;
        if (previous.getAttribute?.('aria-hidden') === 'true') return false;
        try {
          const closest = (previous as unknown as { closest?: (selector: string) => Element | null }).closest;
          if (typeof closest === 'function' && closest.call(previous, '[inert], [aria-hidden="true"], dialog:not([open])')) return false;
        } catch {
          // Sin closest: se intenta el foco del disparador vivo.
        }
        try {
          previous.focus({ preventScroll: true });
          return true;
        } catch {
          try {
            previous.focus();
            return true;
          } catch {
            return false;
          }
        }
      };
      focusBack();
      // WebKit may restore native dialog focus on a later task; reassert only while the trigger is still live
      // and no other modal is open, so a closed surface or a new modal never receives a stale focus.
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          if (suspendedRef.current) return;
          try {
            if (typeof document !== 'undefined' && document.querySelector?.('dialog[open]')) return;
          } catch {
            // Sin DOM consultable: se intenta el retorno al disparador vivo.
          }
          focusBack();
        }, 0);
      }
    };
  }, [restoreFocus]);

  return dialogRef;
}

export function ModalDialog117({
  children,
  className,
  labelledBy,
  label,
  testId,
  onEscape,
  canEscape,
  initialFocus,
  returnFocusTo,
}: {
  children: ReactNode;
  className?: string;
  labelledBy?: string;
  label?: string;
  testId?: string;
  onEscape?: () => void;
  canEscape?: () => boolean;
  initialFocus?: ModalFocusTarget;
  returnFocusTo?: HTMLElement | null;
}) {
  const dialogRef = useModalDialog({ initialFocus, respectAppLock: true, returnFocusTo });
  const closing = useRef(false);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    event.preventDefault();
    event.stopPropagation?.();
    if (closing.current) return;
    if (canEscape && !canEscape()) return;
    closing.current = true;
    onEscape?.();
  };

  return (
    <dialog
      ref={dialogRef}
      className={className}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-modal="true"
      data-testid={testId}
      tabIndex={-1}
      onCancel={handleCancel}
    >
      {children}
    </dialog>
  );
}
