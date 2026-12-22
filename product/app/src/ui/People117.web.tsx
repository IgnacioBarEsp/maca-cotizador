import { useEffect, useRef, useState, type RefObject } from 'react';
import { PERMISSIONS, type Permission, type Role } from '../../../shared/src/domain/accounts';
import {
  AYUDA_SUMAR_PERSONA117,
  AVISO_CUENTA_CAMBIO117,
  DESCRIPCION_ADMINISTRADORA117,
  DESCRIPCION_COLABORADORA117,
  ETIQUETAS_PERMISO117,
  accionPrimaria117,
  accionSecundaria117,
  agruparPersonas117,
  avisoAccion117,
  causaPermisosApagados117,
  consecuenciaConfirmacion117,
  esConflictoCuenta117,
  etiquetaPrimaria117,
  lineaPersona117,
  mostrarAcciones117,
  nombrePersona117,
  permisosEditables117,
  permisosElegidos117,
  preguntaConfirmacion117,
  tituloDetalle117,
  tituloPersona117,
  type AccionPersona117,
  type ConfirmacionPersona117,
  type Persona117,
} from '../order/people117';
import { settingsStyle117 } from './settingsStyle117';
import { peopleV118Style } from './peopleV118Style';
import { useKit118Surface } from './kit118Surface';

function personaIniciales117(entry: Persona117): string {
  const words = nombrePersona117(entry).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '·';
  return words.slice(0, 2).map((word) => Array.from(word)[0]?.toLocaleUpperCase('es') ?? '').join('');
}

export type People117Props = {
  admin: boolean;
  account?: { uid: string; name?: string | null } | null;
  people: readonly Persona117[] | null;
  busy?: boolean;
  holdRemoval?: boolean;
  message?: string;
  back: () => void;
  onAccount: () => void;
  loadPeople: () => Promise<void> | void;
  changePerson: (
    uid: string,
    action: AccionPersona117,
  ) => Promise<boolean | void> | boolean | void;
  /** Solicitud de Avisos: abre directamente la persona concreta cuando la lectura ya la incluye. */
  initialUid?: string;
  /** «Volver» del detalle abierto desde Avisos regresa a la bandeja con el foco en la solicitud. */
  onNoticeBack?: () => void;
};

function useConfirmDialog117(
  open: boolean,
  initialFocus: RefObject<HTMLButtonElement | null>,
) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const originRef = useRef<HTMLElement | null>(null);

  const close = () => {
    const dialog = ref.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    const origin = originRef.current;
    originRef.current = null;
    if (origin && origin.isConnected) origin.focus();
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    if (!dialog.open) {
      originRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      initialFocus.current?.focus();
    }
    return () => {
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      const origin = originRef.current;
      originRef.current = null;
      if (origin && origin.isConnected) origin.focus();
    };
  }, [open, initialFocus]);

  return { ref, close };
}

