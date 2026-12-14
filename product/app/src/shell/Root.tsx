// Root of the app: the brand fonts, the gates (another tab, secret key, phone lock) and the bottom tabs of the
// redesign (D-046). Navigation is plain state: each tab keeps its own inner view, so no router is needed.
import { useFonts } from 'expo-font';
import { randomUUID } from 'expo-crypto';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import type { ModelRecord } from '../catalog/repository';
import { reminderDestination } from '../order/notifications';
import type { OrderRecord, OrderSource } from '../order/repository';
import { listenForOrderReminder, listenForSpecialDateReminder } from '../platform/notifications';
import { resolveSpecialDateOpenTarget } from '../specialDates/notifications';
import { draftFromRecord, editDraft, openBouquetQuote, openBudgetQuote, openScratchQuote, recoverQuoteDraft, reopenScratchQuote, scratchPicks, type QuoteDraft, type QuoteRecord, type ScratchPick } from '../quote/repository';
import { passphraseProblem } from '../storage/web-crypto';
import { CatalogScreen } from '../ui/CatalogScreen';
import { ClientsScreen } from '../ui/ClientsScreen';
import { HomeScreen } from '../ui/HomeScreen';
import { isPendingQuote } from '../quote/history';
import { BackScope, TabRootBack, useBack } from '../ui/back';
import { ActionRow, ActionRows, BackBar, BottomNav, Button, Field, Loading, Notice, Screen, SideNav, sideNavWidth, Title, wideColumn, type NavItem } from '../ui/kit';
import { failedGroups } from '../ui/deviceNotices';
import { saveStatus } from '../ui/saveStatus';
import { AjustesScreen } from '../ui/AjustesScreen';
import { QuoteFlow, type SavedDraft } from '../ui/QuoteFlow';
import { BouquetPicker, QuoteHistoryScreen } from '../ui/QuoteLists';
import { BudgetScreen } from '../ui/BudgetScreen';
import { SpecialScreen } from '../ui/SpecialScreen';
import { OrderWizard } from '../ui/OrderWizard';
import { StoreSale } from '../ui/StoreSale';
import { OrdersScreen } from '../ui/OrdersScreen';
import { OrderDetail } from '../ui/OrderDetail';
import { AppLock } from '../ui/sheet';
import { fontSources } from '../ui/fontSources';
import { color, space, type } from '../ui/theme';
import { FirstRunWelcome } from './FirstRunWelcome';
import { useSession, type SessionApi } from './useSession';

type Tab = 'cotizar' | 'pedidos' | 'clientes' | 'catalogo' | 'ajustes';
const TABS: NavItem<Tab>[] = [
  { id: 'cotizar', label: 'Cotizar', icon: 'cotizar' },
  { id: 'pedidos', label: 'Pedidos', icon: 'pedidos' },
  { id: 'clientes', label: 'Clientes', icon: 'clientes' },
  { id: 'catalogo', label: 'Catálogo', icon: 'catalogo' },
  { id: 'ajustes', label: 'Ajustes', icon: 'ajustes' },
];
const READING_WIDTH = 720;
const WORDMARK = require('../../assets/brand/maca-wordmark.png') as number;

