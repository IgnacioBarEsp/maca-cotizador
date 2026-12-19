import { SIN_ACCESO_TEXTO117, SIN_ACCESO_TITULO117 } from '../order/people117';
import { settingsStyle117 } from './settingsStyle117';

export type SinAcceso117Props = {
  onSignOut: () => Promise<unknown> | unknown;
  busy?: boolean;
  message?: string;
};

/** Pantalla de una cuenta en `sin_acceso`: explica el estado y ofrece «Cerrar sesión»; #562 agrega «Borrar mi cuenta». */
export function SinAcceso117({ onSignOut, busy = false, message = '' }: SinAcceso117Props) {
  return (
    <main className="buy117 settings557 sinAcceso557" data-testid="sin-access-page" data-workshop-screen="SinAcceso117" aria-busy={busy}>
      <style>{settingsStyle117}</style>
      <div className="wrap">
        <header className="head">
          <h1>{SIN_ACCESO_TITULO117}</h1>
        </header>
        <div className="stack">
          <p>{SIN_ACCESO_TEXTO117}</p>
          {message !== '' ? (
            <p className="warn" role="alert">
              {message}
            </p>
          ) : null}
          <div className="stack actionsStack">
            <button
              type="button"
              className="btn light"
              data-testid="sin-access-signout"
              disabled={busy}
              onClick={() => {
                void onSignOut();
              }}
            >
              Cerrar sesión
            </button>
          </div>
          {busy ? <small>Procesando…</small> : null}
        </div>
      </div>
    </main>
  );
}
