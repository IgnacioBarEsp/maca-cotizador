import { useEffect, useRef } from 'react';

/** Exact consequence text of retiring a saved presentation (A-R2, #609). */
export const PRESENTATION_BIN_TEXT117 =
  'Deja de aparecer al elegir insumos para nuevas recetas. Se conservan la compra, el saldo y el historial.';
export const PRESENTATION_RETIRE_TEXT117 = PRESENTATION_BIN_TEXT117;

export type PresentationBinNoticeKind117 = 'pending' | 'retired' | 'conflict' | 'error';
export type PresentationBinNoticeProps117 = {
  kind: PresentationBinNoticeKind117;
  presentationName: string;
  message?: string;
  busy?: boolean;
  /** Action described by a pending/conflict notice; defaults to retire for pending. */
  action?: 'retire' | 'restore';
  /** Canonical presentation state after a conflict; false means it is no longer retired. */
  presentationRetired?: boolean;
  onUndo?: () => void;
};

const ACTION = {
  minHeight: 48, minWidth: 48, padding: '0 8px', display: 'inline-flex',
  alignItems: 'center', justifyContent: 'center', border: 0, background: 'transparent',
  color: 'inherit', font: 'inherit', textDecoration: 'underline', cursor: 'pointer',
} as const;
const NOTICE = {
  display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, margin: 0,
  padding: '8px 12px', borderRadius: 12, overflowWrap: 'anywhere',
} as const;

/** Compact notice for retiring one saved presentation. Focuses Deshacer, or the alert on conflict. */
export function PresentationBinNotice117({
  kind,
  presentationName,
  message = '',
  busy = false,
  action,
  presentationRetired = true,
  onUndo,
}: PresentationBinNoticeProps117) {
  const alert = useRef<HTMLDivElement | null>(null);
  const undo = useRef<HTMLButtonElement | null>(null);
  const name = presentationName.trim() || 'Presentación';
  const resolutionAction = action ?? (kind === 'conflict' ? 'restore' : 'retire');
  const holdPresentations =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  useEffect(() => {
    if (kind === 'retired') {
      if (!holdPresentations && !busy) undo.current?.focus();
      return;
    }
    alert.current?.focus();
  }, [kind, presentationName, message, busy, action, presentationRetired, holdPresentations]);

  if (kind === 'pending') {
    const text = resolutionAction === 'restore'
      ? `Restauración pendiente: «${name}». Te avisaremos cuando quede guardada.`
      : `Retiro pendiente: «${name}». Te avisaremos cuando quede guardado.`;
    return (
      <div ref={alert} className="msg" role="status" tabIndex={-1} aria-busy="true"
        data-testid="presentation-bin-pending" style={NOTICE}>
        <span data-testid="presentation-bin-notice">{text}</span>
        {!holdPresentations && resolutionAction === 'retire' && (
          <button ref={undo} type="button" className="link" data-testid="presentation-bin-undo"
            aria-label={`Deshacer retiro de ${name}`} disabled aria-busy="true"
            style={ACTION}>Deshacer</button>
        )}
      </div>
    );
  }
  if (kind === 'retired') {
    return (
      <div ref={alert} className="msg" role="status" data-testid="presentation-bin-notice" style={NOTICE}>
        <span>
          <span>{`Presentación «${name}» retirada.`}</span>{' '}
          <span>{PRESENTATION_BIN_TEXT117}</span>
        </span>
        {!holdPresentations && (
          <button ref={undo} type="button" className="link" data-testid="presentation-bin-undo"
            aria-label={`Deshacer retiro de ${name}`} disabled={busy} aria-busy={busy}
            onClick={onUndo} style={ACTION}>Deshacer</button>
        )}
      </div>
    );
  }
  if (kind === 'conflict') {
    const detail = message.trim() || 'La lista de presentaciones cambió.';
    const review = /revis/i.test(detail)
      ? ''
      : resolutionAction === 'retire'
        ? ' Revisa la ficha antes de volver a intentarlo.'
        : ' Revisa la ficha en la Papelera antes de volver a intentarlo.';
    const sentence = resolutionAction === 'retire' && !presentationRetired
      ? `La presentación «${name}» no se retiró.`
      : presentationRetired
        ? `La presentación «${name}» sigue retirada.`
        : `La presentación «${name}» ya no está retirada.`;
    return (
      <div ref={alert} className="msg warn" role="alert" tabIndex={-1}
        data-testid="presentation-bin-conflict" style={{ ...NOTICE, display: 'block' }}>
        {`${sentence} ${detail}${review}`}
      </div>
    );
  }
  return (
    <div ref={alert} className="msg warn" role="alert" tabIndex={-1}
      data-testid="presentation-bin-error" style={{ ...NOTICE, display: 'block' }}>
      {`No se pudo retirar «${name}». ${message.trim() || 'Inténtalo de nuevo.'}`}
    </div>
  );
}

export default PresentationBinNotice117;
