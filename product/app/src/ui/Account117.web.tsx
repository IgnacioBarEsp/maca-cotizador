// «Mi cuenta» (#562): interfaz pura. No guarda datos, fotos ni credenciales: todo sale y entra por props.
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ROLE_LABELS, type Role } from '../../../shared/src/domain/accounts';
import {
  AVATAR_ACCEPT, AVATAR_ERRORS, PROFILE_BIO_MAX, PROFILE_NAME_MAX, accountProfileStateCopy, accountViewState,
  actionOutcome, fileToAvatar, pendingDeleteLine, pendingLogoutLine, photoOf, profileFormErrors,
  profilePayload, type Account117Account, type AccountProfileInput, type ActionOutcome,
  type ProfileErrors,
} from '../order/accountProfile117';
import { limitsLine, rightsLine } from './accountCopy';
import { accountStyle117 } from './accountStyle117';
import { createSubmitGuard, passwordField, passwordFormErrors, privacyUrl, runOnce } from './passwordForm';
import { purchaseStyle117 } from './purchaseStyle117';

type SheetKind = 'edit' | 'password' | 'logout' | 'delete';
type PwdErrors = { current?: string | undefined; next?: string | undefined; repeat?: string | undefined };

export type Account117Props = {
  account: Account117Account | null;
  /**
   * La sesión tiene credencial de cuenta (`linkedCode`), aunque el perfil todavía no haya llegado.
   * Con `account` null, esto separa una cuenta vinculada de un teléfono realmente sin cuenta.
   */
  linked?: boolean;
  /** La lectura real del perfil está en curso: se muestra carga, nunca «Sin cuenta». */
  profileLoading?: boolean;
  /** La lectura del perfil no tuvo conexión: se explica y se puede reintentar. */
  profileOffline?: boolean;
  /** Vuelve a pedir el perfil al servicio; no inicia sesión ni crea una cuenta. */
  onRetryProfile?: () => unknown;
  /** Cambios sin enviar de la sesión: se explican al cerrar sesión o borrar la cuenta. */
  pending?: number;
  busy?: boolean;
  /** Aviso del servicio (se muestra como alerta); `notice` es una confirmación. */
  message?: string;
  error?: string;
  notice?: string;
  onSignIn?: () => unknown;
  onCreateAccount?: () => unknown;
  onSaveProfile?: (profile: AccountProfileInput) => unknown;
  onChangePassword?: (current: string, next: string) => unknown;
  onSwitchAccount?: () => unknown;
  onSignOut?: () => unknown;
  onDeleteAccount?: (password: string) => unknown;
  onBack?: () => void;
  onHelp?: () => void;
};

function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '·';
  return words.slice(0, 2).map((word) => Array.from(word)[0]?.toUpperCase() ?? '').join('');
}

function focusById(id: string) {
  const node = document.getElementById(id);
  if (node && 'focus' in node) (node as HTMLElement).focus();
}