export function People117(props: People117Props) {
  useKit118Surface();
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [rights, setRights] = useState<{ role: Role; permissions: Permission[] }>({
    role: 'colaboradora',
    permissions: [],
  });
  const [confirm, setConfirm] = useState<ConfirmacionPersona117 | null>(null);
  const [working, setWorking] = useState(false);
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const loadRef = useRef(props.loadPeople);
  const onAccountRef = useRef(props.onAccount);
  const redirectedRef = useRef(false);
  const initialOpenedRef = useRef<string | null>(null);
  const cancelConfirmRef = useRef<HTMLButtonElement | null>(null);
  loadRef.current = props.loadPeople;
  onAccountRef.current = props.onAccount;

  useEffect(() => {
    const initialUid = props.initialUid;
    if (!props.admin || initialUid === undefined || props.people === null) return;
    if (initialOpenedRef.current === initialUid) return;
    const entry = props.people.find((person) => person.uid === initialUid);
    if (!entry) return;
    initialOpenedRef.current = initialUid;
    setLocalError('');
    setNotice(null);
    setConfirm(null);
    setSelectedUid(entry.uid);
    setRights({
      role: entry.role === 'admin' ? 'admin' : 'colaboradora',
      permissions: entry.status === 'pendiente' ? [] : permisosElegidos117(entry.permissions),
    });
  }, [props.admin, props.initialUid, props.people]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (props.admin) {
      redirectedRef.current = false;
      void loadRef.current();
      return;
    }
    if (!redirectedRef.current) {
      redirectedRef.current = true;
      onAccountRef.current();
    }
  }, [props.admin]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const people = props.people ?? [];
  const selected = selectedUid !== null ? people.find((entry) => entry.uid === selectedUid) ?? null : null;
  const groups = agruparPersonas117(people);
  const meUid = props.account?.uid ?? null;
  const busy = working || props.busy === true;
  const error = localError !== '' ? localError : props.message ?? '';

  const confirmOpen = confirm !== null && selected !== null;
  const { ref: confirmRef, close: closeConfirmDialog } = useConfirmDialog117(confirmOpen, cancelConfirmRef);

  const selectedKey = selected
    ? `${selected.uid}|${selected.status}|${selected.role}|${selected.permissions.join(',')}`
    : '';
  const lastMessageRef = useRef(props.message ?? '');

  useEffect(() => {
    if (!selected) return;
    setRights({
      role: selected.role === 'admin' ? 'admin' : 'colaboradora',
      permissions: selected.status === 'pendiente' ? [] : permisosElegidos117(selected.permissions),
    });
    // Solo se refrescan cuando cambia la cuenta leída; editar los interruptores no toca la clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  useEffect(() => {
    const message = props.message ?? '';
    if (message === lastMessageRef.current) return;
    lastMessageRef.current = message;
    if (message !== '' && selectedUid !== null && esConflictoCuenta117(message)) {
      closeConfirmDialog();
      setSelectedUid(null);
      setConfirm(null);
      setLocalError('');
      setNotice(AVISO_CUENTA_CAMBIO117);
      void Promise.resolve(loadRef.current()).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.message, selectedUid]);

  useEffect(() => {
    if (selectedUid !== null && props.people !== null && !props.people.some((entry) => entry.uid === selectedUid)) {
      closeConfirmDialog();
      setSelectedUid(null);
      setConfirm(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUid, props.people]);

  if (!props.admin) return null;

  const openPerson = (entry: Persona117) => {
    setLocalError('');
    setNotice(null);
    setConfirm(null);
    setSelectedUid(entry.uid);
    setRights({
      role: entry.role === 'admin' ? 'admin' : 'colaboradora',
      permissions: entry.status === 'pendiente' ? [] : permisosElegidos117(entry.permissions),
    });
  };

  const cancelConfirm = () => {
    closeConfirmDialog();
    setConfirm(null);
  };

  const closeDetail = () => {
    if (busy) return;
    closeConfirmDialog();
    if (
      props.onNoticeBack &&
      props.initialUid !== undefined &&
      selectedUid === props.initialUid &&
      initialOpenedRef.current === props.initialUid
    ) {
      props.onNoticeBack();
      return;
    }
    setSelectedUid(null);
    setConfirm(null);
    setLocalError('');
  };

  const togglePermission = (permission: Permission, on: boolean) => {
    const next = on
      ? [...rights.permissions, permission]
      : rights.permissions.filter((value) => value !== permission);
    setRights({ role: rights.role, permissions: permisosElegidos117(next) });
  };

  const runAction = async (target: Persona117, action: AccionPersona117) => {
    if (busy) return;
    closeConfirmDialog();
    setWorking(true);
    setLocalError('');
    setNotice(null);
    setConfirm(null);
    try {
      const result = await props.changePerson(target.uid, action);
      if (!mountedRef.current) return;
      if (result === false) {
        void Promise.resolve(loadRef.current()).catch(() => undefined);
        return;
      }
      setNotice(avisoAccion117(action.action, nombrePersona117(target)));
      setSelectedUid(null);
    } catch (caught) {
      if (!mountedRef.current) return;
      if (esConflictoCuenta117(caught)) {
        // Otra sesión ya decidió: se cierra el detalle y se recarga; nunca se reenvían derechos viejos.
        setSelectedUid(null);
        setConfirm(null);
        setLocalError('');
        setNotice(AVISO_CUENTA_CAMBIO117);
        void Promise.resolve(loadRef.current()).catch(() => undefined);
        return;
      }
      setLocalError(
        caught instanceof Error && caught.message !== ''
          ? caught.message
          : 'No pude guardar ese cambio de la cuenta. Revisa tu internet y vuelve a intentar.',
      );
      void Promise.resolve(loadRef.current()).catch(() => undefined);
    } finally {
      if (mountedRef.current) setWorking(false);
    }
  };

  const renderRow = (entry: Persona117) => (
    <button
      key={entry.uid}
      type="button"
      className="rowButton k-peopleRow"
      data-testid={`people-row-${entry.uid}`}
      disabled={busy}
      onClick={() => openPerson(entry)}
    >
      <span className="k-peopleFace" aria-hidden="true">{personaIniciales117(entry)}</span>
      <span className="rowCopy">
        <strong>{tituloPersona117(entry, entry.uid === meUid)}</strong>
        <small>{lineaPersona117(entry)}</small>
      </span>
      <span className="next" aria-hidden="true">
        ›
      </span>
    </button>
  );

  const renderList = () => (
    <>
      <header className="head">
        <button type="button" className="back" onClick={props.back}>
          ← Volver
        </button>
        <h1>Personas del taller</h1>
        <p className="k-peopleSummary" data-testid="people-summary">
          {`${groups.porAprobar.length} por aprobar · ${groups.conAcceso.length} con acceso · ${groups.sinAcceso.length} sin acceso`}
        </p>
      </header>
      <div className="stack k-peopleBoard">
        {notice ? (
          <p className="notice" role="status" data-testid="people-notice">
            {notice}
          </p>
        ) : null}
        {error !== '' ? (
          <p className="warn" role="alert">
            {error}
          </p>
        ) : null}
        {props.people === null ? (
          <p className="muted" role="status">
            Cargando…
          </p>
        ) : (
          <>
            <div className="k-peopleGroups">
              {groups.porAprobar.length > 0 ? (
                <section className="stack k-peopleGroup">
                  <h2>Por aprobar <span className="k-peopleCount" aria-hidden="true">{groups.porAprobar.length}</span></h2>
                  {groups.porAprobar.map(renderRow)}
                </section>
              ) : null}
              {groups.conAcceso.length > 0 ? (
                <section className="stack k-peopleGroup">
                  <h2>Con acceso <span className="k-peopleCount" aria-hidden="true">{groups.conAcceso.length}</span></h2>
                  {groups.conAcceso.map(renderRow)}
                </section>
              ) : null}
              {groups.sinAcceso.length > 0 ? (
                <section className="stack k-peopleGroup">
                  <h2>Sin acceso <span className="k-peopleCount" aria-hidden="true">{groups.sinAcceso.length}</span></h2>
                  {groups.sinAcceso.map(renderRow)}
                </section>
              ) : null}
            </div>
            <details className="k-peopleHelp">
              <summary>Cómo sumar a alguien</summary>
              <p>{AYUDA_SUMAR_PERSONA117}</p>
            </details>
          </>
        )}
      </div>
    </>
  );

  const renderDetail = (entry: Persona117) => {
    const isSelf = entry.uid === meUid;
    const canManage = mostrarAcciones117(entry, meUid);
    const canEditPermissions = permisosEditables117(entry, meUid);
    const primaryLabel = etiquetaPrimaria117(entry.status);
    const secondaryAction = accionSecundaria117(entry.status);
    const permissionsCause = canEditPermissions ? null : causaPermisosApagados117(entry, meUid);

    return (
      <>
        <header className="head">
          <button type="button" className="back" disabled={busy} onClick={closeDetail}>
            ← Volver
          </button>
          <h1>{tituloDetalle117(entry)}</h1>
        </header>
        <div className="stack k-peopleDetail">
          {notice ? (
            <p className="notice" role="status" data-testid="people-detail-notice">
              {notice}
            </p>
          ) : null}
          {error !== '' ? (
            <p className="warn" role="alert">
              {error}
            </p>
          ) : null}
          <section className="stack k-peoplePerson">
            {entry.email && entry.email.trim() !== '' ? <p className="k-peoplePersonEmail">{entry.email}</p> : null}
            {entry.role === 'admin' ? (
              <>
                <h2>Administradora</h2>
                <p>{DESCRIPCION_ADMINISTRADORA117}</p>
              </>
            ) : (
              <>
                <p>{DESCRIPCION_COLABORADORA117}</p>
                {PERMISSIONS.map((permission) => {
                  const copy = ETIQUETAS_PERMISO117[permission];
                  return (
                    <label className="switchRow" key={permission}>
                      <span>
                        {copy.title}
                        <small>{copy.help}</small>
                      </span>
                      <input
                        type="checkbox"
                        role="switch"
                        data-testid={`people-grant-${permission}`}
                        checked={rights.permissions.includes(permission)}
                        disabled={busy || !canEditPermissions}
                        onChange={(event) => togglePermission(permission, event.currentTarget.checked)}
                      />
                    </label>
                  );
                })}
                {permissionsCause ? <small>{permissionsCause}</small> : null}
              </>
            )}
            {canManage ? (
              <div className="stack actionsStack">
                <button
                  type="button"
                  className="btn"
                  data-testid="people-save"
                  disabled={busy}
                  onClick={() => {
                    void runAction(entry, accionPrimaria117(entry, rights.permissions));
                  }}
                >
                  {primaryLabel}
                </button>
                {secondaryAction !== null ? (
                  <>
                    <button
                      type="button"
                      className="link red"
                      data-testid="people-remove"
                      disabled={busy || (secondaryAction === 'quitar' && props.holdRemoval === true)}
                      onClick={() => {
                        setLocalError('');
                        setNotice(null);
                        setConfirm(secondaryAction);
                      }}
                    >
                      {secondaryAction === 'rechazar' ? 'Rechazar solicitud' : 'Quitar acceso'}
                    </button>
                    {secondaryAction === 'quitar' && props.holdRemoval === true ? (
                      <p className="notice">La opción de quitar acceso estará disponible al terminar la actualización.</p>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : isSelf ? (
              <small>Esta es tu cuenta. Cámbiala desde «Mi cuenta».</small>
            ) : null}
          </section>
        </div>

        <dialog
          ref={confirmRef}
          className="confirmDialog"
          aria-labelledby="peopleConfirmTitle"
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) cancelConfirm();
          }}
        >
          {confirm !== null ? (
            <>
              <h2 id="peopleConfirmTitle">{preguntaConfirmacion117(confirm, entry)}</h2>
              <p>{consecuenciaConfirmacion117(confirm, entry)}</p>
              <div className="dialogActions">
                <button
                  type="button"
                  className="btn danger"
                  data-testid="people-confirm"
                  disabled={busy}
                  onClick={() => {
                    void runAction(entry, { action: confirm });
                  }}
                >
                  {confirm === 'rechazar' ? 'Rechazar' : 'Quitar acceso'}
                </button>
                <button
                  ref={cancelConfirmRef}
                  type="button"
                  className="btn light"
                  disabled={busy}
                  onClick={cancelConfirm}
                >
                  Cancelar
                </button>
              </div>
            </>
          ) : null}
        </dialog>
      </>
    );
  };

  return (
    <div className="buy117 people557 k118" data-testid="people-page" data-workshop-screen="People117">
      <style>{settingsStyle117 + peopleV118Style}</style>
      <div className="wrap">{selected !== null ? renderDetail(selected) : renderList()}</div>
    </div>
  );
}
