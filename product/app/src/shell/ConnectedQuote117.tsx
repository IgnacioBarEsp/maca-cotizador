import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import type { SessionApi } from './useSession';
import { useCatalog117 } from './useCatalog117';
import type { Port117 } from '../quote/saveEditor117';
import type { CatalogDeps } from '../catalog/repository';
import { privatePhotos117 } from '../quote/privatePhotos117';
import { commitForSession117 } from './guardQuote117';
import { reviewFactory117 } from './reviewFactory117';
import { Loading } from '../ui/kit';
import { QuoteDesk117 } from '../ui/QuoteDesk117';
import { WorkshopFrame117 } from '../ui/WorkshopFrame117';
import { Orders117 } from '../ui/Orders117';
import type { OrdersProps117 } from '../order/orderTypes117';
import { Dates117 } from '../ui/Dates117';
import { loadDates547, saveDates547 } from '../order/dateStore117';
import { canWriteAccount117, writeChange117, writeLive117, type WriteGuard117 } from './writeLive117';
import { datesChange117 } from './datesWrite117';
import { answerDeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { readDates547 } from '../../../shared/src/domain/dates117';
import { Clients117 } from '../ui/Clients117';
import { catalog117 } from '../../../shared/src/domain/bouquet-filter117';
import type { ClientPort117 } from '../quote/clientTypes117';
import { saveClient } from '../quote/repository';
import { listDrafts117 } from '../quote/listDrafts117';
import { can, type AccountRights, type Permission } from '../../../shared/src/domain/accounts';
import { localDate } from '../../../shared/src/domain/quote';
import { changePresentationBin117, saveMaterial117 } from '../catalog/materials117';
import { Purchases117 } from '../ui/Purchases117';
import { loadPurchases117, savePurchases117 } from '../order/shelfStore117';
import { More117 } from '../ui/More117';
import { Sales117 } from '../ui/Sales117';
import { readSales117 } from '../order/salesRead117';
import { loadSheet117, saveSheet117, applySheet117, undoSheet117 } from '../catalog/sheetService117';
import { Materials117 } from '../ui/Materials117';
import type {
  MaterialMergeAccess117,
  MaterialPresentationBinAccess117,
  MaterialPresentationBinAction117,
  MaterialPresentationBinCanonical117,
  MaterialPresentationBinRead117,
  MaterialPresentationBinReadResult117,
} from '../catalog/materialTypes117';
import { isBinnedPresentation } from '../../../shared/src/domain/presentation-bin117';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { MergeMaterialsPort117 } from '../ui/mergeMaterialsTypes117';
import { Bouquets117, SaveBouquet117 } from '../ui/Bouquets117';
import type { BouquetPort117 } from '../catalog/bouquetTypes117';
import type { Part117 } from '../../../shared/src/domain/quote-options117';
import { saveBouquet117, favorite117 } from '../catalog/bouquets117';
import { useBouquetPhotos117 } from './useBouquetPhotos117';
import { Preferences117 } from '../ui/Preferences117.web';
import { PinForgot117, PinLock117 } from '../ui/PinLock117.web';
import { applyShellInert117, hasPin117, restoreShellFocus117, saveShellFocus117, shouldLock117, signOutThenClearPin117 } from '../ui/pinLock117';
import { usePrefs117Effect } from '../ui/usePrefs117Effect';
import { loadPrefs117, savePrefs117 } from '../ui/prefs117';
import { offerDates547 } from './offerDates117';
import { WorkshopSettings117, type CopiaLista117, type ResultadoLote117 } from '../ui/WorkshopSettings117';
import { People117 } from '../ui/People117';
import { createBinBatch117 } from '../order/bin117';
import {
  entryPolicy117,
  guestAccess117,
  writeGuestPreference117,
} from './entryPolicy117';
import { readStock541, type Mode541 } from '../../../shared/src/domain/shelf117';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import {
  LISTAS_TALLER117,
  aparienciaAPrefs117,
  aparienciaDesdePrefs117,
  contarActivos117,
  crearBorradoLote117,
  crearRecuperacionLote117,
  guardarLoteMeta117,
  loteMeta117,
  modoDesdeStock117,
  quedaronTrasEncolar117,
  recuperablesLote117,
  type EscrituraLote117,
  type ListaTaller117,
  type MetaLotes117,
  type RegistroLista117,
} from '../order/settings117';
import { Rules117 } from '../ui/Rules117';
import { Bin555 } from '../ui/Bin555';
import { binTrackerForScope555, bouquetsLosingPrice555, initialBinTracker555, isPresentationBinEntry555, moveToBin555, reactivateOrder555, reactivateState555, readBin555, restoreFromBin555, restorePresentationEntry555, restoreState555, type BinPort555, type BinScreenPort555, type BinTrackerState555, type RestoreState555, type RestoreTrack555 } from '../catalog/bin555';
import { questionText } from '../ui/deliveryRules';
import { readRulesFromRecords117, saveRules117, type RulesSaveResult117 } from '../order/rulesStore117';
import { formFromRules117, type Rules117Form, type Rules117Values } from '../order/rules117';
import { modelCost, type Catalog } from '../catalog/repository';
import type { Fields } from '../../../shared/src/protocol/types';
import { Notices117, useNoticesDismissals117 } from '../ui/Notices117';
import { noticeAccountKey117, noticeQuoteCandidate117, noticeRights117, noticesStorageKey117, workshopNotices117, type WorkshopNotice117 } from '../order/notices117';
import { alerts547 } from '../order/dateRules117';

const PIN_ACTIVITY_KEY = 'maca-device-pin-last-active-v1';

function readLastPinActivity(): number | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(PIN_ACTIVITY_KEY);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

const SETTINGS_LOTES_KEY117 = 'maca-settings-lotes-117';

type ToolsPage117 = 'more' | 'stock' | 'catalog' | 'season' | 'purchases' | 'preferences' | 'dates' | 'notices' | 'rules' | 'workshopSettings' | 'people' | 'bin' | 'review';
type MoreFocus117 = 'review' | 'alerts';
type ToolsState117 = ClientsState117 & {
  page: ToolsPage117;
  from: ToolsPage117;
  stockFocusToken?: number;
  moreFocus?: { target: MoreFocus117; token: number };
  /** Aviso al que se vuelve al salir de un destino abierto desde Avisos. */
  noticeReturnId?: string;
  /** Fila de Pagos por revisar abierta desde Avisos: se enfoca por pedido y pago. */
  reviewTarget?: { orderId?: string; paymentId?: string };
  /** Persona concreta abierta desde una solicitud de Avisos. */
  initialPersonUid?: string;
  /** En Android, la campana conserva Fechas en modo alertsOnly. */
  alertsOnly?: boolean;
};
type QuoteNoticeState117 = {
  quoteId: string;
  action: 'draft' | 'book';
  token: number;
};
type NoticesReturn117 =
  | { kind: 'frame'; agenda: AgendaState117 | null; clients: ClientsState117 | null; tools: ToolsState117 | null; listOnOpen: boolean; editing: boolean; preset: PresetState117 | null }
  | { kind: 'more-row' };

function msUntilNextShopDay117(now: Date): number {
  const today = localDate(now);
  let low = 1;
  let high = 26 * 60 * 60 * 1000;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (localDate(new Date(now.getTime() + middle)) === today) low = middle + 1;
    else high = middle;
  }
  return low + 50;
}

/** Día del taller para Avisos: se relee al cambiar la fecha y al volver a primer plano. */
function useToday117(): string {
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const read = () => {
      const next = localDate(new Date());
      setToday((previous) => (previous === next ? previous : next));
      if (timer) clearTimeout(timer);
      timer = setTimeout(read, msUntilNextShopDay117(new Date()));
    };
    timer = setTimeout(read, msUntilNextShopDay117(new Date()));
    const interval = setInterval(read, 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', read);
      window.addEventListener('focus', read);
    }
    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(interval);
      subscription.remove();
      if (Platform.OS === 'web') {
        document.removeEventListener('visibilitychange', read);
        window.removeEventListener('focus', read);
      }
    };
  }, []);
  return today;
}

function writeLastPinActivity(value: number): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(PIN_ACTIVITY_KEY, String(value));
  } catch {
    // Sin sessionStorage la actividad sigue en memoria.
  }
}

type PresentationBinMeta117 = {
  opId: string;
  materialId: string;
  presentationId: string;
  action: MaterialPresentationBinAction117;
  fingerprint: string;
};