export default function Root() {
  // Web: Latin WOFF2; Android and iPhone: the full TTF files (fontSources.native.ts, #233).
  const [fontsReady, fontError] = useFonts(fontSources);
  const api = useSession();
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        {/* Every screen, the lock and the welcome included, leaves cream behind the clock: its icons are dark (P-07). */}
        <StatusBar style="dark" />
        {/* Until the fonts load (or fail), the brand splash shows; a font error falls back to the system fonts. */}
        {fontsReady || fontError ? <Gate api={api} /> : <Loading label="Abriendo MACA…" />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** #353 and 13-referentes [Global]: on a wide screen, content and tabs keep a reading width of 720 px, centered (P-36). */
function Gate({ api }: { api: SessionApi }) {
  // P-42 ronda 2: from 1024 px the column leaves 208 px on its left for the rail and its gutter (three tracks).
  const wide = wideColumn(useWindowDimensions().width, READING_WIDTH);
  return <View style={[styles.reading, wide && { alignSelf: 'flex-start', marginLeft: wide.left, width: wide.width }]}><GateBody api={api} /></View>;
}

function GateBody({ api }: { api: SessionApi }) {
  if (api.phase === 'cargando') return api.message ? <Welcome title="No se pudo abrir MACA" body={api.message} /> : <Loading label="Abriendo MACA…" />;
  if (api.phase === 'otra-pestaña') {
    return <Welcome title="MACA ya está abierta en otra pestaña" body="Para que no se mezclen los cambios, usa la otra pestaña, o ciérrala y vuelve a cargar esta." />;
  }
  const locked = api.phase === 'frase' || api.phase === 'bloqueada';
  const lockView = api.phase === 'frase' ? (
    <SecretKeyGate api={api} />
  ) : (
    <Welcome title="MACA se bloqueó" body="Pasaron unos minutos sin uso. Desbloquea con tu huella o el PIN del teléfono.">
      <Button label="Desbloquear" icon="lock" onPress={() => void api.requestUnlock()} />
    </Welcome>
  );
  // Once the store is open the screens stay mounted under the lock, hidden and out of the accessibility tree, so an
  // edit in progress survives the inactivity lock (review M2). Windows live outside that view: `AppLock` closes them.
  if (api.session && api.catalog) {
    // #137 (P-32): the first time without an account, or from Ajustes › Ayuda, the welcome comes before the tabs.
    if (!locked && !api.welcomeReady) return <Loading label="Abriendo MACA…" />;
    if (!locked && api.welcomeOpen) return <FirstRunWelcome api={api} />;
    return (
      <>
        <View style={[styles.root, locked && styles.hidden]} aria-hidden={Platform.OS !== 'web' && locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
          <AppLock locked={locked}><Shell api={api} /></AppLock>
        </View>
        {locked && lockView}
      </>
    );
  }
  if (locked) return lockView;
  return <Loading label="Cargando tu catálogo…" />;
}

/** P-42 (#348): the same tabs, at the bottom on a phone and as a rail beside the column from 1024 px. */
// On a wide screen the rail is drawn first in the shell, so the keyboard reaches it before the screen (Gemini, Question).
function TabNav({ items, active, onChange }: { items: NavItem<Tab>[]; active: Tab; onChange: (id: Tab) => void }) {
  const rail = sideNavWidth(useWindowDimensions().width);
  return rail > 0 ? null : <BottomNav items={items} active={active} onChange={onChange} />;
}

function Welcome({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <View style={styles.welcome}>
      <View style={styles.welcomeBrand}>
        <Image source={WORDMARK} style={styles.welcomeMark} resizeMode="contain" accessibilityRole="image" accessibilityLabel="MACA D'tallitos florales" />
      </View>
      <Screen>
        <Title>{title}</Title>
        <Text style={type.body}>{body}</Text>
        {children}
      </Screen>
    </View>
  );
}

function SecretKeyGate({ api }: { api: SessionApi }) {
  const [secret, setSecret] = useState('');
  const [repeat, setRepeat] = useState('');
  const [forgetting, setForgetting] = useState(false);
  const creating = api.passphraseIsNew;
  const locked = api.session !== null;
  const weakness = creating && secret !== '' ? passphraseProblem(secret) : null;
  const mismatch = creating && repeat !== '' && repeat !== secret ? 'Las dos no son iguales.' : null;
  const ready = secret !== '' && (!creating || (weakness === null && repeat === secret));

  const submit = () => {
    if (!ready || api.busy) return;
    void api.submitPassphrase(secret).then(() => {
      setSecret('');
      setRepeat('');
    });
  };

  return (
    <Welcome
      title={creating ? 'Bienvenida a MACA' : locked ? 'MACA se bloqueó' : 'Hola de nuevo'}
      body={creating
        ? 'Tu clave protege tus precios. Si la olvidas, este navegador se borra.'
        : locked
          ? 'Pasaron cinco minutos sin uso. Escribe tu clave para seguir; nada se perdió.'
          : 'Escribe tu clave secreta para abrir MACA.'}
    >
      {api.message !== '' && <Notice tone={api.message.startsWith('Se borró') ? 'info' : 'error'}>{api.message}</Notice>}
      <Field label="Tu clave secreta" value={secret} onChangeText={setSecret} secureTextEntry autoCapitalize="none" error={weakness} onSubmitEditing={creating ? undefined : submit} />
      {creating && <Field label="Escríbela otra vez" value={repeat} onChangeText={setRepeat} secureTextEntry autoCapitalize="none" error={mismatch} onSubmitEditing={submit} />}
      <Button label={api.busy ? 'Abriendo…' : creating ? 'Crear clave y entrar' : 'Abrir'} onPress={submit} disabled={!ready || api.busy} />
      {/* P-30: «Máxima seguridad» is optional, so a new key is never forced on her. */}
      {creating && <Button variant="quiet" label="Entrar sin clave" onPress={() => void api.enterWithoutKey()} disabled={api.busy} />}
      {!creating && !forgetting && <Button variant="quiet" label="Olvidé mi clave" onPress={() => setForgetting(true)} />}
      {/* #204, alternative A: the confirmation sits on the cream, ordered by its text and rows. */}
      {forgetting && (
        <View style={styles.forget}>
          <Text style={type.body}>Se borrará lo guardado en este navegador, incluidos los cambios que aún no se enviaron. Lo demás vuelve cuando entres con tu cuenta.</Text>
          <ActionRows>
            <ActionRow label="Borrar lo de este navegador" tone="danger" onPress={() => { setForgetting(false); void api.forgetPassphrase(); }} />
            <ActionRow label="Cancelar" tone="blue" onPress={() => setForgetting(false)} />
          </ActionRows>
        </View>
      )}
    </Welcome>
  );
}

function TabBack({ enabled, onBack }: { enabled: boolean; onBack: () => void }) {
  useBack(onBack, enabled);
  return null;
}

function Shell({ api }: { api: SessionApi }) {
  const [tab, setTab] = useState<Tab>('cotizar');
  // P-31 B: «Entrar con mi cuenta» in an empty Catálogo opens Ajustes › Cuenta once; the key reopens it each time.
  const [accountKey, setAccountKey] = useState(0);
  const [accountPending, setAccountPending] = useState(false);
  const [pickingBouquet, setPickingBouquet] = useState<{ clientId: string | null } | null>(null);
  const [history, setHistory] = useState(false);
  // P-37 A (#353): «Apartar un pedido» in Pedidos opens the accepted quotes and comes back to Pedidos.
  const [historyFromOrders, setHistoryFromOrders] = useState(false);
  // «Por presupuesto» (#48): the amount stays while the editor is open, so ‹ Por presupuesto finds it and its list.
  // Each bouquet picked keeps the draft it opened, so picking it again with the same amount reopens it (#49 review).
  const [budget, setBudget] = useState<{ amount: string; drafts?: Record<string, string> } | null>(null);
  // «Ramo especial» (#49): what was picked stays while the editor is open, so ‹ Ramo especial finds it. From
  // «Por presupuesto» the amount comes along and ‹ goes back to that list.
  // Once the editor saved its draft, «Seguir» reopens it instead of starting another (Orquestador, Edge review of #49).
  const [special, setSpecial] = useState<{ picks: ScratchPick[]; query: string; budgetCents: number | null; draftId?: string } | null>(null);
  // Whose data is open. When the account leaves this phone or another one enters, what was being written goes with its
  // data: every screen that holds names, phones, notes or payments is tied to it (#250, second review).
  const dataScope = api.session?.dataScope;
  const settingsScope = api.session ? (dataScope ?? 'default') : 'none';
  const [openedQuote, setOpenedQuote] = useState<{ value: QuoteDraft | QuoteRecord; dataScope: typeof dataScope } | null>(null);
  const quote = openedQuote?.dataScope === dataScope ? openedQuote?.value ?? null : null;
  const setQuote = (value: QuoteDraft | QuoteRecord | null) => setOpenedQuote(value ? { value, dataScope } : null);
  const [counterPicker, setCounterPicker] = useState(false);
  const [openedConversion, setOpenedConversion] = useState<{ source: OrderSource; orderId: string; dataScope: typeof dataScope } | null>(null);
  const conversion = openedConversion?.dataScope === dataScope ? openedConversion : null;
  const setConversion = (value: { source: OrderSource; orderId: string } | null) => setOpenedConversion(value ? { ...value, dataScope } : null);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  // «‹ Resultados» when the order was opened from the season's results (#66); otherwise the tab's name.
  const [orderBack, setOrderBack] = useState<string | null>(null);
  const [agendaKey, setAgendaKey] = useState(0);
  const [catalogKey, setCatalogKey] = useState(0);
  const catalogGuard = useRef<((onLeave?: () => void) => boolean) | null>(null);
  const onCatalogGuard = useCallback((guard: ((onLeave?: () => void) => boolean) | null) => { catalogGuard.current = guard; }, []);
  const [keepPricesScope, setKeepPricesScope] = useState<string | null>(null);
  const keepPrices = keepPricesScope !== null && keepPricesScope === settingsScope;
  useEffect(() => {
    setKeepPricesScope(null);
  }, [settingsScope]);
  const [preparedPromo, setPreparedPromo] = useState<{ key: string; name: string } | null>(null);
  const status = saveStatus({ linked: Boolean(api.session?.linkedCode), state: api.report?.state ?? null, revoked: api.report?.revoked ?? null, pending: api.pending, notices: failedGroups(api.failed).length + api.conflicts.length });
  const changeTab = (next: Tab) => {
    api.setMessage('');
    setTab(next);
  };
  const canLeaveCurrentTab = (next: Tab) => tab !== 'catalogo' || next === 'catalogo' || !catalogGuard.current
    || catalogGuard.current(() => changeTab(next));
  const begin = (model: ModelRecord, clientId: string | null = null) => {
    if (!api.catalog) return;
    try {
      const draft = openBouquetQuote(model, api.catalog.materials, api.catalog.factors, null, false, api.catalog.pricing.mode);
      setQuote(clientId ? editDraft(draft, { clientId }) : draft);
      if (clientId) setPickingBouquet(null);
      api.setMessage('');
    } catch {
      api.setMessage('No pude calcular este ramo. Revisa que tenga todas sus flores e insumos.');
    }
  };
  // The draft still open to edit, if the editor left one: a sent, discarded or deleted one is not reopened.
  const savedDraft = (id: string | undefined) => {
    const record = id ? api.quoteData?.quotes.find((item) => item.id === id) : undefined;
    return record?.status === 'borrador' ? record : undefined;
  };
  const budgetKey = (modelId: string | null, variantId: string | null, budgetCents: number | null) => `${modelId}|${variantId ?? ''}|${budgetCents}`;
  // Back from the editor: the list behind keeps the draft it opened, and «Ramo especial» shows what that draft has.
  const leaveEditor = (saved: SavedDraft | null | undefined) => {
    api.setMessage('');
    if (saved !== undefined && quote && quote.status === 'borrador') {
      if (special && quote.entry === 'cero') {
        setSpecial(saved ? { ...special, picks: scratchPicks(saved.lines), draftId: saved.id } : { ...special, draftId: undefined });
      } else if (budget && quote.entry === 'presupuesto') {
        const drafts = { ...budget.drafts };
        const key = budgetKey(quote.modelId, quote.variantId, quote.budgetCents);
        if (saved) drafts[key] = saved.id;
        else delete drafts[key];
        setBudget({ ...budget, drafts });
      }
    }
    setQuote(null);
  };
  const openQuote = (record: QuoteRecord) => {
    api.setMessage('');
    setQuote(record.status === 'borrador' ? draftFromRecord(record) : record);
  };
  const startConversion = (source: OrderSource) => {
    if (!api.ordersEnabled) return;
    api.setMessage('');
    setConversion({ source, orderId: randomUUID() });
  };
  const recoverOrder = (order: OrderRecord) => {
    if (!api.catalog) return;
    const clientId = api.quoteData?.clients.some((client) => client.id === order.clientId) ? order.clientId : null;
    try {
      setQuote(recoverQuoteDraft({ entry: order.origin === 'mostrador' ? 'mostrador' : 'modelo',
        modelId: order.modelId, variantId: typeof order.fields.variantId === 'string' ? order.fields.variantId : null, clientId, title: order.description,
        lines: order.lines, finalPriceCents: order.itemsCents }, api.catalog.factors, api.catalog.pricing.mode));
    } catch (error) {
      if (!(error instanceof PricingRangeError)) throw error;
      api.setMessage('No pude calcular este ramo. Revisa sus flores e insumos.');
    }
  };
  const [orderNotice, setOrderNotice] = useState<{ id: string; text: string } | null>(null);
  const finishOrder = (order: OrderRecord, notice?: string) => {
    setConversion(null);
    setCounterPicker(false);
    setPickingBouquet(null);
    setBudget(null);
    setSpecial(null);
    setHistory(false); setHistoryFromOrders(false);
    setQuote(null);
    setOrderNotice(notice ? { id: order.id, text: notice } : null);
    setOpenOrderId(order.id);
    setTab('pedidos');
  };
  const conflict = api.conflicts.find(({ op, current }) => op.entity === 'order' && op.kind === 'create'
    && op.entityId !== current.id && (op.entityId === openOrderId || current.id === openOrderId));
  const openOrder = api.orderData?.orders.find((item) => item.id === (conflict?.current.id ?? openOrderId));
  const innerOpen = quote !== null || pickingBouquet !== null || budget !== null || special !== null || counterPicker || conversion !== null || openOrderId !== null;
  const hideTabs = innerOpen || history;
  const rail = sideNavWidth(useWindowDimensions().width);
  const reminderReady = api.phase === 'lista' && api.orderData !== null;
  const openReminder = useRef<(ids: readonly string[]) => void>(() => {});
  openReminder.current = (ids) => {
    if (!api.orderData || !api.remindersAvailable || !api.preferences.reminders) return;
    setTab('pedidos');
    setAgendaKey((key) => key + 1);
    setOpenOrderId(reminderDestination(ids, api.orderData.orders));
    setQuote(null);
    setConversion(null);
    setCounterPicker(false);
    setPickingBouquet(null);
    setBudget(null);
    setSpecial(null);
    setHistory(false); setHistoryFromOrders(false);
  };
  useEffect(() => {
    if (reminderReady) return listenForOrderReminder((ids) => openReminder.current(ids));
  }, [reminderReady]);
  const specialDateReady = api.phase === 'lista' && api.catalog !== null;
  const openSpecialDate = useRef<(payload: { dateId?: string; name?: string }) => void>(() => {});
  openSpecialDate.current = (payload) => {
    const name = resolveSpecialDateOpenTarget(payload, api.specialDates.dates);
    if (!name) return;
    const open = () => {
      setPreparedPromo({ key: randomUUID(), name });
      setQuote(null);
      setConversion(null);
      setCounterPicker(false);
      setPickingBouquet(null);
      setBudget(null);
      setSpecial(null);
      setOpenOrderId(null);
      setHistory(false); setHistoryFromOrders(false);
      setTab('ajustes');
    };
    // A bouquet with unsaved changes asks first, like changing tabs (#168).
    if (tab === 'catalogo' && catalogGuard.current && !catalogGuard.current(open)) return;
    open();
  };
  useEffect(() => {
    if (specialDateReady) return listenForSpecialDateReminder((payload) => openSpecialDate.current(payload));
  }, [specialDateReady]);
  // The two ways of Cotizar that open their own list: «Por presupuesto» (#48) and «Ramo especial» (#49).
  const quoteWays = {
    presupuesto: () => { api.setMessage(''); setBudget({ amount: '' }); },
    especial: () => { api.setMessage(''); setSpecial({ picks: [], query: '', budgetCents: null }); },
  };
  const pricesVisible = tab === 'ajustes';
  const tabLabel = TABS.find((item) => item.id === tab)?.label ?? 'Cotizar';
  return (
    <View style={styles.root}>
      <TabRootBack tab={tab} active={api.phase === 'lista' && !hideTabs} onSelect={setTab} />
      {rail > 0 && !hideTabs && <SideNav items={TABS} active={tab} width={rail} onChange={(next) => {
        if (!canLeaveCurrentTab(next)) return;
        changeTab(next);
      }} />}
      <View style={[styles.body, hideTabs && styles.hidden]} aria-hidden={Platform.OS !== 'web' && hideTabs} importantForAccessibility={hideTabs ? 'no-hide-descendants' : 'auto'}>
        <BackScope active={!hideTabs}>
          {tab === 'cotizar' && <HomeScreen api={api} onBouquets={() => { api.setMessage(''); if (api.firstTip) api.dismissFirstTip(); setPickingBouquet({ clientId: null }); }}
            availableWays={quoteWays}
            onOpenQuote={openQuote} onHistory={() => setHistory(true)} onCatalog={() => { setCatalogKey((key) => key + 1); setTab('catalogo'); }} />}
          {tab === 'pedidos' && <OrdersScreen key={`${settingsScope}:${agendaKey}`} api={api} onSale={() => { api.setMessage(''); setCounterPicker(true); }} onOpen={(id, back) => { setOrderBack(back ?? null); setOpenOrderId(id); }} onRecover={recoverOrder} onQuote={() => setTab('cotizar')}
            onReserve={(accepted) => { if (accepted > 0) { setHistoryFromOrders(true); setHistory(true); } else setTab('cotizar'); }} />}
          {tab === 'clientes' && <ClientsScreen key={settingsScope} api={api} onOpenQuote={openQuote} onOpenOrder={setOpenOrderId}
            onNewQuote={(clientId) => { api.setMessage(''); setPickingBouquet({ clientId }); }} />}
          {tab === 'catalogo' && <CatalogScreen key={catalogKey} api={api} onQuote={begin}
            onGuardChange={onCatalogGuard} onOpenAccount={() => { api.setMessage(''); setAccountKey((count) => count + 1); setAccountPending(true); setTab('ajustes'); }} />}
          {(tab === 'ajustes' || keepPrices) && <View style={[styles.body, !pricesVisible && styles.hidden]}
            aria-hidden={Platform.OS !== 'web' && !pricesVisible} importantForAccessibility={pricesVisible ? 'auto' : 'no-hide-descendants'}>
            <BackScope active={!hideTabs && pricesVisible && api.phase === 'lista'}>
              <AjustesScreen key={`${settingsScope}:${accountKey}`} api={api} initialOpen={accountPending ? 'cuenta' : null} status={status} onOpenQuote={openQuote}
                preparedPromo={preparedPromo} onConsumePreparedPromo={() => setPreparedPromo(null)}
                active={!hideTabs && pricesVisible} onOpenPage={(page) => { setAccountPending(false); setKeepPricesScope(page === 'precios' ? settingsScope : null); }}
                onOpenOrders={() => { setOpenOrderId(null); setOrderNotice(null); setTab('pedidos'); }} />
            </BackScope>
          </View>}
        </BackScope>
      </View>
      {history && <View style={[styles.body, innerOpen && styles.hidden]} aria-hidden={Platform.OS !== 'web' && innerOpen} importantForAccessibility={innerOpen ? 'no-hide-descendants' : 'auto'}>
        <QuoteHistoryScreen key={settingsScope} api={api} active={!innerOpen} onBack={() => { setHistory(false); setHistoryFromOrders(false); }} onOpen={openQuote}
          backLabel={historyFromOrders ? 'Pedidos' : 'Cotizar'} withoutOrder={historyFromOrders}
          initialFilter={historyFromOrders ? 'aceptada' : (api.quoteData?.quotes ?? []).some(isPendingQuote) ? 'pendientes' : 'todas'} />
      </View>}
      {openOrderId ? (openOrder ? (
        <OrderDetail key={`${settingsScope}:${openOrder.id}`} api={api} order={openOrder} recovered={Boolean(conflict)}
          savedNotice={orderNotice?.id === openOrder.id ? orderNotice.text : undefined}
          backLabel={quote ? 'Cotización' : history ? 'Tus cotizaciones' : orderBack ?? tabLabel}
          onBack={() => { setOpenOrderId(null); setOrderNotice(null); setOrderBack(null); }}
          onAgenda={() => { setOpenOrderId(null); setOrderBack(null); setOrderNotice(null); setQuote(null); setHistory(false); setHistoryFromOrders(false); setPickingBouquet(null); setBudget(null); setSpecial(null); setTab('pedidos'); }} />
      ) : (
        <View style={styles.body}>
          <TabBack enabled={api.phase === 'lista'} onBack={() => setOpenOrderId(null)} />
          <BackBar label="Volver" onPress={() => setOpenOrderId(null)} />
          <Screen>
            <Notice tone="warn">El pedido ya no está disponible. Revisa tus avisos en Ajustes.</Notice>
          </Screen>
        </View>
      )) : conversion ? (
        conversion.source.kind === 'counter'
          ? <StoreSale api={api} orderId={conversion.orderId} source={conversion.source} backLabel={counterPicker ? 'Ramos' : 'Cotización'}
              onBack={() => setConversion(null)} onFinished={finishOrder} />
          : <OrderWizard api={api} orderId={conversion.orderId} source={conversion.source}
              onBack={() => setConversion(null)} onSaved={(order) => finishOrder(order, 'Pedido apartado.')} />
      ) : counterPicker ? (
        <BouquetPicker api={api} title="Venta en tienda" backLabel="Pedidos" onBack={() => setCounterPicker(false)} onPick={(model) => {
          if (!api.catalog) return;
          try {
            startConversion({ kind: 'counter', id: randomUUID(), draft: openBouquetQuote(model, api.catalog.materials, api.catalog.factors, null, false, api.catalog.pricing.mode) });
          } catch {
            api.setMessage('No pude calcular este ramo. Revisa sus flores e insumos.');
          }
        }} />
      ) : quote ? (
        <QuoteFlow key={quote.id ?? 'new'} api={api} initial={quote} backLabel={history ? 'Tus cotizaciones' : pickingBouquet ? 'Desde un ramo' : special ? 'Ramo especial' : budget ? 'Por presupuesto' : tabLabel}
          onBack={leaveEditor}
          sentBackLabel={history ? 'Tus cotizaciones' : tabLabel} onSentBack={() => { api.setMessage(''); setPickingBouquet(null); setBudget(null); setSpecial(null); setQuote(null); }}
          onConvert={(record) => { setQuote(record); startConversion({ kind: 'quote', id: record.id }); }}
          onCounter={(draft) => {
            setQuote(draft);
            startConversion({ kind: 'counter', id: randomUUID(), draft });
          }} onOrder={(id, record) => { setQuote(record); setOpenOrderId(id); }} />
      ) : pickingBouquet ? (
        <BouquetPicker api={api} backLabel={pickingBouquet.clientId ? 'Clientes' : 'Cotizar'}
          onPick={(model) => begin(model, pickingBouquet.clientId)}
          onBack={() => { api.setMessage(''); setPickingBouquet(null); }} />
      ) : special ? (
        <SpecialScreen api={api} picks={special.picks} query={special.query} budgetCents={special.budgetCents}
          useSeasonPrices={savedDraft(special.draftId)?.useSeasonPrices ?? false}
          backLabel={budget ? 'Por presupuesto' : 'Cotizar'}
          onChangePicks={(picks) => setSpecial({ ...special, picks })} onChangeQuery={(query) => setSpecial({ ...special, query })}
          onBack={() => { api.setMessage(''); setSpecial(null); }}
          onNext={() => {
            if (!api.catalog) return;
            try {
              const reopened = savedDraft(special.draftId);
              setQuote(reopened ? reopenScratchQuote(reopened, api.catalog.materials, special.picks)
                : openScratchQuote(api.catalog.materials, api.catalog.factors, special.picks, special.budgetCents, api.catalog.pricing.mode));
              api.setMessage('');
            } catch {
              api.setMessage('No pude calcular este ramo. Revisa las cantidades de sus flores e insumos.');
            }
          }} />
      ) : budget ? (
        <BudgetScreen api={api} amount={budget.amount} onChangeAmount={(amount) => setBudget({ ...budget, amount })}
          onScratch={(budgetCents) => { api.setMessage(''); setSpecial({ picks: [], query: '', budgetCents }); }}
          onBack={() => { api.setMessage(''); setBudget(null); setSpecial(null); }}
          onPick={(option, budgetCents) => {
            const model = api.catalog?.models.find(({ id }) => id === option.modelId);
            if (!api.catalog || !model) return;
            try {
              const reopened = savedDraft(budget.drafts?.[budgetKey(model.id, option.variantId, budgetCents)]);
              setQuote(reopened ? draftFromRecord(reopened)
                : openBudgetQuote(model, api.catalog.materials, api.catalog.factors, option.variantId, budgetCents, api.catalog.pricing.mode));
              api.setMessage('');
            } catch {
              api.setMessage('No pude calcular este ramo. Revisa que tenga todas sus flores e insumos.');
            }
          }} />
      ) : history ? null : (
        <TabNav items={TABS} active={tab} onChange={(next) => {
          if (!canLeaveCurrentTab(next)) return;
          changeTab(next);
        }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  reading: { flex: 1, width: '100%', maxWidth: READING_WIDTH, alignSelf: 'center' },
  hidden: { display: 'none' },
  forget: { gap: space.md },
  body: { flex: 1 },
  welcome: { flex: 1, backgroundColor: color.cream },
  welcomeBrand: { backgroundColor: color.logo, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xxl + 8 },
  welcomeMark: { width: 220, height: 95 },
});
