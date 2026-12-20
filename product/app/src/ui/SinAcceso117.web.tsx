import { useState, type FormEvent } from 'react';
import { actionOutcome, pendingDeleteLine } from '../order/accountProfile117';
import { SIN_ACCESO_TEXTO117, SIN_ACCESO_TITULO117 } from '../order/people117';
import { settingsStyle117 } from './settingsStyle117';

export type SinAcceso117Props = {
  onSignOut: () => Promise<unknown> | unknown;
  /** Borra la cuenta que estaba vinculada antes de perder el acceso; la autoridad y la contraseña las valida useSession. */
  onDeleteAccount?: (password: string) => Promise<unknown> | unknown;
  /** false oculta el borrado (por ejemplo, un intento de entrar a una cuenta ajena que no estaba vinculada aquí). */
  canDelete?: boolean;
  /** outbox + fotos + fallidos + conflictos: conteo conservador para el aviso de borrado. */
  pending?: number;
  busy?: boolean;
  message?: string;
};

/** Pantalla de una cuenta en `sin_acceso`: explica el estado, permite cerrar sesión y borrar la cuenta con contraseña. */
export function SinAcceso117({
  onSignOut,
  onDeleteAccount,
  canDelete = true,
  pending = 0,
  busy = false,
  message = '',
}: SinAcceso117Props) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const working = busy || deleting;
  const allowDelete = canDelete !== false && typeof onDeleteAccount === 'function';

  async function signOutNow() {
    if (working) return;
    setError('');
    try {
      await onSignOut();
    } catch (failure) {
      setError(failure instanceof Error && failure.message.trim() !== '' ? failure.message.trim() : 'No pude cerrar la sesión. Inténtalo de nuevo.');
    }
  }

  async function confirmDelete(event?: FormEvent) {
    event?.preventDefault();
    if (!allowDelete || typeof onDeleteAccount !== 'function' || password === '' || working) return;
    const exactPassword = password;
    setDeleting(true);
    setError('');
    try {
      const outcome = actionOutcome(
        await onDeleteAccount(exactPassword),
        'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.',
      );
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      setPassword('');
      setDeleteOpen(false);
    } catch (failure) {
      setError(
        failure instanceof Error && failure.message.trim() !== ''
          ? failure.message.trim()
          : 'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.',
      );
    } finally {
      setDeleting(false);
    }
  }

  const shownError = error || message;

  return (
    <main className="buy117 settings557 sinAcceso557" data-testid="sin-access-page" data-workshop-screen="SinAcceso117" aria-busy={working}>
      <style>{settingsStyle117}</style>
      <div className="wrap">
        <header className="head">
          <h1>{SIN_ACCESO_TITULO117}</h1>
        </header>
        <div className="stack">
          <p>{SIN_ACCESO_TEXTO117}</p>
          {shownError !== '' ? (
            <p className="warn" role="alert" data-testid="sin-access-error">
              {shownError}
            </p>
          ) : null}
          <div className="stack actionsStack">
            <button
              type="button"
              className="btn light"
              data-testid="sin-access-signout"
              disabled={working}
              onClick={() => {
                void signOutNow();
              }}
            >
              {deleting ? 'Procesando…' : 'Cerrar sesión'}
            </button>
          </div>

          {allowDelete ? (
            deleteOpen ? (
              <form className="stack" data-testid="sin-access-delete-form" noValidate onSubmit={(event) => void confirmDelete(event)}>
                <p>Tu correo y contraseña dejan de servir en MACA y este teléfono borra lo tuyo. Lo que guardaste en la cuenta del taller se queda.</p>
                <p data-testid="sin-access-delete-pending">{pendingDeleteLine(pending)}</p>
                <label className="field">
                  <span>Tu contraseña</span>
                  <input
                    type="password"
                    name="delete-password"
                    autoComplete="current-password"
                    data-testid="sin-access-delete-password"
                    value={password}
                    disabled={working}
                    autoFocus
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError('');
                    }}
                  />
                </label>
                <div className="stack actionsStack">
                  <button
                    type="submit"
                    className="btn"
                    data-testid="sin-access-delete-confirm"
                    disabled={working || password === ''}
                  >
                    {deleting ? 'Borrando…' : 'Borrar mi cuenta'}
                  </button>
                  <button
                    type="button"
                    className="btn light"
                    data-testid="sin-access-delete-cancel"
                    disabled={working}
                    onClick={() => {
                      setDeleteOpen(false);
                      setPassword('');
                      setError('');
                    }}
                  >
                    Conservar mi cuenta
                  </button>
                </div>
              </form>
            ) : (
              <div className="stack actionsStack">
                <button
                  type="button"
                  className="btn light"
                  data-testid="sin-access-delete"
                  disabled={working}
                  onClick={() => {
                    setDeleteOpen(true);
                    setPassword('');
                    setError('');
                  }}
                >
                  Borrar mi cuenta
                </button>
              </div>
            )
          ) : null}

          {working ? <small>Procesando…</small> : null}
        </div>
      </div>
    </main>
  );
}