function parsePresentationList117(value: unknown): unknown[] | null {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function presentationBinTarget117(list: readonly unknown[], presentationId: string | undefined): Record<string, unknown> | null {
  if (presentationId === undefined) return null;
  const target = list.find((entry) => entry !== null && typeof entry === 'object' && (entry as { id?: unknown }).id === presentationId);
  return target !== null && typeof target === 'object' ? target as Record<string, unknown> : null;
}

function canonicalMaterialPresentationBin117(
  record: LocalRecord | null,
  materialId: string,
  local: boolean,
): { canonical: MaterialPresentationBinCanonical117; list: unknown[] } | null {
  if (!record || record.entity !== 'material' || record.id !== materialId || record.deleted) return null;
  if (!local && record.revision <= 0) return null;
  const list = parsePresentationList117(record.fields.presentations);
  if (list === null) return null;
  return {
    canonical: {
      materialId,
      revision: record.revision,
      fingerprint: JSON.stringify(list),
    },
    list,
  };
}

function presentationBinActionMatches117(
  list: readonly unknown[],
  presentationId: string | undefined,
  action: MaterialPresentationBinAction117 | undefined,
): boolean {
  if (action === undefined) return false;
  const target = presentationBinTarget117(list, presentationId);
  if (target === null) return false;
  const binned = isBinnedPresentation(target as { binnedAt117?: unknown });
  return action === 'retire' ? binned : !binned;
}

function presentationBinConfirms117(
  canonicalRecord: { canonical: MaterialPresentationBinCanonical117; list: unknown[] },
  presentationId: string | undefined,
  action: MaterialPresentationBinAction117 | undefined,
  fingerprint: string | undefined,
): boolean {
  if (fingerprint === undefined || canonicalRecord.canonical.fingerprint !== fingerprint) return false;
  return presentationBinActionMatches117(canonicalRecord.list, presentationId, action);
}

/** Follow-up of bin acknowledges kept above Papelera, tied to the active workshop/session scope of the shell. */
function useBinTracker555(scopeKey: string | null, session: unknown) {
  const key = scopeKey ?? '';
  const [stored, setStored] = useState<{ owner: unknown; state: BinTrackerState555 }>(() => ({
    owner: session, state: initialBinTracker555(key),
  }));
  const trackerRef = useRef({ owner: session, scope: key, state: initialBinTracker555(key) });
  if (trackerRef.current.owner !== session || trackerRef.current.scope !== key) {
    trackerRef.current = { owner: session, scope: key, state: initialBinTracker555(key) };
  }
  const state = stored.owner === session ? binTrackerForScope555(stored.state, key) : initialBinTracker555(key);
  useEffect(() => {
    setStored((previous) => (
      previous.owner === session && previous.state.scope === key
        ? previous
        : { owner: session, state: initialBinTracker555(key) }
    ));
  }, [key, session]);
  const transact = useCallback((updater: (previous: BinTrackerState555) => BinTrackerState555 | null): BinTrackerState555 | null => {
    if (scopeKey === null) return null;
    const current = trackerRef.current;
    // A late response from an unmounted screen of a previous session/scope is ignored, never written into this one.
    if (current.owner !== session || current.scope !== key) return null;
    if (current.state.scope !== key) return null;
    const next = updater(current.state);
    if (!next || next.scope !== key) return null;
    trackerRef.current = { owner: session, scope: key, state: next };
    setStored({ owner: session, state: next });
    return next;
  }, [key, scopeKey, session]);
  const update = useCallback((updater: (previous: BinTrackerState555) => BinTrackerState555) => {
    transact(updater);
  }, [transact]);
  return { state, update, transact };
}

function ShellSurface({ inert, children }: { inert: boolean; children: ReactNode }) {
  const ref = useRef<View>(null);
  const savedFocus = useRef<Element | null>(null);
  const wasInert = useRef(false);
  useLayoutEffect(() => {
    const node = ref.current as unknown as HTMLElement | null;
    if (!node) return;
    if (inert) {
      let active: Element | null = null;
      try {
        active = typeof document !== 'undefined' ? document.activeElement : null;
      } catch {
        active = null;
      }
      savedFocus.current = saveShellFocus117(node, active) as Element | null;
      applyShellInert117(node, true);
      wasInert.current = true;
    } else {
      applyShellInert117(node, false);
      if (wasInert.current) {
        wasInert.current = false;
        const saved = savedFocus.current;
        savedFocus.current = null;
        restoreShellFocus117(node, saved);
      }
    }
    return () => {
      applyShellInert117(node, false);
    };
  }, [inert]);
  return <View ref={ref} style={{ flex: 1 }}>{children}</View>;
}

function registrosLista117(
  records: Awaited<ReturnType<NonNullable<SessionApi['session']>['store']['listRecords']>>,
  list: ListaTaller117,
): RegistroLista117[] {
  const entity = list === 'models' ? 'model' : list === 'stock' ? 'material' : 'client';
  return records
    .filter((record) => record.entity === entity && !record.deleted)
    .map((record) => ({
      id: record.id,
      deleted: record.deleted,
      binnedAt117: typeof record.fields.binnedAt117 === 'string' ? record.fields.binnedAt117 : null,
      binBatch117: typeof record.fields.binBatch117 === 'string' ? record.fields.binBatch117 : null,
    }));
}

type AgendaState117 = {
  session: NonNullable<SessionApi['session']>;
  workshop: string;
  initialId?: string;
  /** Abierto desde Avisos: al volver, regresa a la bandeja con el foco en ese aviso. */
  fromNotice?: boolean;
};

type ClientsState117 = {
  session: NonNullable<SessionApi['session']>;
  workshop: string;
};

type PresetState117 = {
  session: NonNullable<SessionApi['session']>;
  workshop: string;
  id: string;
  model?: { id: string; sizeId: string | null };
};

function rulesExample117(catalog: Catalog | null): { name: string; costCents: number } | null {
  if (!catalog) return null;
  for (const model of catalog.models) {
    if (!model.active) continue;
    const result = modelCost(model, catalog.materials, catalog.factors);
    if (result.ok) return { name: model.name, costCents: result.totals.costCents };
  }
  return null;
}

function Rules117Page({ api, port, canEdit, writeGuard, onBack }: {
  api: SessionApi;
  port: Port117;
  canEdit: boolean;
  /** Guard de escritura del taller (#574): sesión, bloqueo por fase o PIN y permiso `catalogo`. */
  writeGuard: () => WriteGuard117;
  onBack: () => void;
}) {
  const store = port.deps.store;
  const [loaded, setLoaded] = useState<{ values: Rules117Values; hasSetting: boolean } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [conflicto, setConflicto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<number[]>([]);
  const alive = useRef(true);
  const loadedRef = useRef(loaded);
  loadedRef.current = loaded;

  const refreshLoaded = async (): Promise<void> => {
    try {
      const records = await store.listRecords();
      if (alive.current) setLoaded(readRulesFromRecords117(records));
    } catch {
      if (alive.current) setLoadError('No se pudieron cargar las reglas. Inténtalo de nuevo.');
    }
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    void (async () => {
      try {
        const records = await store.listRecords();
        if (cancelled || !alive.current) return;
        setLoaded(readRulesFromRecords117(records));
      } catch {
        if (!cancelled && alive.current) setLoadError('No se pudieron cargar las reglas. Inténtalo de nuevo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store, reload]);

  const conflictKey = api.conflicts.map((entry) => entry.op.opId).join(',');
  const questionKey = api.deliveryQuestions.map((question) => question.id).join(',');
  useEffect(() => {
    if (!questionKey && !conflictKey) return;
    void refreshLoaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionKey, conflictKey, store]);

  const ejemplo = useMemo(() => rulesExample117(api.catalog), [api.catalog]);

  const preguntas = useMemo(() => api.deliveryQuestions
    .filter((question) => {
      const conflict = question.conflict;
      if (conflict.kind === 'full') return conflict.list === 'shifts' || conflict.list === 'zones';
      // Las preguntas de Fechas (#547) se responden en su propia pantalla.
      if (conflict.kind === 'dates') return false;
      return conflict.op.kind.startsWith('shift') || conflict.op.kind.startsWith('zone');
    })
    .filter((question) => !answeredQuestions.includes(question.id))
    .map((question) => {
      const conflict = question.conflict;
      const words = questionText(conflict);
      if (conflict.kind === 'full') {
        const list: 'turns' | 'zones' | null = conflict.list === 'zones' ? 'zones' : conflict.list === 'shifts' ? 'turns' : null;
        return { id: question.id, ...words, ...(list ? { row: { list, id: '', kind: 'changed' as const } } : {}) };
      }
      if (conflict.kind === 'dates') return { id: question.id, ...words };
      const list: 'zones' | 'turns' = conflict.op.kind.startsWith('zone') ? 'zones' : 'turns';
      return { id: question.id, ...words, row: { list, id: conflict.id, kind: conflict.kind, label: conflict.label } };
    }), [api.deliveryQuestions, answeredQuestions]);

  async function handleSave(patch: Fields, baseRevision: number, form?: Rules117Form): Promise<RulesSaveResult117> {
    if (!canEdit) throw new Error('Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas.');
    const current = loadedRef.current;
    if (!current || !current.hasSetting) throw new Error('Entra con tu cuenta para cambiar estas reglas.');
    if (saving) throw new Error('Ya se están guardando las reglas.');
    const guard = writeGuard();
    if (!writeLive117(guard, 'catalogo')) throw new Error('La operación ya no está vigente.');
    setSaving(true);
    setConflicto(null);
    let failure = '';
    try {
      const result = await api.change(async (deps) => {
        try {
          const aliveNow = () => alive.current && writeLive117(guard, 'catalogo', deps);
          if (!aliveNow()) throw new Error('La operación ya no está vigente.');
          return await saveRules117(deps, aliveNow, current.values, form ?? formFromRules117(current.values), baseRevision);
        } catch (error) {
          failure = error instanceof Error && error.message.trim() !== '' ? error.message : failure;
          throw error;
        }
      }, guard.start.dataScope);
      if (result === null) {
        throw new Error(failure || 'No se pudieron guardar las reglas. Inténtalo de nuevo.');
      }
      if (result.status === 'conflict') {
        await refreshLoaded();
        if (alive.current) setConflicto(result.message);
        throw new Error(result.message);
      }
      await refreshLoaded();
      if (alive.current) setConflicto(null);
      return result;
    } finally {
      if (alive.current) setSaving(false);
    }
  }

  async function handleAnswer(id: number, answer: 'theirs' | 'mine'): Promise<void> {
    if (!canEdit) return;
    const guard = writeGuard();
    if (!writeLive117(guard, 'catalogo')) {
      if (alive.current) setConflicto('La operación ya no está vigente.');
      return;
    }
    setSaving(true);
    let failure = '';
    try {
      const result = await api.change(async (deps) => {
        try {
          const aliveNow = () => alive.current && writeLive117(guard, 'catalogo', deps);
          if (!aliveNow()) throw new Error('La operación ya no está vigente.');
          await answerDeliveryQuestion(deps, id, answer, localDate(new Date()));
          return true;
        } catch (error) {
          failure = error instanceof Error && error.message.trim() !== '' ? error.message : failure;
          throw error;
        }
      }, guard.start.dataScope);
      if (result !== true) throw new Error(failure || 'No se pudo responder la pregunta.');
      setAnsweredQuestions((previous) => previous.includes(id) ? previous : [...previous, id]);
      setConflicto(null);
      await refreshLoaded();
      try { await api.reread(); } catch { /* La pantalla ya releyó el almacén local. */ }
    } catch (error) {
      if (alive.current) setConflicto(error instanceof Error ? error.message : 'No se pudo responder la pregunta.');
    } finally {
      if (alive.current) setSaving(false);
    }
  }

  if (!loaded) {
    return (
      <View style={{ flex: 1, padding: 20, gap: 12 }}>
        <Text>{loadError ?? 'Cargando reglas…'}</Text>
        {loadError ? (
          <Pressable accessibilityRole="button" onPress={() => setReload((value) => value + 1)}>
            <Text>Reintentar</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={onBack}>
          <Text>Volver</Text>
        </Pressable>
      </View>
    );
  }

  const readOnlyReason = !loaded.hasSetting
    ? 'Entra con tu cuenta para cambiar estas reglas.'
    : 'Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios.';

  return (
    <Rules117
      valores={loaded.values}
      onSave={handleSave}
      onConflictResolved={() => setConflicto(null)}
      onDiscard={() => {
        setConflicto(null);
        setAnsweredQuestions([]);
        setReload((value) => value + 1);
      }}
      onBack={onBack}
      conflicto={conflicto}
      ramo={ejemplo}
      saving={saving}
      readOnly={!canEdit || !loaded.hasSetting}
      readOnlyReason={readOnlyReason}
      preguntas={preguntas}
      onAnswer={handleAnswer}
    />
  );
}

/** Aviso de lo que la entrada v1.17 aún no abre. */
const UNAVAILABLE117 = 'Esta función aún no está disponible.';
/** Pausa temporal de las acciones nuevas de la papelera (#555) mientras se publica la vuelta p5. */
const PAUSA555 = 'La papelera está en pausa temporalmente.';

export function ConnectedQuote117({ api, workshop }: { api: SessionApi; workshop: string }) {
  const hold555 = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  const applied = usePrefs117Effect();
  const night = applied.night;
  const reducedMotion = applied.still;
  const textScale = applied.amplio ? 1.4 : 1;
  const { session } = api;
  const [retry, setRetry] = useState<number>(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<boolean>(false);
  const [agenda, setAgenda] = useState<AgendaState117 | null>(null);
  const [clients, setClients] = useState<ClientsState117 | null>(null);
  const [preset, setPreset] = useState<PresetState117 | null>(null);
  const [tools, setTools] = useState<ToolsState117 | null>(null);
  const [settingsState, setSettingsState] = useState<{
    counts: Record<ListaTaller117, number>;
    copies: Partial<Record<ListaTaller117, CopiaLista117 | null>>;
    meta: MetaLotes117;
    shelfMode: Mode541;
    guestAccess: boolean;
  }>({
    counts: { models: 0, stock: 0, clients: 0 },
    copies: {},
    meta: {},
    shelfMode: 'Al entregar',
    guestAccess: false,
  });
  const [listOnOpen, setListOnOpen] = useState<boolean>(false);
  const [quoteNotice, setQuoteNotice] = useState<QuoteNoticeState117 | null>(null);
  const [startRecipe, setStartRecipe] = useState<{ id: string; sizeId: string | null } | null | undefined>(undefined);
  const [savePart, setSavePart] = useState<{ ctx: unknown; part: Part117; savedName117?: (name: string) => void; initialName?: string } | null>(null);
  const leaveRef = useRef<(() => void) | null>(null);
  const stockFocusToken = useRef(0);
  const moreFocusToken = useRef(0);
  const noticesFocusToken = useRef(0);
  const shellFocusToken = useRef(0);
  const quoteNoticeToken = useRef(0);
  const pendingNoticeIdRef = useRef<string | null>(null);
  const noticesReturnRef = useRef<NoticesReturn117 | null>(null);
  const peopleLoadRef = useRef<string | null>(null);
  const [noticeQuoteFields, setNoticeQuoteFields] = useState<{
    session: NonNullable<SessionApi['session']>;
    source: SessionApi['quoteData'];
    fields: ReadonlyMap<string, Fields>;
  } | null>(null);
  const [noticesFocus, setNoticesFocus] = useState<{ id: string | null; token: number }>({ id: null, token: 0 });
  const [shellFocus, setShellFocus] = useState<{ target: 'bell' | 'more-alerts'; token: number } | null>(null);
  const settingsMetaRef = useRef<MetaLotes117>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [locked, setLocked] = useState<boolean>(() => {
    if (api.phase !== 'lista') return false;
    if (!hasPin117()) return false;
    // Si «Máxima seguridad» acaba de desbloquear al montar el taller, el PIN no se pide otra vez seguido.
    if (api.maxSecurity) return false;
    return shouldLock117(null, Date.now());
  });
  const [forgotPin, setForgotPin] = useState(false);
  const lastPinActivity = useRef<number>(Date.now());
  const previousPhase = useRef(api.phase);
  const live = useRef<{ ctx: unknown; session: unknown } | null>(null);
  const presentationBinMetaRef = useRef<{
    session: unknown;
    scope: string | null;
    entries: PresentationBinMeta117[];
  }>({ session: null, scope: null, entries: [] });
  const presentationBinScopeRef = useRef<string | null>(null);
  const sessionNowRef = useRef<SessionApi['session']>(session);
  sessionNowRef.current = session;
  const accountRef = useRef<AccountRights | null>(null);
  const phaseRef = useRef(api.phase);
  phaseRef.current = api.phase;
  const allowedRef = useRef(false);
  const canEditRef = useRef(false);
  const canStart = useRef(false);
  const ctx = useCatalog117(api, workshop, retry, editing);
  const photos = useMemo(() => session ? privatePhotos117(session.store, session.images) : undefined, [session]);
  const bouquetPhotos = useBouquetPhotos117(photos, api.catalog?.models, api.phase === 'lista' && !api.viewStale);
  const dates547 = useMemo(() => readDates547(api.catalog?.rawDates547), [api.catalog?.rawDates547]);
  const offerDates = useMemo(() => offerDates547(api.catalog?.rawDates547, api.conflicts), [api.catalog?.rawDates547, api.conflicts]);
  const today117 = useToday117();
  const liveAccount117 = useMemo(
    () => session && api.account && api.account.uid === session.author ? api.account : null,
    [api.account, session],
  );
  const noticeRights = useMemo(
    () => noticeRights117(session ? session.linkedCode : undefined, liveAccount117),
    [liveAccount117, session],
  );
  const noticeAccountKey = noticeAccountKey117(
    session ? session.linkedCode : undefined,
    liveAccount117?.uid ?? session?.author ?? null,
  );
  const noticeStorageKey = noticesStorageKey117(workshop, noticeAccountKey);
  // Avisos lee el Acuerdo de Agenda con los campos crudos de la cotización, los mismos que lee Agenda.
  useEffect(() => {
    if (!session) {
      setNoticeQuoteFields(null);
      return;
    }
    let cancelled = false;
    const source = api.quoteData;
    void session.store.listRecords().then((records) => {
      if (cancelled) return;
      const fields = new Map<string, Fields>();
      for (const record of records) {
        if (record.entity === 'quote' && !record.deleted) fields.set(record.id, record.fields);
      }
      setNoticeQuoteFields({ session, source, fields });
    }).catch(() => {
      if (cancelled) return;
      setNoticeQuoteFields((previous) => ({
        session,
        source,
        fields: previous !== null && previous.session === session && previous.source === source ? previous.fields : new Map(),
      }));
    });
    return () => { cancelled = true; };
  }, [api.quoteData, session]);
  const rawNoticeQuoteFields = noticeQuoteFields !== null
    && noticeQuoteFields.session === session
    && noticeQuoteFields.source === api.quoteData
    ? noticeQuoteFields.fields
    : undefined;
  const allNotices = useMemo(() => {
    if (Platform.OS !== 'web') return [];
    return workshopNotices117({
      workshop,
      sessionKey: ctx?.data.sessionKey ?? '',
      today: today117,
      linkedCode: session ? session.linkedCode : 'none',
      account: liveAccount117,
      active: session !== null,
      orders: api.orderData?.orders ?? [],
      payments: api.orderData?.payments ?? [],
      quotes: api.quoteData?.quotes ?? [],
      quoteFields: rawNoticeQuoteFields,
      ...(session ? { author: session.author } : {}),
      materials: api.catalog?.materials ?? [],
      failed: api.failed,
      conflicts: api.conflicts,
      dates: dates547,
      people: api.people,
      pendingRequests: liveAccount117?.role === 'admin' ? api.account?.pending ?? 0 : 0,
    });
  }, [
    api.account?.pending, api.catalog?.materials, api.conflicts, api.failed, api.orderData, api.people,
    api.quoteData, api.report, ctx?.data.sessionKey, dates547, liveAccount117, rawNoticeQuoteFields, session, today117, workshop,
  ]);
  const noticesDismissals = useNoticesDismissals117(Platform.OS === 'web' ? noticeStorageKey : '', allNotices);
  const visibleNotices = noticesDismissals.visible;
  const dateAlertsCount = useMemo(
    () => (Platform.OS !== 'web' && dates547 ? alerts547(dates547, today117).length : 0),
    [dates547, today117],
  );
  const noticesCount = Platform.OS === 'web' ? visibleNotices.length : dateAlertsCount;
  const lateCount = Platform.OS === 'web' ? visibleNotices.filter((entry) => entry.late).length : 0;
  const offers = useMemo(() => {
    if (!ctx || !offerDates || api.viewStale) return undefined;
    return {
      workshop: ctx.data.workshop,
      sessionKey: ctx.data.sessionKey,
      catalogKey: ctx.key,
      items: offerDates.promos,
      today: () => localDate(new Date()),
    };
  }, [ctx, offerDates, api.viewStale]);
  const port = useMemo<Port117 | null>(() => session ? {
    deps: {
      store: session.store, engine: session.engine, author: session.author,
      now: () => new Date().toISOString(), newId: Crypto.randomUUID,
    },
    current: c => !!live.current && live.current.ctx === c && live.current.session === session,
  } : null, [session]);
  const binScopeKey = session ? `${workshop}\u0002${session.dataScope}` : null;
  const binTracker = useBinTracker555(binScopeKey, session);

  useLayoutEffect(() => {
    const on = !!ctx && !!session && api.phase === 'lista';
    live.current = on ? { ctx, session } : null;
    canStart.current = on && !api.viewStale;
    return () => { live.current = null; canStart.current = false; };
  }, [api.phase, api.viewStale, ctx, session]);

  useLayoutEffect(() => {
    const a = session && api.account && api.account.uid === session.author ? api.account : null;
    allowedRef.current = !!session && (!session.linkedCode || (a !== null && can(a, 'catalogo')));
  }, [api.account, session]);

  useEffect(() => {
    if (!notice) return;
    if (api.phase !== 'lista') { setNotice(null); return; }
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [api.phase, notice]);

  useEffect(() => {
    stockFocusToken.current = 0;
    moreFocusToken.current = 0;
    noticesFocusToken.current = 0;
    shellFocusToken.current = 0;
    pendingNoticeIdRef.current = null;
    noticesReturnRef.current = null;
    peopleLoadRef.current = null;
    setNoticesFocus({ id: null, token: 0 });
    setShellFocus(null);
    setAgenda(null);
    setClients(null);
    setPreset(null);
    setTools(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setStartRecipe(undefined);
    setSavePart(null);
    setSavedNotice(null);
  }, [api.session, session?.dataScope, api.phase, workshop]);

  // Solicitudes de administración: usa la lectura ya autorizada de Personas, solo mientras haya pendientes.
  useEffect(() => {
    if (!session || session.linkedCode === null || !noticeRights.admin) {
      peopleLoadRef.current = null;
      return;
    }
    const pending = api.account?.pending ?? 0;
    const uid = liveAccount117?.uid ?? '';
    if (pending <= 0 || uid === '') return;
    const key = `${session.dataScope}\u0002${uid}\u0002${pending}`;
    if (peopleLoadRef.current === key) return;
    peopleLoadRef.current = key;
    void Promise.resolve(api.loadPeople()).catch(() => undefined);
  }, [api.account?.pending, api.loadPeople, liveAccount117?.uid, noticeRights.admin, session]);

  // Más › Pagos por revisar (#605) y Avisos: al volver desde la bandeja global, el foco regresa a su fila.
  useEffect(() => {
    if (tools?.page !== 'more' || !tools.moreFocus || typeof document === 'undefined') return;
    const selector = tools.moreFocus.target === 'alerts'
      ? '[data-testid="more-host"] [data-testid="more-alerts"]'
      : '[data-testid="more-host"] [data-testid="more-review"]';
    const focusRow = (): boolean => {
      if (typeof document.querySelector !== 'function') return false;
      const row = document.querySelector<HTMLElement>(selector);
      if (!row || typeof row.focus !== 'function') return false;
      row.focus();
      return true;
    };
    if (focusRow()) return;
    const timer = setTimeout(() => { focusRow(); }, 0);
    return () => clearTimeout(timer);
  }, [tools?.page, tools?.moreFocus]);

  // Al salir de Avisos, el foco vuelve a la campana o a la fila «Avisos» de Más, nunca al vacío.
  useEffect(() => {
    if (!shellFocus || typeof document === 'undefined') return;
    const selectors = shellFocus.target === 'bell'
      ? ['[data-testid="workshop-alerts"]']
      : ['[data-testid="more-host"] [data-testid="more-alerts"]', '[data-testid="workshop-alerts"]'];
    const focusTarget = (): boolean => {
      if (typeof document.querySelector !== 'function') return false;
      for (const selector of selectors) {
        const node = document.querySelector<HTMLElement>(selector);
        if (!node || typeof node.focus !== 'function') continue;
        try { node.focus(); return true; } catch { /* prueba el siguiente */ }
      }
      return false;
    };
    if (focusTarget()) {
      setShellFocus(null);
      return;
    }
    const timer = setTimeout(() => {
      if (focusTarget()) setShellFocus(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [shellFocus, tools?.page, agenda, clients, editing]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = setTimeout(() => setSavedNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  useEffect(() => {
    const guest = guestAccess117(entryPolicy117(
      process.env.EXPO_PUBLIC_WORKSHOP_ID,
      process.env.EXPO_PUBLIC_ENTRY_WORKSHOP,
      process.env.EXPO_PUBLIC_GUEST_WORKSHOP,
    ));
    setSettingsState((previous) => ({ ...previous, guestAccess: guest }));
  }, []);

  const readSettingsState = async (currentSession: NonNullable<SessionApi['session']>): Promise<void> => {
    const records = await currentSession.store.listRecords();
    const byList = Object.fromEntries(
      LISTAS_TALLER117.map((list) => [list, registrosLista117(records, list)]),
    ) as Record<ListaTaller117, RegistroLista117[]>;
    const rawMeta = await currentSession.store.getMeta(SETTINGS_LOTES_KEY117);
    let meta: MetaLotes117 = {};
    if (rawMeta) {
      try {
        const parsed = JSON.parse(rawMeta) as MetaLotes117 | null;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) meta = parsed;
      } catch {
        meta = {};
      }
    }
    settingsMetaRef.current = meta;
    const copies: Partial<Record<ListaTaller117, CopiaLista117 | null>> = {};
    for (const list of LISTAS_TALLER117) {
      const lote = loteMeta117(meta, list);
      const rows = recuperablesLote117(byList[list], lote).length;
      copies[list] = lote && rows > 0 ? { rows, at: lote.at } : null;
    }
    const setting = records.find((record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted);
    const stock = readStock541(setting?.fields.shelf117 ?? null);
    setSettingsState((previous) => ({
      ...previous,
      counts: {
        models: contarActivos117(byList.models),
        stock: contarActivos117(byList.stock),
        clients: contarActivos117(byList.clients),
      },
      copies,
      meta,
      shelfMode: modoDesdeStock117(stock),
    }));
  };

  useEffect(() => {
    if (!session || tools?.page !== 'workshopSettings') return;
    void readSettingsState(session).catch(() => undefined);
  }, [session, tools?.page, api.quoteData, api.catalog]);

  useEffect(() => {
    if (editing) {
      setPreset(null);
      setStartRecipe(undefined);
    } else {
      setSavePart(null);
      setSavedNotice(null);
    }
  }, [editing]);

  useEffect(() => {
    if (api.phase === 'lista' && api.maxSecurity && hasPin117()) {
      const now = Date.now();
      lastPinActivity.current = now;
      writeLastPinActivity(now);
    }
  }, []);

  // El candado de Root («Máxima seguridad», 5 min) también corre en la web. Si AppLock acaba de
  // desbloquear, el PIN registra actividad y no se piden dos desbloqueos seguidos.
  useEffect(() => {
    const previous = previousPhase.current;
    previousPhase.current = api.phase;
    if (api.phase !== 'lista') {
      setLocked(false);
      setForgotPin(false);
      return;
    }
    if (previous === api.phase) return;
    if (api.maxSecurity || previous === 'frase' || previous === 'bloqueada') {
      const now = Date.now();
      lastPinActivity.current = now;
      writeLastPinActivity(now);
      setForgotPin(false);
      setLocked(false);
      return;
    }
    if (hasPin117() && shouldLock117(null, Date.now())) setLocked(true);
  }, [api.phase, api.maxSecurity]);

  useEffect(() => {
    if (locked || api.phase !== 'lista') return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    // React Native nativo y los entornos de prueba tienen `window` sin eventos del DOM.
    if (typeof window.addEventListener !== 'function' || typeof document.addEventListener !== 'function') return;
    const touch = (): void => {
      const now = Date.now();
      lastPinActivity.current = now;
      writeLastPinActivity(now);
    };
    const check = (): void => {
      if (!hasPin117()) return;
      const stored = readLastPinActivity();
      const last = stored !== null && stored > lastPinActivity.current ? stored : lastPinActivity.current;
      lastPinActivity.current = last;
      if (shouldLock117(last, Date.now())) setLocked(true);
    };
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') {
        writeLastPinActivity(lastPinActivity.current);
        return;
      }
      check();
    };
    window.addEventListener('pointerdown', touch);
    window.addEventListener('keydown', touch);
    window.addEventListener('wheel', touch, { passive: true });
    window.addEventListener('touchstart', touch, { passive: true });
    window.addEventListener('scroll', touch, true);
    document.addEventListener('scroll', touch, true);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(check, 15000);
    check();
    return () => {
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.removeEventListener('wheel', touch);
      window.removeEventListener('touchstart', touch);
      window.removeEventListener('scroll', touch, true);
      document.removeEventListener('scroll', touch, true);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [locked, api.phase]);

  const unlockPin = (): void => {
    const now = Date.now();
    lastPinActivity.current = now;
    writeLastPinActivity(now);
    setForgotPin(false);
    setLocked(false);
  };

  const lockNow = (): void => {
    const now = Date.now();
    lastPinActivity.current = now;
    writeLastPinActivity(now);
    setForgotPin(false);
    setLocked(true);
  };

  const confirmForgotPin = async (): Promise<boolean> => {
    const ok = await signOutThenClearPin117(() => api.signOut());
    if (!ok) return false;
    setForgotPin(false);
    setLocked(false);
    return true;
  };

  const pinLocked = locked && api.phase === 'lista';
  // El bloqueo por PIN también frena las escrituras en vuelo y los autoguardados antes de encolar.
  // Va antes de cualquier return temprano: los hooks deben llamarse siempre en el mismo orden.
  const pinLockedRef = useRef(pinLocked);
  pinLockedRef.current = pinLocked;
  const pinOverlay = pinLocked ? (
    <>
      <PinLock117
        name={api.account?.name ?? undefined}
        onUnlock={unlockPin}
        onForgot={() => setForgotPin(true)}
      />
      {forgotPin ? (
        <PinForgot117
          onConfirm={confirmForgotPin}
          onCancel={() => setForgotPin(false)}
        />
      ) : null}
    </>
  ) : null;

  useEffect(() => () => { sessionNowRef.current = null; }, []);

  const account = session !== null && api.account?.uid === session.author ? (api.account ?? null) : null;
  accountRef.current = account;
  const canEdit = session !== null && (!session.linkedCode || (account !== null && can(account, 'catalogo')));
  canEditRef.current = canEdit;
  const presentationBinScope =
    session === null
      ? null
      : session.linkedCode === null
        ? `${workshop}\u0002${session.author}`
        : account !== null && account.role === 'admin' && can(account, 'catalogo')
          ? `${workshop}\u0002${account.uid}`
          : null;
  presentationBinScopeRef.current = presentationBinScope;
  const mergeScope =
    session !== null && session.linkedCode !== null && account !== null &&
    api.materialMerges !== null && account.role === 'admin' && can(account, 'catalogo')
      ? `${workshop}\u0002${account.uid}`
      : null;
  const mergePort = useMemo<MergeMaterialsPort117 | null>(() => {
    const merges = api.materialMerges;
    if (!merges) return null;
    return {
      preview: (body) => merges.preview(body),
      confirm: (body) => merges.confirm(body),
      list: () => merges.list(),
      undo: (mergeOpId, body) => merges.undo(mergeOpId, body),
    };
  }, [api.materialMerges]);
  const mergeAccess = useMemo<MaterialMergeAccess117 | null>(
    () => (mergePort && mergeScope ? { can: true, scope: mergeScope, port: mergePort } : null),
    [mergePort, mergeScope],
  );

  if (ctx === undefined) return (
    <View style={{ flex: 1 }}>
      <ShellSurface inert={pinLocked}>
        <Loading label="Cargando catálogo…" />
      </ShellSurface>
      {pinOverlay}
    </View>
  );
  if (ctx === null) return (
    <View style={{ flex: 1 }}>
      <ShellSurface inert={pinLocked}>
        <View style={{ flex: 1, backgroundColor: '#FFF9EF', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Text accessibilityRole="alert" style={{ marginBottom: 16 }}>No se pudo abrir el catálogo.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Reintentar"
            style={{ backgroundColor: '#153253', minHeight: 48, borderRadius: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => {
              void (async () => {
                try { await api.reread(); } catch {}
                setRetry(n => n + 1);
                if (session?.linkedCode) {
                  try { await api.sync(); } catch {}
                }
              })();
            }}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Reintentar</Text>
          </Pressable>
        </View>
      </ShellSurface>
      {pinOverlay}
    </View>
  );
  if (!session || !port || !photos) return null;

  const canWritePermission = (permission: Permission | null): boolean => {
    const now = sessionNowRef.current;
    if (!now) return false;
    return canWriteAccount117(now.linkedCode, accountRef.current, permission);
  };
  const blockedByLock = (): boolean => phaseRef.current === 'bloqueada' || phaseRef.current === 'frase' || pinLockedRef.current;
  const writeGuard = (): WriteGuard117 => ({
    start: {
      store: port.deps.store,
      engine: port.deps.engine,
      author: port.deps.author,
      dataScope: session.dataScope,
    },
    current: () => {
      const now = sessionNowRef.current;
      return now ? { store: now.store, engine: now.engine, author: now.author, dataScope: now.dataScope } : null;
    },
    can: canWritePermission,
    blocked: blockedByLock,
  });

  const home = (): void => {
    pendingNoticeIdRef.current = null;
    noticesReturnRef.current = null;
    setAgenda(null);
    setClients(null);
    setTools(null);
    setQuoteNotice(null);
    setListOnOpen(false);
  };

  const openAgenda = (id?: string, fromNotice = false): void => {
    if (!fromNotice) {
      pendingNoticeIdRef.current = null;
      noticesReturnRef.current = null;
    }
    setEditing(false);
    setPreset(null);
    setClients(null);
    setTools(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setAgenda(id === undefined
      ? { session, workshop, ...(fromNotice ? { fromNotice: true } : {}) }
      : { session, workshop, initialId: id, ...(fromNotice ? { fromNotice: true } : {}) });
  };

  const openClients = (): void => {
    pendingNoticeIdRef.current = null;
    noticesReturnRef.current = null;
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setTools(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setClients({ session, workshop });
  };

  const openTools = (
    page: ToolsPage117,
    from: ToolsPage117 = 'more',
    focusStock = 0,
    focusMore: MoreFocus117 | null = null,
    noticeReturnId?: string,
    alertsOnly = false,
    initialPersonUid?: string,
    reviewTarget?: { orderId?: string; paymentId?: string },
  ): void => {
    if (!noticeReturnId) {
      pendingNoticeIdRef.current = null;
      noticesReturnRef.current = null;
    }
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setClients(null);
    setQuoteNotice(null);
    if (focusMore) moreFocusToken.current += 1;
    setTools({
      session,
      workshop,
      page,
      from,
      ...(focusStock > 0 ? { stockFocusToken: focusStock } : {}),
      ...(focusMore ? { moreFocus: { target: focusMore, token: moreFocusToken.current } } : {}),
      ...(noticeReturnId ? { noticeReturnId } : {}),
      ...(reviewTarget ? { reviewTarget } : {}),
      ...(initialPersonUid !== undefined ? { initialPersonUid } : {}),
      ...(alertsOnly ? { alertsOnly: true } : {}),
    });
    setListOnOpen(false);
  };

  /** Vuelve a Avisos desde un destino abierto en una fila, con el foco en ese aviso. Conserva el origen de Avisos. */
  const returnToNotices = (): void => {
    const id = pendingNoticeIdRef.current;
    pendingNoticeIdRef.current = null;
    noticesFocusToken.current += 1;
    setNoticesFocus({ id, token: noticesFocusToken.current });
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setClients(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setTools({ session, workshop, page: 'notices', from: 'more' });
  };

  /** La campana abre Avisos; si ya se estaba en un destino abierto desde Avisos, regresa a él. */
  const openNoticesFromBell = (): void => {
    if (Platform.OS !== 'web') {
      openTools('dates', 'more', 0, null, undefined, true);
      return;
    }
    if (tools?.page === 'notices') return;
    if (noticesReturnRef.current && pendingNoticeIdRef.current) {
      returnToNotices();
      return;
    }
    pendingNoticeIdRef.current = null;
    noticesReturnRef.current = {
      kind: 'frame', agenda, clients, tools, listOnOpen: false, editing, preset,
    };
    noticesFocusToken.current += 1;
    setNoticesFocus({ id: null, token: noticesFocusToken.current });
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setClients(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setTools({ session, workshop, page: 'notices', from: 'more' });
  };

  /** La fila «Avisos» de Más: al salir de la bandeja el foco vuelve a esa fila. */
  const openNoticesFromMoreRow = (): void => {
    if (Platform.OS !== 'web') {
      openTools('dates', 'more', 0, null, undefined, true);
      return;
    }
    if (tools?.page === 'notices') return;
    pendingNoticeIdRef.current = null;
    noticesReturnRef.current = { kind: 'more-row' };
    noticesFocusToken.current += 1;
    setNoticesFocus({ id: null, token: noticesFocusToken.current });
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setClients(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    setTools({ session, workshop, page: 'notices', from: 'more' });
  };

  /** «Volver» de Avisos: restaura la pantalla de origen y devuelve el foco a la campana o a la fila de Más. */
  const closeNotices = (): void => {
    const origin = noticesReturnRef.current;
    noticesReturnRef.current = null;
    pendingNoticeIdRef.current = null;
    if (origin?.kind === 'frame') {
      setEditing(origin.editing);
      setPreset(origin.preset);
      setAgenda(origin.agenda);
      setClients(origin.clients);
      setTools(origin.tools);
      setQuoteNotice(null);
      setListOnOpen(origin.listOnOpen);
      shellFocusToken.current += 1;
      setShellFocus({ target: 'bell', token: shellFocusToken.current });
      return;
    }
    if (origin?.kind === 'more-row') {
      setEditing(false);
      setPreset(null);
      setAgenda(null);
      setClients(null);
      setQuoteNotice(null);
      setListOnOpen(false);
      moreFocusToken.current += 1;
      setTools({
        session,
        workshop,
        page: 'more',
        from: 'more',
        moreFocus: { target: 'alerts', token: moreFocusToken.current },
      });
      shellFocusToken.current += 1;
      setShellFocus({ target: 'more-alerts', token: shellFocusToken.current });
      return;
    }
    setEditing(false);
    setPreset(null);
    setAgenda(null);
    setClients(null);
    setTools(null);
    setQuoteNotice(null);
    setListOnOpen(false);
    shellFocusToken.current += 1;
    setShellFocus({ target: 'bell', token: shellFocusToken.current });
  };

  /** Abre el destino real de una fila; el aviso queda recordado para el foco al regresar. */
  const openNoticeDestination = (notice: WorkshopNotice117): void => {
    if (!session || !port.current(ctx) || !canStart.current) return;
    if (!visibleNotices.some((entry) => entry.id === notice.id && entry.version === notice.version)) return;
    const unavailable = (message: string): void => { setNotice(message); };
    const target = notice.target;
    if (target.kind === 'order') {
      if (!noticeRights.pedidos) return;
      if (!(api.orderData?.orders ?? []).some((order) => order.id === target.orderId)) {
        unavailable('Este pedido ya no está disponible.');
        return;
      }
      pendingNoticeIdRef.current = notice.id;
      openAgenda(target.orderId, true);
      return;
    }
    if (target.kind === 'review') {
      if (!noticeRights.pedidos) return;
      pendingNoticeIdRef.current = notice.id;
      const reviewTarget = target.orderId || target.paymentId
        ? {
            ...(target.orderId ? { orderId: target.orderId } : {}),
            ...(target.paymentId ? { paymentId: target.paymentId } : {}),
          }
        : undefined;
      openTools('review', 'more', 0, 'review', notice.id, false, undefined, reviewTarget);
      return;
    }
    if (target.kind === 'dates') {
      if (!noticeRights.dates || !noticeRights.admin) return;
      pendingNoticeIdRef.current = notice.id;
      openTools('dates', 'more', 0, null, notice.id);
      return;
    }
    if (target.kind === 'people') {
      if (!noticeRights.people || !noticeRights.admin) return;
      if (target.uid !== undefined && api.people !== null && !api.people.some((person) => person.uid === target.uid)) {
        unavailable('Esta solicitud ya no está disponible.');
        return;
      }
      pendingNoticeIdRef.current = notice.id;
      openTools('people', 'more', 0, null, notice.id, false, target.uid);
      return;
    }
    if (target.kind === 'quotes') {
      const quoteId = target.quoteId;
      if (!quoteId) {
        unavailable('Esta cotización ya no está disponible.');
        return;
      }
      const action = notice.kind === 'falta-apartar' ? 'book' : 'draft';
      if (action === 'book' && !noticeRights.pedidos) return;
      const rawFields = rawNoticeQuoteFields?.get(quoteId);
      const rawQuote = rawFields !== undefined
        ? noticeQuoteCandidate117(quoteId, rawFields, {
            workshop,
            sessionKey: ctx?.data.sessionKey ?? '',
            ...(session?.author ? { author: session.author } : {}),
          })
        : null;
      const quote = rawQuote ?? (api.quoteData?.quotes ?? []).find((entry) => entry.id === quoteId);
      if (!quote || quote.status === 'cancelada' || quote.status === 'rechazada') {
        unavailable('Esta cotización ya no está disponible.');
        return;
      }
      if (action === 'draft' && quote.status !== 'borrador') {
        unavailable('Este borrador ya no está disponible.');
        return;
      }
      if (action === 'book') {
        if (quote.status !== 'aceptada') {
          unavailable('Esta cotización ya no está lista para apartar.');
          return;
        }
        if ((api.orderData?.orders ?? []).some((order) => order.quoteId === quoteId)) {
          unavailable('Este pedido ya fue apartado.');
          return;
        }
      }
      pendingNoticeIdRef.current = notice.id;
      quoteNoticeToken.current += 1;
      setEditing(false);
      setPreset(null);
      setAgenda(null);
      setClients(null);
      setTools(null);
      setListOnOpen(false);
      setQuoteNotice({ quoteId, action, token: quoteNoticeToken.current });
      return;
    }
    if (!noticeRights.pedidos) return;
    pendingNoticeIdRef.current = notice.id;
    openAgenda(undefined, true);
  };

  const isCurrent = (): boolean => port.current(ctx) && canStart.current;

  const datesWrite = async <T,>(work: (deps: CatalogDeps, live: () => boolean) => Promise<T>): Promise<T | null> => {
    // datesChange117 deja pasar el rechazo del calendario (tope, lista llena, pregunta caducada) mientras la
    // escritura sigue viva, para que Fechas muestre su texto en vez del error genérico (#572).
    return await datesChange117(api, writeGuard(), work, 'catalogo');
  };

  const ordersCurrent = (): boolean => writeLive117(writeGuard(), null);

  const mutateOrders = async <T,>(
    permission: Permission | null,
    work: (deps: Port117['deps'], live: () => boolean) => Promise<T>,
    guard: WriteGuard117 = writeGuard(),
  ): Promise<T | null> => {
    return await writeChange117(api, guard, permission, work);
  };

  const presentationBinMetaEntries = (): PresentationBinMeta117[] => {
    const current = presentationBinMetaRef.current;
    if (current.session !== session || current.scope !== presentationBinScope) {
      current.session = session;
      current.scope = presentationBinScope;
      current.entries = [];
    }
    return current.entries;
  };
  const presentationBinLocal = session.linkedCode === null;
  const lastPullSource = api as unknown as {
    lastPullAt?: string | null;
    lastPull?: { getSnapshot?: () => string | null };
  };
  const presentationBinLastPullAt =
    lastPullSource.lastPullAt
    ?? (typeof lastPullSource.lastPull?.getSnapshot === 'function' ? lastPullSource.lastPull.getSnapshot() : null);
  const presentationBinSnapshot = JSON.stringify([
    api.report ?? null,
    api.pending,
    presentationBinLastPullAt,
    api.conflicts,
    api.failed,
    presentationBinLocal,
    presentationBinLocal ? session.author : account?.uid ?? null,
  ]);
  const presentationBinAccess: MaterialPresentationBinAccess117 | null =
    presentationBinScope === null
      ? null
      : {
          can: true,
          scope: presentationBinScope,
          local: presentationBinLocal,
          snapshot: presentationBinSnapshot,
          port: {
            change: async request => {
              const guard = writeGuard();
              const assertLive = (): void => {
                if (!writeLive117(guard, 'catalogo') || presentationBinScopeRef.current !== presentationBinScope) {
                  throw new Error('No autorizado');
                }
              };
              assertLive();
              const result = await mutateOrders(
                'catalogo',
                (deps, live) => changePresentationBin117(deps, () => live(), request),
                guard,
              );
              if (result === null) throw new Error('No se pudo actualizar la presentación.');
              assertLive();
              if (result.opId !== null) {
                const entries = presentationBinMetaEntries();
                entries.push({
                  opId: result.opId,
                  materialId: request.materialId,
                  presentationId: request.presentationId,
                  action: request.action,
                  fingerprint: result.fingerprint,
                });
                if (entries.length > 64) entries.splice(0, entries.length - 64);
              }
              return result;
            },
            read: async (query: MaterialPresentationBinRead117): Promise<MaterialPresentationBinReadResult117> => {
              const guard = writeGuard();
              const assertLive = (): void => {
                if (!writeLive117(guard, 'catalogo') || presentationBinScopeRef.current !== presentationBinScope) {
                  throw new Error('No autorizado');
                }
              };
              assertLive();
              const store = session.store;
              const materialId = query.materialId;
              const [record, pending, failed, conflicts] = await Promise.all([
                store.getRecord('material', materialId),
                store.listPending(),
                store.listFailed(),
                store.listConflicts(),
              ]);
              assertLive();
              const entries = presentationBinMetaEntries();
              const metaFor = (opId: string): PresentationBinMeta117 | undefined =>
                entries.find((entry) => entry.opId === opId && entry.materialId === materialId);
              const canonicalRecord = canonicalMaterialPresentationBin117(record, materialId, presentationBinLocal);
              const canonical = canonicalRecord?.canonical;
              const pendingReply = (opId: string, allowQueryFields: boolean): MaterialPresentationBinReadResult117 => {
                const meta = metaFor(opId);
                const presentationId = meta?.presentationId ?? (allowQueryFields ? query.presentationId : undefined);
                const action = meta?.action ?? (allowQueryFields ? query.action : undefined);
                const fingerprint = meta?.fingerprint ?? (allowQueryFields ? query.fingerprint : undefined);
                return {
                  status: 'pending',
                  opId,
                  ...(presentationId !== undefined ? { presentationId } : {}),
                  ...(action !== undefined ? { action } : {}),
                  ...(fingerprint !== undefined ? { fingerprint } : {}),
                };
              };
              if (query.opId === undefined) {
                const pendingForMaterial = pending.filter(({ op }) =>
                  op.entity === 'material' &&
                  op.entityId === materialId &&
                  op.fields?.presentations !== undefined
                );
                if (pendingForMaterial.length > 0) {
                  const newestFirst = [...pendingForMaterial].sort((a, b) => b.localSeq - a.localSeq);
                  const matchesQuery = (meta: PresentationBinMeta117): boolean =>
                    (query.presentationId === undefined || meta.presentationId === query.presentationId) &&
                    (query.action === undefined || meta.action === query.action) &&
                    (query.fingerprint === undefined || meta.fingerprint === query.fingerprint);
                  const preferred = newestFirst.find(({ op }) => {
                    const meta = metaFor(op.opId);
                    return meta !== undefined && matchesQuery(meta);
                  }) ?? newestFirst[0];
                  if (!preferred) return { status: 'none', ...(canonical ? { canonical } : {}) };
                  return pendingReply(preferred.op.opId, false);
                }
                return { status: 'none', ...(canonical ? { canonical } : {}) };
              }
              const opId = query.opId;
              if (pending.some(({ op }) => op.opId === opId)) return pendingReply(opId, true);
              const failure = failed.find(({ op }) => op.opId === opId);
              if (failure) {
                return {
                  status: 'rejected',
                  opId,
                  reason: failure.reason,
                  ...(canonical ? { canonical } : {}),
                };
              }
              if (conflicts.some((entry) => entry.opId === opId)) {
                return {
                  status: 'rejected',
                  opId,
                  reason: 'conflict',
                  ...(canonical ? { canonical } : {}),
                };
              }
              const meta = metaFor(opId);
              const presentationId = query.presentationId ?? meta?.presentationId;
              const action = query.action ?? meta?.action;
              const fingerprint = query.fingerprint ?? meta?.fingerprint;
              if (!record || record.deleted) return { status: 'rejected', opId, reason: 'gone' };
              if (!canonicalRecord) return { status: 'rejected', opId, reason: 'discarded' };
              const target = presentationBinTarget117(canonicalRecord.list, presentationId);
              if (presentationId !== undefined && target === null) {
                return { status: 'rejected', opId, reason: 'gone', canonical: canonicalRecord.canonical };
              }
              if (!presentationBinConfirms117(canonicalRecord, presentationId, action, fingerprint)) {
                return { status: 'rejected', opId, reason: 'discarded', canonical: canonicalRecord.canonical };
              }
              const attributed = record.lastOpId == null || record.lastOpId === opId;
              return {
                status: 'confirmed',
                ...(attributed ? { opId } : {}),
                canonical: canonicalRecord.canonical,
              };
            },
          },
        };

  const encolarLote117 = async (list: ListaTaller117, writes: readonly EscrituraLote117[]): Promise<EscrituraLote117[]> => {
    // TODO(#555): el lote cuenta lo encolado en local, no lo que confirma el servidor, y hace un api.change por registro.
    const entity = list === 'models' ? 'model' : list === 'stock' ? 'material' : 'client';
    const encoladas: EscrituraLote117[] = [];
    for (const write of writes) {
      // Permiso por familia (#574): modelos y materiales son catálogo; clientas no piden permiso extra.
      const saved = await mutateOrders(entity === 'client' ? null : 'catalogo', async (deps) => {
        await deps.engine.update(entity, write.id, write.fields);
        return true;
      });
      if (saved === true) encoladas.push(write);
    }
    return encoladas;
  };

  const onBatchList117 = async (list: ListaTaller117): Promise<ResultadoLote117> => {
    const records = registrosLista117(await session.store.listRecords(), list);
    if (hold555) return { ok: false, remaining: records.length, message: PAUSA555 };
    const at = new Date().toISOString();
    const batchId = createBinBatch117();
    const plan = crearBorradoLote117(records, batchId, at);
    const encoladas = await encolarLote117(list, plan.escrituras);
    if (encoladas.length > 0) {
      const nextMeta = guardarLoteMeta117(settingsMetaRef.current, list, { ...plan.lote, rows: encoladas.length });
      settingsMetaRef.current = nextMeta;
      await session.store.setMeta({ [SETTINGS_LOTES_KEY117]: JSON.stringify(nextMeta) });
    }
    const remaining = quedaronTrasEncolar117(records, encoladas);
    await readSettingsState(session).catch(() => undefined);
    return {
      ok: encoladas.length > 0 && remaining === 0,
      remaining,
      ...(encoladas.length === 0 ? { message: 'No se pudo mover la lista.' } : {}),
    };
  };

  const onRecoverList117 = async (list: ListaTaller117): Promise<ResultadoLote117> => {
    const records = registrosLista117(await session.store.listRecords(), list);
    const lote = loteMeta117(settingsMetaRef.current, list);
    const plan = crearRecuperacionLote117(records, lote);
    if (hold555) return { ok: false, recovered: 0, remaining: plan.escrituras.length };
    const encoladas = await encolarLote117(list, plan.escrituras);
    const remaining = plan.escrituras.length - encoladas.length;
    await readSettingsState(session).catch(() => undefined);
    return { ok: remaining === 0, recovered: encoladas.length, remaining };
  };

  const allClients = api.quoteData?.clients ?? [];
  // #555: a client in the bin leaves Clientes and the pickers of Cotizar and Apartar; orders and quotes still name her.
  const directoryClients = allClients.filter((client) => client.binnedAt117 === undefined);
  const isAdmin = !session.linkedCode || account?.role === 'admin';
  const restoreStateForBin555 = async (track: RestoreTrack555): Promise<RestoreState555> => {
    const guard = writeGuard();
    if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
    const store = session.store;
    const [records, pending, failed, conflicts] = await Promise.all([
      store.listRecords(), store.listPending(), store.listFailed(), store.listConflicts(),
    ]);
    if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
    return restoreState555(records, pending, failed, conflicts, { ...track, local: !session.linkedCode });
  };
  // La pausa bloquea las escrituras dentro del puerto, pero no omite `bin`: omitirlo reabriría borrados físicos obsoletos.
  const binPort = (permission: Permission | null): BinPort555 => ({
    move: async (entity, id) => {
      if (hold555) throw new Error(PAUSA555);
      const opId = await mutateOrders(permission, (deps, live) => moveToBin555(deps, live, entity, id));
      if (opId === null) throw new Error('No se pudo mover a la papelera. Revisa tus permisos.');
      return opId;
    },
    undo: async (entity, id, moveOpId) => {
      if (hold555) throw new Error(PAUSA555);
      const result = await mutateOrders(permission, (deps, live) => restoreFromBin555(deps, live, entity, id, moveOpId));
      if (result === null) throw new Error('No se pudo deshacer. Sigue en la papelera.');
      // On a phone without an account the local write is the only truth: it is already restored, not waiting for a server.
      if (result.status === 'pending' && !session.linkedCode) return { status: 'restored' as const };
      return result;
    },
    restoreState: restoreStateForBin555,
    tracker: { scope: binScopeKey ?? '', state: binTracker.state, update: binTracker.update, transact: binTracker.transact },
    // M3 and m4: the active bouquets that lose their price while this supply is in the bin (not its alternatives).
    affected: (entity, id) => entity === 'material' ? bouquetsLosingPrice555(api.catalog?.models ?? [], id) : [],
    admin: isAdmin,
  });
  const binScreen: BinScreenPort555 = {
    load: async () => {
      const guard = writeGuard();
      if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
      const records = await port.deps.store.listRecords();
      if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
      return readBin555(records);
    },
    admin: isAdmin,
    restore: async (entry) => {
      if (hold555) throw new Error(PAUSA555);
      if (entry.kind === 'order') throw new Error('Un pedido se reactiva.');
      const kind = entry.kind;
      const presentation = isPresentationBinEntry555(entry) || (kind as string) === 'presentation';
      const result = presentation
        ? await mutateOrders('catalogo', (deps, live) => restorePresentationEntry555(deps, live, entry))
        : await mutateOrders(kind === 'client' ? null : 'catalogo', (deps, live) => restoreFromBin555(deps, live, kind, entry.id));
      if (result === null) throw new Error('No se pudo recuperar. Revisa tu conexión y tus permisos.');
      // On a phone without an account the local write is the only truth: it is already recovered, not waiting for a server.
      if (result.status === 'pending' && !session.linkedCode) return { status: 'restored' };
      return result;
    },
    restoreState: restoreStateForBin555,
    reactivate: async (entry) => {
      if (hold555) throw new Error(PAUSA555);
      const result = await mutateOrders('pedidos', (deps, live) => reactivateOrder555(deps, live, entry));
      if (result === null) throw new Error('No se pudo reactivar el pedido.');
      // On a phone without an account the local write is the only truth: it is already reactivated, not waiting for a server.
      if (result.status === 'pending' && !session.linkedCode) return { status: 'reactivated' as const, returnsTo: result.returnsTo };
      return result;
    },
    reactivateState: async (track) => {
      const guard = writeGuard();
      if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
      const store = session.store;
      const [records, pending, failed, conflicts] = await Promise.all([
        store.listRecords(), store.listPending(), store.listFailed(), store.listConflicts(),
      ]);
      if (!writeLive117(guard, null)) throw new Error('La sesión cambió.');
      return reactivateState555(records, pending, failed, conflicts, { ...track, local: !session.linkedCode });
    },
  };
  const people: ClientPort117 | null = session ? {
    clients: directoryClients,
    bin: binPort(null),
    models: catalog117(ctx.data.bouquets, ctx.data.supplies, ctx.data.factors, ctx.data.season, { kind: 'all' }, '').cards.flatMap(c => {
      if (c.review || c.minimumCents === null) return [];
      const bouquet = ctx.data.bouquets.find(b => b.id === c.id);
      if (bouquet === undefined) return [];
      return [{ id: bouquet.id, sizeId: c.sizeId ?? null, name: bouquet.name, price: c.minimumCents }];
    }),
    quotes: api.quoteData?.quotes ?? [],
    paired: () => listDrafts117(port, ctx),
    orders: api.orderData?.orders ?? [],
    current: () => writeLive117(writeGuard(), null),
    save: async (id, input, base) => {
      const guard = writeGuard();
      const result = await mutateOrders(null, (deps, live) => saveClient(deps, id, input, base, live), guard);
      if (result === null) throw new Error('No se pudo guardar el cliente.');
      return result;
    },
  } : null;

  const recorder = account === null ? 'Tú' : (account.name ?? '').trim() || 'Tú';
  const bouquetPort: BouquetPort117 = {
    models: (api.catalog?.models ?? []).filter((model) => model.binnedAt117 === undefined),
    items: api.catalog?.materials ?? [],
    data: { ...ctx.data, photos: bouquetPhotos },
    ...(canEdit ? { bin: binPort('catalogo') } : {}),
    photos,
    canEdit,
    leaveRef,
    newId: Crypto.randomUUID,
    save: async (base, input) => {
      const guard = writeGuard();
      if (!writeLive117(guard, 'catalogo')) throw new Error('No autorizado');
      const prepared = photos.prepare(input.photoKey ? [input.photoKey] : []);
      let quoteUsesSize = false;
      const id = await mutateOrders('catalogo', async (deps, live) => {
        try {
          return await saveBouquet117(deps, () => live(), base, input, prepared);
        } catch (error) {
          if (error instanceof Error && error.message === 'Hay una cotización que usa este tamaño. Consérvalo en el ramo.') quoteUsesSize = true;
          return null;
        }
      }, guard);
      if (id === null && quoteUsesSize) throw new Error('Hay una cotización que usa este tamaño. Consérvalo en el ramo.');
      if (id === null) throw new Error('No se pudo guardar');
      return id;
    },
    favorite: async base => {
      const guard = writeGuard();
      if (!writeLive117(guard, 'catalogo')) throw new Error('No autorizado');
      const ok = await mutateOrders('catalogo', async (deps, live) => {
        await favorite117(deps, () => live(), base);
        return true;
      }, guard);
      if (ok === null) throw new Error('No se pudo marcar');
    },
  };
  const receivers = account === null
    ? [recorder]
    : Array.from(new Set([
        recorder,
        ...(api.people ?? [])
          .filter((person) => person.status === 'activa')
          .map((person) => (person.name ?? '').trim())
          .filter((name) => name.length > 0),
      ]));

  const agendaOn = agenda !== null && agenda.session === session && agenda.workshop === workshop && Platform.OS === 'web' && api.phase === 'lista' && !api.viewStale && photos !== undefined;

  const clientsOn = clients !== null && clients.session === session && clients.workshop === workshop && Platform.OS === 'web' && api.phase === 'lista' && !api.viewStale && photos !== undefined;

  const toolsOn = tools !== null && tools.session === session && tools.workshop === workshop
    && (Platform.OS === 'web' || tools.page === 'dates') && api.phase === 'lista' && !api.viewStale;

  const presetClient = preset !== null && preset.session === session && preset.workshop === workshop && isCurrent() && directoryClients.some(c => c.id === preset.id) ? preset.id : undefined;

  const screenScopeKey = `${workshop}\u0002${ctx.data.sessionKey}`;

  const orderBaseProps: OrdersProps117 = {
    port,
    ctx,
    photos,
    current: ordersCurrent,
    mutate: work => mutateOrders('pedidos', work),
    canWrite: canWritePermission,
    home,
    snapshot: JSON.stringify([api.orderData?.orders.map((o) => [o.id, o.fields, o.pending]), api.orderData?.payments, api.conflicts, api.failed]),
    recorder,
    receivers,
    dismissConflict: (opId) => api.dismissConflict(opId, session.dataScope),
  };

  const ordersProps: OrdersProps117 | null = agendaOn && agenda ? {
    ...orderBaseProps,
    ...(agenda.fromNotice ? { home: returnToNotices, onNoticeBack: returnToNotices } : {}),
    ...(agenda.initialId !== undefined ? { initialId: agenda.initialId } : {}),
  } : null;

  // Si la pausa se activa con la ruta de Papelera ya abierta, se muestra Más sin perder el lector ni el tracker.
  const toolsPage: ToolsPage117 | undefined = tools && hold555 && tools.page === 'bin' ? 'more' : tools?.page;
  const reviewOrdersProps: OrdersProps117 | null = toolsOn && tools?.page === 'review' ? {
    ...orderBaseProps,
    reviewInbox: true,
    ...(tools?.reviewTarget ? { reviewTarget: tools.reviewTarget } : {}),
    onReviewBack: () => tools?.noticeReturnId ? returnToNotices() : openTools('more', 'more', 0, 'review'),
  } : null;

  return (
    <View style={{ flex: 1 }}>
      <ShellSurface inert={pinLocked}>
      {toolsOn && tools !== null ? (
        <WorkshopFrame117
          current="more"
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={noticesCount}
          late={lateCount}
          onOpen={target => {
            if (toolsPage === 'catalog' && leaveRef.current) {
              leaveRef.current();
              return;
            }
            if (target === 'home') home();
            else if (target === 'agenda') openAgenda();
            else if (target === 'clients') openClients();
            else if (target === 'more') openTools('more');
            else if ((target as string) === 'dates') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openTools('dates');
            } else if ((target as string) === 'alerts') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openNoticesFromBell();
            } else setNotice(UNAVAILABLE117);
          }}
          night={night}
          reducedMotion={reducedMotion}
          textScale={textScale}
        >
          {toolsPage === 'review' ? (
            reviewOrdersProps !== null ? <Orders117 key={`${screenScopeKey}|review`} {...reviewOrdersProps} /> : null
          ) : toolsPage === 'more' ? (
            <View testID="more-host" style={{ flex: 1 }}>
            <More117
              night={night}
              textScale={textScale}
              installed={(require('../../app.json') as { expo: { version: string } }).expo.version}
              access={{
                admin: account?.role === 'admin',
                canEditCatalog: canEdit,
                hasBin: !hold555,
                pending: account?.role === 'admin' ? account?.pending ?? 0 : 0,
                accountName: account?.name ?? null,
              }}
              onOpen={target => {
                if (target === 'season') openTools('season');
                else if (target === 'supply') openTools('purchases');
                else if (target === 'stock') openTools('stock');
                else if (target === 'catalog') openTools('catalog');
                else if (target === 'preferences') openTools('preferences');
                else if ((target as string) === 'dates') openTools('dates');
                else if ((target as string) === 'alerts') openNoticesFromMoreRow();
                else if (target === 'workshopSettings') openTools('workshopSettings');
                else if (target === 'people') openTools('people');
                else if (target === 'rules') openTools('rules');
                else if (target === 'bin') { if (!hold555) openTools('bin'); }
                else if (target === 'review') openTools('review');
                else if (target === 'quotes') {
                  home();
                  setListOnOpen(true);
                } else setNotice(UNAVAILABLE117);
              }}
            />
            </View>
          ) : toolsPage === 'notices' && Platform.OS === 'web' ? (
            <Notices117
              key={`${screenScopeKey}|notices|${noticeAccountKey}`}
              notices={visibleNotices}
              hiddenCount={noticesDismissals.hiddenCount}
              lastDismissed={noticesDismissals.lastDismissed}
              onDismiss={noticesDismissals.dismiss}
              onUndo={noticesDismissals.undo}
              onRecover={noticesDismissals.recover}
              onOpen={openNoticeDestination}
              onAgenda={() => openAgenda()}
              onBack={closeNotices}
              focusNoticeId={noticesFocus.id}
              focusToken={noticesFocus.token}
            />
          ) : toolsPage === 'workshopSettings' ? (
            <WorkshopSettings117
              admin={account?.role === 'admin'}
              canCatalog={canEdit}
              back={() => openTools('more')}
              focusStockSignal={tools.stockFocusToken ?? 0}
              appearance={aparienciaDesdePrefs117(applied.prefs.appearance)}
              onAppearance={value => {
                // Mismo almacén que Preferencias (#548): el shell repinta toda la web al momento.
                savePrefs117({ ...loadPrefs117(), appearance: aparienciaAPrefs117(value) });
              }}
              allowGuest={entryPolicy117(
                process.env.EXPO_PUBLIC_WORKSHOP_ID,
                process.env.EXPO_PUBLIC_ENTRY_WORKSHOP,
                process.env.EXPO_PUBLIC_GUEST_WORKSHOP,
              )?.allowGuest === true}
              guestAccess={settingsState.guestAccess}
              onGuestAccess={on => {
                setSettingsState(previous => ({ ...previous, guestAccess: on }));
                writeGuestPreference117(on);
              }}
              lists={settingsState.counts}
              lastLists={settingsState.copies}
              onBatch={onBatchList117}
              onRecoverBatch={onRecoverList117}
              shelfMode={settingsState.shelfMode}
              onShelfMode={async mode => {
                const result = await mutateOrders('catalogo', async (deps, live) => {
                  const base = await loadPurchases117(deps, () => live());
                  await savePurchases117(deps, () => live(), base, { kind: 'mode', mode });
                  return { ok: true };
                });
                await readSettingsState(session).catch(() => undefined);
                return result ?? { ok: false, message: 'No se pudo guardar el cambio. Inténtalo de nuevo.' };
              }}
              onStock={() => {
                stockFocusToken.current += 1;
                openTools('purchases', 'workshopSettings', stockFocusToken.current);
              }}
              onRules={() => openTools('rules', 'workshopSettings')}
              onPreferences={() => openTools('preferences', 'workshopSettings')}
            />
          ) : toolsPage === 'people' ? (
            <People117
              admin={account?.role === 'admin'}
              account={api.account ? { uid: api.account.uid, name: api.account.name } : null}
              people={api.people}
              busy={api.busy}
              message={api.message}
              initialUid={tools.initialPersonUid}
              back={() => tools?.noticeReturnId ? returnToNotices() : openTools('more')}
              {...(tools.noticeReturnId ? { onNoticeBack: returnToNotices } : {})}
              // TODO(#562): abrir «Mi cuenta» cuando exista; mientras tanto, una colaboradora vuelve a Ajustes del taller.
              onAccount={() => openTools('workshopSettings')}
              loadPeople={api.loadPeople}
              changePerson={api.changePerson}
              holdRemoval={process.env.EXPO_PUBLIC_HOLD_ACCOUNT_REMOVAL117 === 'true'}
            />
          ) : toolsPage === 'season' ? (
            <Sales117
              today={localDate(new Date())}
              snapshot={JSON.stringify([api.orderData?.orders.map((o) => [o.id, o.fields, o.pending]), api.orderData?.payments, api.conflicts, api.failed, api.orderData?.unreadable])}
              load={() => readSales117({ port: { ...port, current: () => ordersCurrent() }, ctx, current: ordersCurrent })}
              back={() => openTools('more')}
            />
          ) : toolsPage === 'dates' ? (
            <Dates117
              key={`${workshop}|${canEdit ? '1' : '0'}|${session.dataScope !== null && typeof session.dataScope !== 'object' && typeof session.dataScope !== 'function' ? String(session.dataScope) : ''}|${toolsPage}`}
              today={today117}
              canEdit={canEdit}
              load={() => {
                const guard = writeGuard();
                return loadDates547(port.deps, () => writeLive117(guard, null));
              }}
              save={async (base, next) => {
                const saved = await datesWrite((deps, live) => saveDates547(deps, live, base, next));
                if (saved === null) throw new Error('No autorizado');
                return saved;
              }}
              back={() => tools?.noticeReturnId ? returnToNotices() : openTools('more')}
              newId={Crypto.randomUUID}
              alertsOnly={tools.alertsOnly === true}
              openDates={() => openTools('dates')}
              questions={api.deliveryQuestions.filter(question =>
                question.conflict.kind === 'dates'
                || (question.conflict.kind === 'full' && (question.conflict.list === 'noDeliveryDates'
                  || question.conflict.list === 'annual' || question.conflict.list === 'peaks'
                  || question.conflict.list === 'promos' || question.conflict.list === 'dates')))}
              answer={async (id, choice) => {
                const result = await datesWrite(async (deps, live) => {
                  if (!live()) return null;
                  await answerDeliveryQuestion(deps, id, choice, localDate(new Date()));
                  return true;
                });
                if (result !== true) throw new Error('No autorizado');
              }}
            />
          ) : toolsPage === 'purchases' ? (
            <Purchases117
              key={`${workshop}|${canEdit ? '1' : '0'}|${session.dataScope !== null && typeof session.dataScope !== 'object' && typeof session.dataScope !== 'function' ? String(session.dataScope) : ''}`}
              today={localDate(new Date())}
              canEdit={canEdit}
              load={() => {
                const guard = writeGuard();
                return loadPurchases117(port.deps, () => writeLive117(guard, null));
              }}
              save={async (base, change) => {
                const guard = writeGuard();
                const next = await mutateOrders('catalogo', async (deps, live) => await savePurchases117(deps, () => live(), base, change), guard);
                if (next === null) throw new Error('No autorizado');
                return next;
              }}
              back={() => openTools(
                tools.from,
                'more',
                tools.from === 'workshopSettings' ? (tools.stockFocusToken ?? 0) : 0,
              )}
              stock={() => openTools('stock')}
              openOrder={id => openAgenda(id)}
            />
          ) : toolsPage === 'catalog' ? (
            <Bouquets117
              port={bouquetPort}
              back={() => openTools('more')}
              quote={model => { setStartRecipe(model); home(); }}
              pending={() => { home(); setListOnOpen(true); }}
              stock={() => openTools('stock')}
            />
          ) : toolsPage === 'preferences' ? (
            <Preferences117
              onBack={() => openTools(tools.from)}
              onGuide={() => setNotice(UNAVAILABLE117)}
              onLockNow={lockNow}
            />
          ) : toolsPage === 'bin' && !hold555 ? (
            <Bin555
              key={`${screenScopeKey}\u0002${binScopeKey ?? ''}`}
              port={binScreen}
              snapshot={JSON.stringify([
                api.orderData?.orders.map((o) => [o.id, o.fields.state, o.pending]),
                allClients.map((c) => [c.id, c.binnedAt117 ?? null]),
                (api.catalog?.models ?? []).map((m) => [m.id, m.binnedAt117 ?? null]),
                (api.catalog?.materials ?? []).map((m) => [m.id, m.binnedAt117 ?? null]),
                api.conflicts, api.failed, api.pending,
              ])}
              tracker={{ scope: binScopeKey ?? '', state: binTracker.state, update: binTracker.update, transact: binTracker.transact }}
              back={() => openTools('more')}
            />
          ) : toolsPage === 'rules' ? (
            <Rules117Page
              api={api}
              port={port}
              canEdit={canEdit}
              writeGuard={writeGuard}
              onBack={() => openTools(tools.from)}
            />
          ) : (
            <Materials117
              today={localDate(new Date())}
              season={ctx.data.season}
              items={(api.catalog?.materials ?? []).filter((item) => item.binnedAt117 === undefined)}
              {...(canEdit ? { bin: binPort('catalogo') } : {})}
              sheet={canEdit ? {
                load: () => {
                  const guard = writeGuard();
                  return loadSheet117(port.deps, () => writeLive117(guard, null), workshop);
                },
                save: (rows, onlyEmpty?: boolean) => {
                  const guard = writeGuard();
                  return saveSheet117(port.deps, () => writeLive117(guard, 'catalogo'), workshop, rows, onlyEmpty);
                },
                apply: async (rows, items) => {
                  const guard = writeGuard();
                  const receipt = await mutateOrders('catalogo', async (deps, live) => await applySheet117(deps, () => live(), workshop, rows, items), guard);
                  if (receipt === null) throw new Error('No autorizado');
                  return receipt;
                },
                undo: async receipt => {
                  const guard = writeGuard();
                  const ok = await mutateOrders('catalogo', async (deps, live) => {
                    await undoSheet117(deps, () => live(), workshop, receipt);
                    return true;
                  }, guard);
                  if (ok !== true) throw new Error('No autorizado');
                },
              } : null}
              merge={mergeAccess}
              presentationBin={presentationBinAccess}
              back={() => openTools(tools.from)}
              purchase={() => openTools('purchases')}
              save={async (id, input, base) => {
                const guard = writeGuard();
                if (!writeLive117(guard, 'catalogo')) throw new Error('No autorizado');
                const ok = await mutateOrders('catalogo', async (deps, live) => {
                  await saveMaterial117(deps, () => live(), id, input, base);
                  return true;
                }, guard);
                if (ok !== true) throw new Error('No se pudo guardar');
              }}
            />
          )}
        </WorkshopFrame117>
      ) : clientsOn && clients !== null && people !== null ? (
        <WorkshopFrame117
          current="clients"
          onOpen={target => {
            if (target === 'home') home();
            else if (target === 'agenda') openAgenda();
            else if (target === 'clients') setClients({ session, workshop });
            else if (target === 'more') openTools('more');
            else if ((target as string) === 'dates') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openTools('dates');
            } else if ((target as string) === 'alerts') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openNoticesFromBell();
            } else setNotice(UNAVAILABLE117);
          }}
          night={night}
          reducedMotion={reducedMotion}
          textScale={textScale}
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={noticesCount}
          late={lateCount}
        >
          <Clients117
            key={screenScopeKey}
            people={people}
            cancel={home}
            start={(id, model) => {
              if (!isCurrent() || !directoryClients.some(c => c.id === id)) {
                setNotice(UNAVAILABLE117);
                return;
              }
              setPreset({ session, workshop, id, ...(model !== undefined ? { model } : {}) });
              home();
            }}
            order={openAgenda}
          />
        </WorkshopFrame117>
      ) : ordersProps !== null && agenda !== null ? (
        <WorkshopFrame117
          current="agenda"
          onOpen={target => {
            if (target === 'home') home();
            else if (target === 'agenda') openAgenda();
            else if (target === 'clients') openClients();
            else if (target === 'more') openTools('more');
            else if ((target as string) === 'dates') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openTools('dates');
            } else if ((target as string) === 'alerts') {
              if (editing) { setNotice(UNAVAILABLE117); return; }
              openNoticesFromBell();
            } else setNotice(UNAVAILABLE117);
          }}
          night={night}
          reducedMotion={reducedMotion}
          textScale={textScale}
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={noticesCount}
          late={lateCount}
        >
          <Orders117 key={screenScopeKey + (agenda.initialId ?? '')} {...ordersProps} />
        </WorkshopFrame117>
      ) : (
        <QuoteDesk117
          key={quoteNotice !== null ? `notice-quote|${quoteNotice.token}` : 'quote-desk'}
          port={port} ctx={ctx} photos={photos} initialList={listOnOpen}
          {...(quoteNotice !== null ? {
            initialQuoteId: quoteNotice.quoteId,
            initialQuoteAction: quoteNotice.action,
            onNoticeBack: returnToNotices,
          } : {})}
          offers={offers}
          startRecipe={startRecipe} homePhotos={bouquetPhotos}
          {...(Platform.OS === 'web' ? {
            reviewFactory: reviewFactory117(api, port, ctx, {
              can: canWritePermission,
              blocked: blockedByLock,
              session: () => sessionNowRef.current,
            }, openAgenda),
            canBook117: canWritePermission('pedidos'),
            ...(people !== null ? { people } : {}),
            ...(presetClient !== undefined ? { presetClient } : {}),
            ...(presetClient !== undefined && preset?.model !== undefined ? { presetModel: preset.model } : {}),
          } : {})}
          commit={commitForSession117(api, writeGuard(), port, photos)}
          locked={api.phase !== 'lista'} night={night} reducedMotion={reducedMotion} textScale={textScale}
          accountName={session.linkedCode ? api.account?.name ?? null : null}
          alerts={noticesCount} late={lateCount}
          head={{ job: '', channel: 'Instagram', clientName: null, channels: ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] }}
          nextId={Crypto.randomUUID} onSuspend={() => {}}
          onEditing117={setEditing}
          onHandoff={h => {
            if (h.input.kind === 'navigation') {
              if (h.input.target === 'agenda') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openAgenda();
              } else if (h.input.target === 'more') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openTools('more');
              } else if (h.input.target === 'clients') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openClients();
              } else if (h.input.target === 'alerts') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openNoticesFromBell();
              } else { setNotice(UNAVAILABLE117); return; }
              // #597 · Al salir del borrador por la barra llega guardado: se avisa en la pantalla de destino.
              if (h.notice117 !== undefined) setNotice(h.notice117);
          } else if (h.input.kind === 'editor' && h.input.event.kind === 'newModel') {
            if (!canEdit || !allowedRef.current || !writeLive117(writeGuard(), 'catalogo')) { setNotice(UNAVAILABLE117); return; }
            const pair = h.state.binding?.pair;
            const scope = pair?.scope.option;
            const part = pair?.parts.find(p => p.id === scope);
            if (part) setSavePart({ ctx, part, savedName117: h.savedName117, initialName: h.state.names?.get(part.id) ?? api.catalog?.models.find(m => m.id === part.model)?.name });
            else setNotice(UNAVAILABLE117);
          } else if (h.input.kind === 'home') {
              if (h.input.action.kind === 'agenda') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openAgenda();
              } else if (h.input.action.kind === 'supply') {
                if (h.state.page === 'editor') { setNotice(UNAVAILABLE117); return; }
                openTools('stock');
              } else if (h.input.action.kind === 'favorite') {
                if (canEdit && allowedRef.current && writeLive117(writeGuard(), 'catalogo')) {
                  const id = h.input.action.id;
                  const live = api.catalog?.models.find(m => m.id === id);
                  if (live) void bouquetPort.favorite(live).catch(() => setNotice(UNAVAILABLE117));
                } else setNotice(UNAVAILABLE117);
              } else if (h.input.action.kind === 'sync' && session.linkedCode) {
                void (async () => { try { await api.sync(); } catch {} })();
              } else setNotice(UNAVAILABLE117);
            } else setNotice(UNAVAILABLE117);
          }}
        />
      )}
      {savePart !== null && canEdit && allowedRef.current && writeLive117(writeGuard(), 'catalogo') ? (
        <SaveBouquet117
          port={bouquetPort}
          part={savePart.part}
          initialName={savePart.initialName}
          close={() => setSavePart(null)}
          done={(id, name) => {
            savePart.savedName117?.(name);
            setSavePart(null);
            setSavedNotice('Nueva receta guardada en Ramos');
          }}
        />
      ) : null}
      {savedNotice ? (
        <Text style={{ padding: 8, textAlign: 'center', color: '#166534', backgroundColor: '#DCFCE7' }}>{savedNotice}</Text>
      ) : null}
      {api.viewStale && api.phase === 'lista' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="No se pudo actualizar. Reintentar"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, minHeight: 48, backgroundColor: '#153253', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}
          onPress={() => {
            void (async () => {
              try { await api.reread(); } catch {}
            })();
          }}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', textAlign: 'center' }}>No se pudo actualizar. Reintentar</Text>
        </Pressable>
      ) : null}
      {notice !== null && api.phase === 'lista' ? (
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 96, left: 0, right: 0, alignItems: 'center' }}>
          <Text accessibilityRole="alert" style={{ backgroundColor: '#153253', color: '#FFFFFF', padding: 14, borderRadius: 15, maxWidth: '92%' }}>
            {notice}
          </Text>
        </View>
      ) : null}
      </ShellSurface>
      {pinOverlay}
    </View>
  );
}
