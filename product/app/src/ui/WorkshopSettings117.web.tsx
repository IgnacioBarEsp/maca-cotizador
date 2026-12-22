import { useEffect, useRef, useState } from 'react';
import type { Mode541 } from '../../../shared/src/domain/shelf117';
import { formatShopDate } from '../catalog/format';
import {
  APARIENCIAS117,
  AVISO_MODO_GUARDADO117,
  CONSERVA_LISTAS117,
  LISTAS_TALLER117,
  MODOS_DESCUENTO117,
  NOMBRES_LISTA117,
  NOTA_MODO_BLOQUEADO117,
  PALABRA_LISTA117,
  aclaracionConfirmacionLista117,
  avisoLote117,
  ayudaModoDescuentoCompleta117,
  confirmacionListaValida117,
  conteoActualLista117,
  despuesLista117,
  efectoLista117,
  esApariencia117,
  esModoDescuento117,
  esTelefono117,
  estadoInvitado117,
  etiquetaApariencia117,
  subtituloLista117,
  textoAntesDespues117,
  textoCopiaLista117,
  type Apariencia117,
  type ListaTaller117,
  type ModoLista117,
} from '../order/settings117';
import { settingsStyle117 } from './settingsStyle117';
import { TrackSettings117, type TrackSettingsSection117Props } from './TrackSettings117.web';
import { Settings118 } from './Settings118.web';
import type { Prefs117 } from './prefs117';
import type { WorkshopStylePrefs118 } from './workshopStyle118';

/** La sección de borrado en lote de «Datos del taller» espera a la Papelera de #555: se enciende en #555. */
export const BATCH_BIN_ENABLED117 = false; // se enciende en #555

export type CopiaLista117 = { rows: number; at: string };

export type ResultadoLote117 =
  | { ok?: boolean; failed?: number; remaining?: number; recovered?: number; message?: string }
  | void;

export type WorkshopSettings117Props = {
  admin: boolean;
  canCatalog: boolean;
  back: () => void;
  appearance: Apariencia117;
  onAppearance: (value: Apariencia117) => void;
  allowGuest: boolean;
  guestAccess: boolean;
  onGuestAccess: (on: boolean) => void;
  lists: Readonly<Record<ListaTaller117, number>>;
  lastLists?: Readonly<Partial<Record<ListaTaller117, CopiaLista117 | null>>> | null;
  onBatch: (list: ListaTaller117) => Promise<ResultadoLote117> | ResultadoLote117;
  onRecoverBatch: (list: ListaTaller117) => Promise<ResultadoLote117> | ResultadoLote117;
  shelfMode: Mode541;
  onShelfMode: (
    mode: Mode541,
  ) => Promise<{ ok?: boolean; message?: string } | void> | { ok?: boolean; message?: string } | void;
  onStock: () => void;
  /** Señal de un solo uso: al cambiar, devuelve el foco al botón que abre Compras. */
  focusStockSignal?: number;
  /** Sección «Seguimiento de pedidos» con las funciones, scope y permisos reales del taller. */
  track?: TrackSettingsSection117Props;
  onRules: () => void;
  onPreferences: () => void;
  onAccount?: () => void;
  onHelp?: () => void;
  /** Ajustes único v1.18 (#651): misma API y props, presentación nueva en Web. */
  variant118?: boolean;
  onLockNow?: () => void;
  prefs118?: Prefs117;
  onPrefs118?: (patch: Partial<Prefs117>) => void;
  stylePrefs118?: WorkshopStylePrefs118;
  onStylePrefs118?: (patch: Partial<WorkshopStylePrefs118>) => void;
  retention?: import('./retentionUi118').RetentionUiPort118 | null;
};

type Sheet117 = { list: ListaTaller117; mode: ModoLista117 | null };

function fechaCopia117(at: string): string {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return at;
  return formatShopDate(at, new Date());
}