export function Account117(props: Account117Props) {
  const {
    account, linked = false, profileLoading = false, profileOffline = false, onRetryProfile,
    busy: externalBusy = false, message = '', error = '', notice = '', pending = 0,
    onSignIn, onCreateAccount, onSaveProfile, onChangePassword, onSwitchAccount, onSignOut, onDeleteAccount, onBack, onHelp,
  } = props;
  const current = account;
  const role: Role = current?.role === 'admin' ? 'admin' : 'colaboradora';
  const rights = { role, permissions: [...(current?.permissions ?? [])] };
  const privacy = privacyUrl();
  const baseId = useId().replace(/:/g, '');
  const dialogId = `${baseId}-sheet`;
  const titleId = `${baseId}-sheet-title`;

  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const actionRef = useRef(false);
  const scopeEpoch = useRef(0);
  const pwdGuard = useRef(createSubmitGuard());
  const deleteGuard = useRef(createSubmitGuard());
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const photoJob = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const [topError, setTopError] = useState('');
  const [topNotice, setTopNotice] = useState('');
  const [sheetError, setSheetError] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [photoDraft, setPhotoDraft] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [currentPwd, setCurrentPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [repeatPwd, setRepeatPwd] = useState('');
  const [pwdErrors, setPwdErrors] = useState<PwdErrors>({});
  const [deletePwd, setDeletePwd] = useState('');

  const working = action !== null;
  const locked = externalBusy || working;
  const viewState = accountViewState(current, linked, profileLoading, profileOffline);
  const pendingProfile = viewState === 'loading' || viewState === 'offline' || viewState === 'unavailable' ? viewState : null;
  const pendingCopy = pendingProfile ? accountProfileStateCopy(pendingProfile) : null;
  const identity = current
    ? `${current.uid ?? ''}|${current.email ?? ''}`
    : viewState === 'guest' ? 'guest' : 'linked|pending-profile';

  function clearTransient() {
    photoJob.current += 1;
    setSheetError('');
    setProfileErrors({});
    setPhotoError('');
    setPhotoBusy(false);
    setPhotoDraft(null);
    setProfileName('');
    setProfileBio('');
    setCurrentPwd('');
    setNextPwd('');
    setRepeatPwd('');
    setPwdErrors({});
    setDeletePwd('');
  }

  function dismissSheet() {
    photoJob.current += 1;
    setSheet(null);
    setSheetError('');
    setProfileErrors({});
    setPhotoError('');
    setPhotoBusy(false);
    setPhotoDraft(null);
    setProfileName('');
    setProfileBio('');
    setCurrentPwd('');
    setNextPwd('');
    setRepeatPwd('');
    setPwdErrors({});
    setDeletePwd('');
  }

  function closeSheet() {
    if (externalBusy || actionRef.current) return;
    scopeEpoch.current += 1;
    actionRef.current = false;
    setAction(null);
    dismissSheet();
  }

  useEffect(() => {
    // Al salir de la cuenta (o cambiar de cuenta) no queda nada de la anterior, tampoco una foto en borrador.
    scopeEpoch.current += 1;
    actionRef.current = false;
    setAction(null);
    pwdGuard.current = createSubmitGuard();
    deleteGuard.current = createSubmitGuard();
    clearTransient();
    setSheet(null);
    setTopError('');
    setTopNotice('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity]);

  useEffect(() => () => {
    scopeEpoch.current += 1;
  }, []);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  async function perform(key: string, task: () => unknown, fallback: string): Promise<ActionOutcome | null> {
    if (externalBusy || actionRef.current) return null;
    const epoch = scopeEpoch.current;
    actionRef.current = true;
    setAction(key);
    try {
      const result = await task();
      if (epoch !== scopeEpoch.current) return null;
      return actionOutcome(result, fallback);
    } catch (failure) {
      if (epoch !== scopeEpoch.current) return null;
      const outcome = actionOutcome(failure, fallback);
      return outcome.ok ? { ok: false, message: fallback } : outcome;
    } finally {
      if (epoch === scopeEpoch.current) {
        actionRef.current = false;
        setAction(null);
      }
    }
  }

  useEffect(() => {
    if (!sheet) return;
    const opener = openerRef.current;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    const target = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog;
    target?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      if (opener && opener.isConnected) opener.focus();
    };
  }, [sheet]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (externalBusy || actionRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        closeSheet();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
      )).filter((node) => node.tabIndex !== -1 && !node.hasAttribute('hidden'));
      if (nodes.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, externalBusy]);

  function openEdit(opener: HTMLElement) {
    if (locked) return;
    clearTransient();
    setTopError('');
    setTopNotice('');
    setProfileName(current?.name ?? '');
    setProfileBio(current?.bio ?? '');
    setPhotoDraft(photoOf(current));
    openerRef.current = opener;
    setSheet('edit');
  }

  function openPassword(opener: HTMLElement) {
    if (locked) return;
    clearTransient();
    setTopError('');
    setTopNotice('');
    openerRef.current = opener;
    setSheet('password');
  }

  function openWithConfirm(kind: 'logout' | 'delete', opener: HTMLElement) {
    if (locked) return;
    clearTransient();
    setTopError('');
    setTopNotice('');
    openerRef.current = opener;
    setSheet(kind);
  }

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file || photoBusy) return;
    setPhotoError('');
    setSheetError('');
    const job = photoJob.current + 1;
    photoJob.current = job;
    setPhotoBusy(true);
    try {
      const avatar = await fileToAvatar(file);
      if (job === photoJob.current) setPhotoDraft(avatar);
    } catch (failure) {
      if (job === photoJob.current) {
        const shown = failure instanceof Error ? failure.message : '';
        const known = Object.values(AVATAR_ERRORS).some((text) => text === shown);
        setPhotoError(known ? shown : AVATAR_ERRORS.canvas);
      }
    } finally {
      if (job === photoJob.current) setPhotoBusy(false);
    }
  }

  function removePhoto() {
    photoJob.current += 1;
    setPhotoDraft(null);
    setPhotoError('');
    setSheetError('');
    setPhotoBusy(false);
  }

  async function runTop(key: string, task: (() => unknown) | undefined, fallback: string) {
    if (!task) {
      setTopError(fallback);
      setTopNotice('');
      return;
    }
    setTopError('');
    setTopNotice('');
    const outcome = await perform(key, task, fallback);
    if (!outcome) return;
    if (!outcome.ok) {
      setTopError(outcome.message);
      return;
    }
    if (outcome.message) setTopNotice(outcome.message);
  }

  async function retryProfile() {
    if (externalBusy || actionRef.current || !onRetryProfile) return;
    setTopError('');
    setTopNotice('');
    const outcome = await perform(
      'retry',
      onRetryProfile,
      'No pude cargar tu cuenta. Revisa tu internet e inténtalo de nuevo.',
    );
    if (!outcome) return;
    if (!outcome.ok) {
      setTopError(outcome.message);
      return;
    }
    if (outcome.message) setTopNotice(outcome.message);
  }

  async function saveProfile(event?: FormEvent) {
    event?.preventDefault();
    if (externalBusy || actionRef.current || photoBusy) return;
    setSheetError('');
    setPhotoError('');
    const errors = profileFormErrors(profileName, profileBio);
    setProfileErrors(errors);
    if (errors.name) {
      focusById(`${baseId}-profile-name`);
      return;
    }
    if (errors.bio) {
      focusById(`${baseId}-profile-bio`);
      return;
    }
    if (!onSaveProfile) {
      setSheetError('No pude guardar el perfil. Inténtalo de nuevo.');
      return;
    }
    const payload = profilePayload(profileName, profileBio, photoDraft);
    const outcome = await perform('profile', () => onSaveProfile(payload), 'No pude guardar el perfil. Inténtalo de nuevo.');
    if (!outcome) return;
    if (!outcome.ok) {
      setSheetError(outcome.message);
      return;
    }
    dismissSheet();
    setTopError('');
    setTopNotice(outcome.message || 'Perfil guardado.');
  }

  async function savePassword(event?: FormEvent) {
    event?.preventDefault();
    if (externalBusy || actionRef.current) return;
    setSheetError('');
    const errors = passwordFormErrors(currentPwd, nextPwd, repeatPwd);
    setPwdErrors(errors);
    if (errors.current) {
      focusById(`${baseId}-current-password`);
      return;
    }
    if (errors.next) {
      focusById(`${baseId}-next-password`);
      return;
    }
    if (errors.repeat) {
      focusById(`${baseId}-repeat-password`);
      return;
    }
    if (!onChangePassword) {
      setSheetError('No pude cambiar la contraseña. Inténtalo de nuevo.');
      return;
    }
    const outcome = await runOnce(pwdGuard.current, () => perform(
      'password', () => onChangePassword(currentPwd, nextPwd),
      'No pude cambiar la contraseña. Revisa tu contraseña actual e inténtalo de nuevo.',
    ));
    if (!outcome) return;
    if (!outcome.ok) {
      const field = passwordField(outcome.message);
      if (field === 'current') setPwdErrors({ current: outcome.message });
      else if (field === 'next') setPwdErrors({ next: outcome.message });
      else setSheetError(outcome.message);
      return;
    }
    dismissSheet();
    setTopError('');
    setTopNotice(outcome.message || 'Contraseña cambiada.');
  }

  async function confirmLogout() {
    if (externalBusy || actionRef.current) return;
    setSheetError('');
    if (!onSignOut) {
      setSheetError('No pude cerrar la sesión. Inténtalo de nuevo.');
      return;
    }
    const outcome = await perform('logout', () => onSignOut(), 'No pude cerrar la sesión. Inténtalo de nuevo.');
    if (!outcome) return;
    if (!outcome.ok) {
      setSheetError(outcome.message);
      return;
    }
    dismissSheet();
    setTopError('');
    setTopNotice(outcome.message || 'Sesión cerrada.');
  }

  async function confirmDelete(event?: FormEvent) {
    event?.preventDefault();
    if (deletePwd === '' || externalBusy || actionRef.current) return;
    setSheetError('');
    if (!onDeleteAccount) {
      setSheetError('No pude borrar tu cuenta. Inténtalo de nuevo.');
      return;
    }
    const exactPassword = deletePwd;
    const outcome = await runOnce(deleteGuard.current, () => perform(
      'delete', () => onDeleteAccount(exactPassword),
      'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.',
    ));
    if (!outcome) return;
    setDeletePwd('');
    if (!outcome.ok) {
      setSheetError(outcome.message);
      return;
    }
    dismissSheet();
    setTopError('');
    setTopNotice(outcome.message || 'Tu cuenta se borró.');
  }

  const avatar = photoOf(current);
  const displayName = current?.name?.trim() || 'Tu cuenta';
  const email = current?.email?.trim() ?? '';
  const bio = current?.bio?.trim() ?? '';
  const rightsText = rightsLine(rights);
  const limitsText = limitsLine(rights);
  const topAlert = error || message || topError;
  const shownNotice = notice || topNotice;

  return (
    <main className="buy117 account117" data-testid="account-page" data-workshop-screen="Account117" aria-busy={locked}>
      <style>{`${purchaseStyle117}\n${accountStyle117}`}</style>
      <div className="wrap" aria-hidden={sheet ? true : undefined}>
        <header className="head">
          {onBack ? (
            <button
              type="button"
              className="link back"
              data-testid="account-back"
              disabled={locked}
              onClick={() => { if (!locked && sheet === null) onBack?.(); }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 12H4m7-7-7 7 7 7" />
              </svg>
              Volver
            </button>
          ) : null}
          <h1 ref={titleRef} tabIndex={-1} data-testid="account-title">Mi cuenta</h1>
        </header>

        {topAlert ? <p className="warn" role="alert" data-testid="account-alert">{topAlert}</p> : null}
        {shownNotice ? <p className="notice117 good" role="status">{shownNotice}</p> : null}

        {viewState === 'guest' ? (
          <section className="stack accountPanel" data-testid="account-empty" aria-labelledby={`${baseId}-empty`}>
            <h2 id={`${baseId}-empty`}>Sin cuenta</h2>
            <p>Lo que hagas aquí se queda en este teléfono. Al iniciar sesión verás el taller compartido. Vuelve a entrar sin cuenta para recuperar lo tuyo.</p>
            <div className="photoButtons">
              <button type="button" className="btn" data-testid="account-signin" disabled={locked}
                onClick={() => void runTop('signin', onSignIn, 'No pude abrir el inicio de sesión. Inténtalo de nuevo.')}>
                Iniciar sesión
              </button>
              <button type="button" className="btn light" data-testid="account-create" disabled={locked}
                onClick={() => void runTop('create', onCreateAccount, 'No pude abrir la creación de cuenta. Inténtalo de nuevo.')}>
                Crear cuenta
              </button>
            </div>
            {working ? <p className="sheetBusy" role="status">Procesando…</p> : null}
          </section>
        ) : current ? (
          <section className="stack accountPanel" data-testid="account-profile" aria-labelledby={`${baseId}-name`}>
            <div className="profileIntro">
              <div className="portrait117" data-testid="account-avatar">
                {avatar
                  ? <img src={avatar} alt={`Foto de ${displayName}`} />
                  : <span aria-hidden="true">{initials(current.name)}</span>}
              </div>
              <div className="profileText">
                <h2 id={`${baseId}-name`} data-testid="account-name">{displayName}</h2>
                <small className="role" data-testid="account-role">{ROLE_LABELS[role]}</small>
                {current.preview
                  ? <p className="accountEmail">Vista local</p>
                  : email ? <p className="accountEmail" data-testid="account-email">{email}</p> : null}
                {bio ? <p className="accountBio" data-testid="account-bio">{bio}</p> : null}
              </div>
            </div>

            <button type="button" className="link" data-testid="account-edit" disabled={locked}
              onClick={(event) => openEdit(event.currentTarget)}>
              Editar perfil
            </button>

            {role === 'admin' ? (
              <p className="accountRights">{rightsText}</p>
            ) : (
              <details className="permissions" data-testid="account-permissions">
                <summary>Mis permisos</summary>
                <p>Puedes cotizar, registrar clientes y consultar el taller.</p>
                <p>{rightsText}</p>
                {limitsText ? <p>{limitsText}</p> : null}
              </details>
            )}

            <div className="accountActions">
              <button type="button" className="accountRow" data-testid="account-password" disabled={locked}
                onClick={(event) => openPassword(event.currentTarget)}>
                Cambiar contraseña
              </button>
              <button type="button" className="accountRow" data-testid="account-switch" disabled={locked}
                onClick={() => void runTop('switch', onSwitchAccount, 'No pude cambiar de cuenta. Inténtalo de nuevo.')}>
                Cambiar de cuenta
              </button>
              <button type="button" className="accountRow" data-testid="account-signout" disabled={locked}
                onClick={(event) => openWithConfirm('logout', event.currentTarget)}>
                Cerrar sesión
              </button>
            </div>

            <div className="accountDanger">
              <button type="button" className="accountRow danger" data-testid="account-delete" disabled={locked}
                onClick={(event) => openWithConfirm('delete', event.currentTarget)}>
                Borrar mi cuenta
              </button>
            </div>
          </section>
        ) : pendingProfile && pendingCopy ? (
          <section
            className="stack accountPanel accountProfileState"
            data-testid={pendingProfile === 'loading' ? 'account-loading' : pendingProfile === 'offline' ? 'account-offline' : 'account-unavailable'}
            data-account-state={pendingProfile}
            aria-labelledby={`${baseId}-profile-state`}
            aria-busy={pendingProfile === 'loading' ? true : undefined}
          >
            <h2 id={`${baseId}-profile-state`}>{pendingCopy.title}</h2>
            <p>{pendingCopy.body}</p>
            {pendingProfile === 'loading' ? (
              <p className="sheetBusy" role="status" aria-live="polite">Cargando tu cuenta…</p>
            ) : (
              <>
                <div className="photoButtons">
                  <button type="button" className="btn" data-testid="account-retry"
                    disabled={locked || !onRetryProfile} onClick={() => void retryProfile()}>
                    {action === 'retry' ? 'Reintentando…' : 'Reintentar'}
                  </button>
                </div>
                {!onRetryProfile ? (
                  <small className="accountHint">El reintento no está disponible desde esta pantalla.</small>
                ) : null}
              </>
            )}

            <div className="accountActions">
              <button type="button" className="accountRow" data-testid="account-switch" disabled={locked}
                onClick={() => void runTop('switch', onSwitchAccount, 'No pude cambiar de cuenta. Inténtalo de nuevo.')}>
                Cambiar de cuenta
              </button>
              <button type="button" className="accountRow" data-testid="account-signout" disabled={locked}
                onClick={(event) => openWithConfirm('logout', event.currentTarget)}>
                Cerrar sesión
              </button>
            </div>

            <div className="accountDanger">
              <button type="button" className="accountRow danger" data-testid="account-delete" disabled={locked}
                onClick={(event) => openWithConfirm('delete', event.currentTarget)}>
                Borrar mi cuenta
              </button>
            </div>
            {working && action !== 'retry' ? <p className="sheetBusy" role="status">Procesando…</p> : null}
          </section>
        ) : null}

        {onHelp ? (
          <button type="button" className="link" data-testid="account-help" disabled={locked}
            onClick={(event) => { event.currentTarget.focus(); onHelp(); }}>
            Ayuda y recorrido
          </button>
        ) : null}

        {privacy ? (
          <a className="link" href={privacy} target="_blank" rel="noopener noreferrer"
            aria-label="Aviso de privacidad (se abre en el navegador)">
            Aviso de privacidad ↗
          </a>
        ) : null}
      </div>

      {sheet === 'edit' ? (
        <dialog ref={dialogRef} id={dialogId} className="sheetBackdrop117" role="dialog" aria-modal="true"
          aria-labelledby={titleId} tabIndex={-1} data-testid="account-edit-backdrop"
          onCancel={(event) => { event.preventDefault(); closeSheet(); }}>
          <div className="sheet117" data-testid="account-edit-sheet">
            <div className="sheetHead117">
              <h2 id={titleId}>Editar perfil</h2>
              <button type="button" className="close117" aria-label="Cerrar" disabled={externalBusy || working} onClick={closeSheet}>×</button>
            </div>
            <form className="stack117" noValidate onSubmit={(event) => void saveProfile(event)}>
              <div className="photoRow117">
                <div className="photoPreview117" data-testid="account-photo-preview">
                  {photoDraft
                    ? <img src={photoDraft} alt="Vista previa de tu foto" />
                    : <span aria-hidden="true">{initials(profileName || current?.name)}</span>}
                </div>
                <div className="photoMeta">
                  <div className="photoButtons">
                    <button type="button" className="btn light" disabled={externalBusy || working || photoBusy}
                      onClick={() => fileRef.current?.click()}>
                      {photoBusy ? 'Preparando foto…' : 'Elegir foto'}
                    </button>
                    {photoDraft ? (
                      <button type="button" className="btn light" disabled={externalBusy || working || photoBusy} onClick={removePhoto}>
                        Quitar foto
                      </button>
                    ) : null}
                  </div>
                  <small>Se recorta en cuadrado de 240 × 240 y se guarda en JPG de 30 KB como máximo.</small>
                  <input ref={fileRef} type="file" className="srOnly117" accept={AVATAR_ACCEPT} aria-label="Elegir foto"
                    tabIndex={-1} disabled={externalBusy || working || photoBusy} onChange={(event) => void pickPhoto(event)} />
                </div>
              </div>
              {photoError ? <p className="fieldError" role="alert" data-testid="account-photo-error">{photoError}</p> : null}

              <label className="field117">
                <span>Nombre</span>
                <input id={`${baseId}-profile-name`} data-autofocus name="name" type="text" autoComplete="name"
                  maxLength={PROFILE_NAME_MAX} value={profileName}
                  aria-invalid={profileErrors.name ? true : undefined}
                  aria-describedby={profileErrors.name ? `${baseId}-profile-name-error` : undefined}
                  disabled={externalBusy || working || photoBusy}
                  onChange={(event) => {
                    setProfileName(event.target.value);
                    if (profileErrors.name) setProfileErrors((previous) => ({ ...previous, name: undefined }));
                    setSheetError('');
                  }} />
              </label>
              {profileErrors.name ? (
                <p id={`${baseId}-profile-name-error`} className="fieldError" role="alert">{profileErrors.name}</p>
              ) : null}

              <label className="field117">
                <span>Sobre mí (opcional)</span>
                <textarea id={`${baseId}-profile-bio`} data-testid="account-profile-bio" name="bio"
                  maxLength={PROFILE_BIO_MAX} value={profileBio}
                  aria-invalid={profileErrors.bio ? true : undefined}
                  aria-describedby={profileErrors.bio ? `${baseId}-profile-bio-error` : undefined}
                  disabled={externalBusy || working || photoBusy}
                  onChange={(event) => {
                    setProfileBio(event.target.value);
                    if (profileErrors.bio) setProfileErrors((previous) => ({ ...previous, bio: undefined }));
                    setSheetError('');
                  }} />
              </label>
              {profileErrors.bio ? (
                <p id={`${baseId}-profile-bio-error`} className="fieldError" role="alert">{profileErrors.bio}</p>
              ) : null}

              {sheetError ? <p className="warn" role="alert" data-testid="account-sheet-error">{sheetError}</p> : null}
              <div className="sheetFoot117">
                <button type="submit" className="btn" disabled={locked || photoBusy}>
                  {action === 'profile' ? 'Guardando…' : 'Guardar perfil'}
                </button>
                <button type="button" className="btn light" disabled={externalBusy || working} onClick={closeSheet}>Cancelar</button>
              </div>
            </form>
          </div>
        </dialog>
      ) : null}

      {sheet === 'password' ? (
        <dialog ref={dialogRef} id={dialogId} className="sheetBackdrop117" role="dialog" aria-modal="true"
          aria-labelledby={titleId} tabIndex={-1} data-testid="account-password-backdrop"
          onCancel={(event) => { event.preventDefault(); closeSheet(); }}>
          <div className="sheet117" data-testid="account-password-sheet">
            <div className="sheetHead117">
              <h2 id={titleId}>Cambiar contraseña</h2>
              <button type="button" className="close117" aria-label="Cerrar" disabled={externalBusy || working} onClick={closeSheet}>×</button>
            </div>
            <form className="stack117" noValidate onSubmit={(event) => void savePassword(event)}>
              <label className="field117">
                <span>Contraseña actual</span>
                <input id={`${baseId}-current-password`} data-autofocus name="current-password" type="password"
                  autoComplete="current-password" value={currentPwd}
                  aria-invalid={pwdErrors.current ? true : undefined}
                  aria-describedby={pwdErrors.current ? `${baseId}-current-password-error` : undefined}
                  disabled={externalBusy || working}
                  onChange={(event) => {
                    setCurrentPwd(event.target.value);
                    if (pwdErrors.current) setPwdErrors((previous) => ({ ...previous, current: undefined }));
                    setSheetError('');
                  }} />
              </label>
              {pwdErrors.current ? (
                <p id={`${baseId}-current-password-error`} className="fieldError" role="alert">{pwdErrors.current}</p>
              ) : null}

              <label className="field117">
                <span>Contraseña nueva</span>
                <input id={`${baseId}-next-password`} name="new-password" type="password" autoComplete="new-password"
                  value={nextPwd} aria-invalid={pwdErrors.next ? true : undefined}
                  aria-describedby={pwdErrors.next ? `${baseId}-next-password-error` : undefined}
                  disabled={externalBusy || working}
                  onChange={(event) => {
                    setNextPwd(event.target.value);
                    if (pwdErrors.next) setPwdErrors((previous) => ({ ...previous, next: undefined }));
                    setSheetError('');
                  }} />
              </label>
              {pwdErrors.next ? (
                <p id={`${baseId}-next-password-error`} className="fieldError" role="alert">{pwdErrors.next}</p>
              ) : null}

              <label className="field117">
                <span>Repite la contraseña nueva</span>
                <input id={`${baseId}-repeat-password`} name="repeat-password" type="password" autoComplete="new-password"
                  value={repeatPwd} aria-invalid={pwdErrors.repeat ? true : undefined}
                  aria-describedby={pwdErrors.repeat ? `${baseId}-repeat-password-error` : undefined}
                  disabled={externalBusy || working}
                  onChange={(event) => {
                    setRepeatPwd(event.target.value);
                    if (pwdErrors.repeat) setPwdErrors((previous) => ({ ...previous, repeat: undefined }));
                    setSheetError('');
                  }} />
              </label>
              {pwdErrors.repeat ? (
                <p id={`${baseId}-repeat-password-error`} className="fieldError" role="alert">{pwdErrors.repeat}</p>
              ) : null}

              {sheetError ? <p className="warn" role="alert" data-testid="account-sheet-error">{sheetError}</p> : null}
              <div className="sheetFoot117">
                <button type="submit" className="btn" disabled={locked}>
                  {action === 'password' ? 'Cambiando…' : 'Cambiar contraseña'}
                </button>
                <button type="button" className="btn light" disabled={externalBusy || working} onClick={closeSheet}>Cancelar</button>
              </div>
            </form>
          </div>
        </dialog>
      ) : null}

      {sheet === 'logout' ? (
        <dialog ref={dialogRef} id={dialogId} className="sheetBackdrop117" role="dialog" aria-modal="true"
          aria-labelledby={titleId} tabIndex={-1} data-testid="account-logout-backdrop"
          onCancel={(event) => { event.preventDefault(); closeSheet(); }}>
          <div className="sheet117" data-testid="account-logout-sheet">
            <div className="sheetHead117">
              <h2 id={titleId}>¿Cerrar sesión?</h2>
              <button type="button" className="close117" aria-label="Cerrar" disabled={externalBusy || working} onClick={closeSheet}>×</button>
            </div>
            <div className="stack117">
              <p>{pendingLogoutLine(pending)}</p>
              {sheetError ? <p className="warn" role="alert" data-testid="account-sheet-error">{sheetError}</p> : null}
            </div>
            <div className="sheetFoot117">
              <button type="button" className="btn" data-autofocus disabled={locked} onClick={() => void confirmLogout()}>
                {action === 'logout' ? 'Cerrando sesión…' : 'Cerrar sesión'}
              </button>
              <button type="button" className="btn light" disabled={externalBusy || working} onClick={closeSheet}>Cancelar</button>
            </div>
          </div>
        </dialog>
      ) : null}

      {sheet === 'delete' ? (
        <dialog ref={dialogRef} id={dialogId} className="sheetBackdrop117" role="dialog" aria-modal="true"
          aria-labelledby={titleId} tabIndex={-1} data-testid="account-delete-backdrop"
          onCancel={(event) => { event.preventDefault(); closeSheet(); }}>
          <div className="sheet117" data-testid="account-delete-sheet">
            <div className="sheetHead117">
              <h2 id={titleId}>¿Borrar tu cuenta?</h2>
              <button type="button" className="close117" aria-label="Cerrar" disabled={externalBusy || working} onClick={closeSheet}>×</button>
            </div>
            <form className="stack117" noValidate onSubmit={(event) => void confirmDelete(event)}>
              <p>Tu correo y contraseña dejan de servir en MACA y este teléfono borra lo tuyo. Lo que guardaste en la cuenta del taller se queda.</p>
              <p>{pendingDeleteLine(pending)}</p>
              <label className="field117">
                <span>Tu contraseña</span>
                <input id={`${baseId}-delete-password`} data-autofocus name="delete-password" type="password"
                  autoComplete="current-password" value={deletePwd}
                  aria-invalid={sheetError ? true : undefined}
                  aria-describedby={sheetError ? `${baseId}-delete-error` : undefined}
                  disabled={externalBusy || working}
                  onChange={(event) => { setDeletePwd(event.target.value); setSheetError(''); }} />
              </label>
              {sheetError ? <p id={`${baseId}-delete-error`} className="warn" role="alert" data-testid="account-sheet-error">{sheetError}</p> : null}
              <div className="sheetFoot117">
                <button type="submit" className="btn danger" disabled={locked || deletePwd === ''}>
                  {action === 'delete' ? 'Borrando…' : 'Borrar mi cuenta'}
                </button>
                <button type="button" className="btn light" disabled={externalBusy || working} onClick={closeSheet}>Conservar mi cuenta</button>
              </div>
            </form>
          </div>
        </dialog>
      ) : null}
    </main>
  );
}

export default Account117;