function useDialog117(open: boolean) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const close = () => {
    const dialog = ref.current;
    if (!dialog?.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    return () => {
      if (!dialog.open) return;
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, [open]);
  return { ref, close };
}

export function WorkshopSettings117(props: WorkshopSettings117Props) {
  if (props.variant118) return <Settings118 {...props} />;
  return <WorkshopSettingsLegacy117 {...props} />;
}

function WorkshopSettingsLegacy117(props: WorkshopSettings117Props) {
  const hold555 = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  const [telefono, setTelefono] = useState<boolean>(
    () => typeof window !== 'undefined' && esTelefono117(window.innerWidth),
  );
  const [counts, setCounts] = useState<Record<ListaTaller117, number>>(() => ({
    models: props.lists.models,
    stock: props.lists.stock,
    clients: props.lists.clients,
  }));
  const [mode, setMode] = useState<Mode541>(props.shelfMode);
  const [savingMode, setSavingMode] = useState(false);
  const [modeError, setModeError] = useState('');
  const [sheet, setSheet] = useState<Sheet117 | null>(null);
  const [word, setWord] = useState('');
  const [batchBusy, setBatchBusy] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const stockButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setCounts({ models: props.lists.models, stock: props.lists.stock, clients: props.lists.clients });
  }, [props.lists.models, props.lists.stock, props.lists.clients]);

  useEffect(() => {
    if (!props.focusStockSignal) return;
    stockButtonRef.current?.focus();
  }, [props.focusStockSignal]);

  useEffect(() => {
    setMode(props.shelfMode);
  }, [props.shelfMode]);

  useEffect(() => {
    const update = () => setTelefono(typeof window !== 'undefined' && esTelefono117(window.innerWidth));
    update();
    if (typeof window === 'undefined') return;
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const dialogOpen = sheet !== null;
  const { ref: dialogRef, close: closeDialog } = useDialog117(dialogOpen);

  const canShelf = props.admin || props.canCatalog;
  const guest = estadoInvitado117(props.allowGuest, props.guestAccess);

  const changeAppearance = (next: string) => {
    if (esApariencia117(next)) props.onAppearance(next);
  };

  const changeMode = async (next: string) => {
    if (!canShelf || savingMode || !esModoDescuento117(next)) return;
    const previous = mode;
    setMode(next);
    setSavingMode(true);
    setModeError('');
    setNotice(null);
    try {
      const result = await props.onShelfMode(next);
      if (result && result.ok === false) {
        setMode(previous);
        setModeError(result.message ?? 'No se pudo guardar el cambio. Inténtalo de nuevo.');
        return;
      }
      setMode(next);
      setNotice(AVISO_MODO_GUARDADO117);
    } catch (error) {
      setMode(previous);
      setModeError(
        error instanceof Error && error.message !== ''
          ? error.message
          : 'No se pudo guardar el cambio. Inténtalo de nuevo.',
      );
    } finally {
      setSavingMode(false);
    }
  };

  const openList = (list: ListaTaller117) => {
    if (batchBusy || hold555) return;
    setSheet({ list, mode: null });
    setWord('');
    setSheetError('');
  };

  const openConfirm = (list: ListaTaller117, targetMode: ModoLista117) => {
    if (batchBusy || hold555) return;
    setSheet({ list, mode: targetMode });
    setWord('');
    setSheetError('');
  };

  const closeSheet = () => {
    if (batchBusy) return;
    closeDialog();
    setSheet(null);
    setWord('');
    setSheetError('');
  };

  const runBatch = async () => {
    if (!sheet || sheet.mode === null || batchBusy) return;
    if (hold555 || process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true') {
      setSheetError('Pausa');
      return;
    }
    if (!confirmacionListaValida117(sheet.mode, word)) return;
    const { list, mode: targetMode } = sheet;
    const copy = props.lastLists?.[list] ?? null;
    if (targetMode === 'recover' && !copy) return;
    setBatchBusy(true);
    setSheetError('');
    setNotice(null);
    try {
      const result =
        targetMode === 'clear' ? await props.onBatch(list) : await props.onRecoverBatch(list);
      const info = result && typeof result === 'object' ? result : null;
      // Offline-first: el host cuenta en el almacén local tras encolar; `remaining` ya es ese conteo.
      const left = info?.remaining ?? info?.failed ?? 0;
      if (info?.ok === false || left > 0) {
        if (left > 0) {
          setSheetError(`Quedaron ${left} sin mover. Puedes repetir sin duplicar.`);
        } else {
          setSheetError(info?.message ?? 'No se pudo completar. Inténtalo de nuevo.');
        }
        return;
      }
      const recovered =
        targetMode === 'recover'
          ? Math.max(0, Math.trunc(info?.recovered ?? copy?.rows ?? 0))
          : 0;
      setCounts((previous) => ({
        ...previous,
        [list]: despuesLista117(targetMode, previous[list], recovered),
      }));
      setNotice(avisoLote117(list, targetMode, recovered));
      closeDialog();
      setSheet(null);
      setWord('');
      setSheetError('');
    } catch (error) {
      setSheetError(
        error instanceof Error && error.message !== ''
          ? error.message
          : 'No se pudo completar. Inténtalo de nuevo.',
      );
    } finally {
      setBatchBusy(false);
    }
  };

  const sheetCopy = sheet ? props.lastLists?.[sheet.list] ?? null : null;
  const currentCount = sheet ? counts[sheet.list] : 0;

  return (
    <div className="buy117 settings557" data-testid="settings-page" data-workshop-screen="WorkshopSettings117">
      <style>{settingsStyle117}</style>
      <div className="wrap">
        <header className="head">
          <button type="button" className="back" onClick={props.back}>
            ← Volver
          </button>
          <h1>Ajustes del taller</h1>
        </header>

        <div className="stack">
          {notice !== null ? (
            <p className="notice" role="status" data-testid="settings-notice">
              {notice}
            </p>
          ) : null}
          <section className="stack">
            <label className="field">
              <span>Apariencia</span>
              <select
                data-testid="settings-appearance"
                value={props.appearance}
                onChange={(event) => changeAppearance(event.currentTarget.value)}
              >
                {APARIENCIAS117.map((value) => (
                  <option key={value} value={value}>
                    {etiquetaApariencia117(value, telefono)}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {props.admin ? (
            <section className="stack">
              <h2>Acceso</h2>
              <label className="switchRow">
                <span>
                  Permitir entrar sin cuenta
                  <small>{guest.nota}</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  data-testid="settings-guest"
                  checked={guest.checked}
                  disabled={guest.disabled}
                  onChange={(event) => {
                    if (!props.allowGuest || guest.disabled) return;
                    props.onGuestAccess(event.currentTarget.checked);
                  }}
                />
              </label>
            </section>
          ) : null}

          {props.admin && BATCH_BIN_ENABLED117 ? (
            <section className="stack">
              <h2>Datos del taller</h2>
              {hold555 ? (
                <p role="status" data-testid="settings-batch-pause">
                  Pausa
                </p>
              ) : (
                <div className="stack">
                  {LISTAS_TALLER117.map((list) => (
                    <button
                      key={list}
                      type="button"
                      className="rowButton"
                      data-testid={`settings-list-${list}`}
                      onClick={() => openList(list)}
                    >
                      <span className="rowCopy">
                        <strong>{NOMBRES_LISTA117[list]}</strong>
                        <small>{subtituloLista117(counts[list])}</small>
                      </span>
                      <span className="next" aria-hidden="true">
                        ›
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          <section className="stack">
            <h2>Compras</h2>
            <label className="field">
              <span>Descontar flores e insumos</span>
              <select
                data-testid="settings-shelf-mode"
                value={mode}
                disabled={!canShelf || savingMode}
                onChange={(event) => {
                  void changeMode(event.currentTarget.value);
                }}
              >
                {MODOS_DESCUENTO117.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            {!canShelf ? (
              <small>{NOTA_MODO_BLOQUEADO117}</small>
            ) : savingMode ? (
              <small>Guardando…</small>
            ) : null}
            <small>{ayudaModoDescuentoCompleta117(mode)}</small>
            {modeError !== '' ? (
              <p className="warn" role="alert">
                {modeError}
              </p>
            ) : null}
            <button
              ref={stockButtonRef}
              type="button"
              className="link"
              data-testid="settings-stock"
              onClick={props.onStock}
            >
              Ver existencias y faltantes
            </button>
          </section>

          {props.track ? <TrackSettings117 {...props.track} embedded /> : null}

          <section className="stack">
            <button type="button" className="rowButton" onClick={props.onRules}>
              <span className="rowCopy">
                <strong>Reglas y precios</strong>
                <small>Anticipo y entregas</small>
              </span>
              <span className="next" aria-hidden="true">
                ›
              </span>
            </button>
            <button type="button" className="rowButton" onClick={props.onPreferences}>
              <span className="rowCopy">
                <strong>Preferencias</strong>
                <small>Sonido, movimiento y PIN</small>
              </span>
              <span className="next" aria-hidden="true">
                ›
              </span>
            </button>
            {props.onAccount || props.onHelp ? (
              <>
                {props.onAccount ? (
                  <button type="button" className="rowButton" data-testid="settings-account" onClick={(event) => {
                    event.currentTarget.focus();
                    props.onAccount?.();
                  }}>
                    <span className="rowCopy">
                      <strong>Mi cuenta</strong>
                      <small>Perfil, contraseña y sesión</small>
                    </span>
                    <span className="next" aria-hidden="true">
                      ›
                    </span>
                  </button>
                ) : null}
                {props.onHelp ? (
                  <button type="button" className="rowButton" data-testid="settings-help" onClick={(event) => {
                    event.currentTarget.focus();
                    props.onHelp?.();
                  }}>
                    <span className="rowCopy">
                      <strong>Ayuda y recorrido</strong>
                      <small>Guía y supuestos de operación</small>
                    </span>
                    <span className="next" aria-hidden="true">
                      ›
                    </span>
                  </button>
                ) : null}
              </>
            ) : null}
          </section>
        </div>
      </div>

      {sheet !== null ? (
        <dialog
          ref={dialogRef}
          className="settingsSheet"
          aria-labelledby="settingsSheetTitle"
          onCancel={(event) => {
            event.preventDefault();
            closeSheet();
          }}
        >
          {hold555 ? (
            <div className="sheetCopy">
              <h2 id="settingsSheetTitle">Pausa</h2>
              <p>Las acciones de borrado y recuperación están en pausa.</p>
              <div className="dialogActions">
                <button type="button" className="btn light" disabled={batchBusy} onClick={closeSheet}>
                  Volver
                </button>
              </div>
            </div>
          ) : sheet.mode === null ? (
            <div className="sheetCopy">
              <h2 id="settingsSheetTitle">{NOMBRES_LISTA117[sheet.list]}</h2>
              <p>{conteoActualLista117(currentCount)}</p>
              {sheetCopy ? (
                <button
                  type="button"
                  className="rowButton"
                  onClick={() => openConfirm(sheet.list, 'recover')}
                >
                  <span className="rowCopy">
                    <strong>Recuperar lista anterior</strong>
                    <small>{textoCopiaLista117(sheetCopy.rows, fechaCopia117(sheetCopy.at))}</small>
                  </span>
                  <span className="next" aria-hidden="true">
                    ›
                  </span>
                </button>
              ) : null}
              {currentCount > 0 ? (
                <button
                  type="button"
                  className="link red"
                  onClick={() => openConfirm(sheet.list, 'clear')}
                >
                  {sheet.list === 'models'
                    ? 'Borrar todos los ramos'
                    : sheet.list === 'stock'
                      ? 'Borrar todas las flores e insumos'
                      : 'Borrar todos los clientes'}
                </button>
              ) : null}
              <small>{CONSERVA_LISTAS117}</small>
              <div className="dialogActions">
                <button type="button" className="btn light" disabled={batchBusy} onClick={closeSheet}>
                  Volver
                </button>
              </div>
            </div>
          ) : (
            <div className="sheetCopy">
              <h2 id="settingsSheetTitle">{sheet.mode === 'clear' ? 'Borrar' : 'Recuperar'}</h2>
              <p>
                {textoAntesDespues117(
                  sheet.list,
                  currentCount,
                  despuesLista117(sheet.mode, currentCount, sheetCopy?.rows),
                )}
              </p>
              <p>
                {efectoLista117(sheet.list, sheet.mode)} {CONSERVA_LISTAS117}
              </p>
              <p>{aclaracionConfirmacionLista117(sheet.mode)}</p>
              <label className="field">
                <span>Escribe {PALABRA_LISTA117[sheet.mode]} para confirmar</span>
                <input
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={word}
                  disabled={batchBusy}
                  onChange={(event) => setWord(event.currentTarget.value)}
                />
              </label>
              {sheetError !== '' ? (
                <p className="warn" role="alert">
                  {sheetError}
                </p>
              ) : null}
              <div className="dialogActions">
                <button
                  type="button"
                  className={sheet.mode === 'clear' ? 'btn danger' : 'btn primary'}
                  disabled={batchBusy || !confirmacionListaValida117(sheet.mode, word)}
                  onClick={() => {
                    void runBatch();
                  }}
                >
                  {sheet.mode === 'clear' ? 'Borrar' : 'Recuperar'}
                </button>
                <button
                  type="button"
                  className="btn light"
                  disabled={batchBusy}
                  onClick={() => {
                    setSheet({ list: sheet.list, mode: null });
                    setWord('');
                    setSheetError('');
                  }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </dialog>
      ) : null}
    </div>
  );
}
