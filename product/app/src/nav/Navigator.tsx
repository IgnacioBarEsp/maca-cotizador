// Navegación de la app (#416, F1): pestañas Hoy, Pedidos, Catálogo y Clientas, y una pila nativa encima. Sustituye el
// cambio de pantallas a mano que vivía en Root. El teléfono pone el deslizamiento y el gesto de regresar; las pantallas
// que todavía no se rehacen siguen funcionando aquí dentro con sus mismas propiedades.
import { entryPolicy117 } from '../shell/entryPolicy117';
import { createBottomTabNavigator, type BottomTabBarProps, type BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  CommonActions, createNavigationContainerRef, DefaultTheme, NavigationContainer, StackActions, useIsFocused, useNavigation, useNavigationState,
  usePreventRemove, useRoute, type InitialState, type NavigationAction,
} from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp, type NativeStackScreenProps } from '@react-navigation/native-stack';
import { randomUUID } from 'expo-crypto';
import { ClipboardList, Flower2, House, UsersRound } from 'lucide-react-native';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import { reminderDestination } from '../order/notifications';
import type { OrderRecord, OrderSource } from '../order/repository';
import { listenForOrderReminder, listenForSpecialDateReminder } from '../platform/notifications';
import type { NewClientDraft } from '../quote/newClient';
import { closeSoldDraft, draftFromRecord, editDraft, openBouquetQuote, openBudgetQuote, openScratchQuote, recoverQuoteDraft, reopenScratchQuote, scratchPicks, type QuoteDraft, type QuoteRecord, type ScratchPick } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { resolveSpecialDateOpenTarget } from '../specialDates/notifications';
import { AjustesScreen } from '../ui/AjustesScreen';
import { BackScope } from '../ui/back';
import { CatalogScreen, type CatalogResult } from '../ui/CatalogScreen';
import { ChangePasswordScreen } from '../ui/ChangePasswordScreen';
import { ClientaFormScreen } from '../ui/ClientaFormScreen';
import { ClientaScreen } from '../ui/ClientaScreen';
import { ClientsScreen } from '../ui/ClientsScreen';
import { ClientStep } from '../ui/ClientStep';
import { DeliveryScreen } from '../ui/DeliveryScreen';
import { DeviceScreen } from '../ui/DeviceScreen';
import { FechasScreen } from '../ui/FechasScreen';
import { HelpScreen } from '../ui/HelpScreen';
import { InsumoScreen } from '../ui/InsumoScreen';
import { BackBar, Notice, Screen, SideNav, sideNavWidth, useReducedMotion } from '../ui/kit';
import { DeliveredScreen } from '../ui/DeliveredScreen';
import { DeliverScreen } from '../ui/DeliverScreen';
import { OrderDetail } from '../ui/OrderDetail';
import { OrdersScreen } from '../ui/OrdersScreen';
import type { ReserveDraft } from '../ui/orderReserveView';
import { PeopleScreen } from '../ui/PeopleSection';
import { PickBouquetScreen } from '../ui/PickBouquetScreen';
import { PreferencesScreen } from '../ui/PreferencesScreen';
import { QuoteEditor, QuoteReview, type SavedDraft } from '../ui/QuoteFlow';
import { QuoteRulesScreen } from '../ui/QuoteRulesScreen';
import { OrderReceiptScreen } from '../ui/OrderReceiptScreen';
import { ReservedScreen } from '../ui/ReservedScreen';
import { ReserveDay, ReserveDelivery, ReserveDeposit } from '../ui/ReserveSteps';
import { RamoScreen } from '../ui/RamoScreen';
import { SalePickScreen } from '../ui/SalePickScreen';
import { SavedScreen } from '../ui/SavedScreen';
import { SeasonResultsScreen } from '../ui/SeasonResultsScreen';
import { SettingsScreen } from '../ui/SettingsScreen';
import { SpecialScreen } from '../ui/SpecialScreen';
import { StoreSale } from '../ui/StoreSale';
import { NavBar, type NavItem } from '../ui/system/NavBar';
import { EmptyState } from '../ui/system/EmptyState';
import { SystemProvider } from '../ui/system/SystemProvider';
import { ToastProvider } from '../ui/system/Toast';
import { palettes } from '../ui/system/tokens';
import { overdueOrders } from '../ui/today';
import { TodayScreen } from '../ui/TodayScreen';
import { ZonesScreen } from '../ui/ZonesScreen';
import { TAB_MS, webEntrance, type Entrance } from './motion';
import { budgetDraft, budgetKey, draftById } from './budgetDrafts';
import { useReserveDrafts } from './reserveDrafts';
import { previousLabel, settingsTrail, TAB_LABELS, type StackParams, type TabParams } from './routes';

const Stack = createNativeStackNavigator<StackParams>();
const Tabs = createBottomTabNavigator<TabParams>();
const navigationRef = createNavigationContainerRef<StackParams>();
const background = palettes.dia.bg;
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background, card: palettes.dia.surface, text: palettes.dia.ink, primary: palettes.dia.ink } };

/** Lo que viaja entre pantallas y no es de una sola: presupuesto y ramo especial siguen como se dejaron. */
interface Flow {
  budget: { amount: string | null; drafts?: Record<string, string> };
  setBudget: (next: Flow['budget']) => void;
  special: { picks: ScratchPick[]; query: string; budgetCents: number | null; clientId?: string | null; draftId?: string };
  setSpecial: (next: Flow['special']) => void;
  /** Lo elegido al apartar se guarda por cotización hasta que se completa su apartado. */
  reserve: ReturnType<typeof useReserveDrafts>;
  /** Lo escrito en «Nueva clienta» sin guardar: sigue ahí al ir a la receta y volver. */
  clientForm: { quoteId: string; form: NewClientDraft } | null;
  setClientForm: (next: Flow['clientForm']) => void;
  /** Lo que dejó dicho la ficha de un ramo o de un insumo; Catálogo lo muestra al volver. */
  catalogResult: CatalogResult | null;
  setCatalogResult: (next: CatalogResult | null) => void;
}
const NO_BUDGET: Flow['budget'] = { amount: null };
const NO_SPECIAL: Flow['special'] = { picks: [], query: '', budgetCents: null };

const ShellContext = createContext<(Flow & { api: SessionApi }) | null>(null);
function useShell() {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('Falta ShellContext');
  return shell;
}

type Nav = NativeStackNavigationProp<StackParams>;
type Props<T extends keyof StackParams> = NativeStackScreenProps<StackParams, T>;

/** Las acciones que varias pantallas comparten: abrir una cotización, un pedido, apartar. */
function useActions() {
  const { api, setBudget } = useShell();
  const nav = useNavigation<Nav>();
  return {
    nav,
    openQuote: (record: QuoteRecord) => {
      api.setMessage('');
      if (record.status === 'borrador') nav.navigate('Ajustar', { quote: draftFromRecord(record) });
      else nav.navigate('Cotizacion', { quote: record });
    },
    openOrder: (id: string) => nav.navigate('Pedido', { id }),
    newQuote: (clientId: string | null = null) => {
      api.setMessage('');
      setBudget(NO_BUDGET);
      nav.navigate('NuevaCotizacion', { clientId });
    },
    beginQuote: (model: ModelRecord, clientId: string | null = null) => {
      if (!api.catalog) return;
      try {
        const draft = openBouquetQuote(model, api.catalog.materials, api.catalog.factors, null, false, api.catalog.pricing.mode);
        api.setMessage('');
        nav.navigate('Ajustar', { quote: clientId ? editDraft(draft, { clientId }) : draft });
      } catch {
        api.setMessage('No pude calcular este ramo. Revisa que tenga todas sus flores e insumos.');
      }
    },
    recoverOrder: (order: OrderRecord) => {
      if (!api.catalog) return;
      const clientId = api.quoteData?.clients.some((client) => client.id === order.clientId) ? order.clientId : null;
      try {
        nav.navigate('Ajustar', { quote: recoverQuoteDraft({ entry: order.origin === 'mostrador' ? 'mostrador' : 'modelo',
          modelId: order.modelId, variantId: typeof order.fields.variantId === 'string' ? order.fields.variantId : null, clientId, title: order.description,
          lines: order.lines, finalPriceCents: order.itemsCents }, api.catalog.factors, api.catalog.pricing.mode) });
      } catch (error) {
        if (!(error instanceof PricingRangeError)) throw error;
        api.setMessage('No pude calcular este ramo. Revisa sus flores e insumos.');
      }
    },
    startOrder: (source: OrderSource) => {
      if (!api.ordersEnabled) return;
      api.setMessage('');
      if (source.kind === 'counter') nav.navigate('Venta', { source, orderId: randomUUID() });
      else nav.navigate('Apartar', { source, orderId: randomUUID() });
    },
    /** Un pedido recién guardado queda sobre la pestaña de donde salió: «‹» ya no regresa al formulario. */
    finishOrder: (order: OrderRecord, notice?: string, screen: 'Pedido' | 'Apartado' | 'Entregado' = 'Pedido') => {
      nav.dispatch((state) => CommonActions.reset({ ...state, index: 1, routes: [
        // «Inicio» es la misma ruta, no una nueva: lo que quedó a medias en las pestañas sigue ahí.
        state.routes[0]!,
        { key: `${screen}-${order.id}`, name: screen, params: { id: order.id, notice } },
      ] } as Parameters<typeof CommonActions.reset>[0]));
    },
    showAgenda: () => nav.popTo('Inicio', { screen: 'Pedidos' }),
  };
}

function useBackLabel(key: string): string {
  return useNavigationState<StackParams, string>((state) => previousLabel(state.routes, key));
}

/** Cada pantalla escucha «atrás» solo mientras se ve; en la web, además, entra deslizándose. */
function ScreenFrame({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const seen = useRef(false);
  const entrance = useRef<Entrance>('adelante');
  useEffect(() => {
    if (focused) seen.current = true;
    else if (seen.current) entrance.current = 'atras';
  }, [focused]);
  return (
    <BackScope active={focused}>
      <View style={[styles.flex, Platform.OS === 'web' && focused && webEntrance(entrance.current, reduced)]}>{children}</View>
    </BackScope>
  );
}

/** En la web, la pestaña que no se ve tampoco recibe el foco del teclado; se esconde al terminar el fundido. */
function TabFrame({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const web = { visibility: focused ? 'visible' : 'hidden', transitionProperty: 'visibility', transitionDuration: `${TAB_MS}ms` } as object;
  return <BackScope active={focused}><View style={[styles.flex, Platform.OS === 'web' && web]}>{children}</View></BackScope>;
}

const TAB_ICONS = { Hoy: House, Pedidos: ClipboardList, Catalogo: Flower2, Clientas: UsersRound } as const;
const RAIL_ICONS = { Hoy: 'pedidos', Pedidos: 'cotizar', Catalogo: 'catalogo', Clientas: 'clientes' } as const;

function TabBar({ state, navigation }: BottomTabBarProps) {
  const { api } = useShell();
  const rail = sideNavWidth(useWindowDimensions().width);
  const names = state.routes.map(({ name }) => name as keyof TabParams);
  const active = names[state.index] ?? 'Hoy';
  const select = (name: keyof TabParams) => { api.setMessage(''); navigation.navigate(name); };
  if (rail > 0) return <SideNav items={names.map((name) => ({ id: name, label: TAB_LABELS[name], icon: RAIL_ICONS[name] }))} active={active} width={rail} onChange={select} />;
  const late = overdueOrders(api.orderData?.orders ?? [], new Date()).length > 0;
  const items: NavItem[] = names.map((name) => ({ key: name, label: TAB_LABELS[name], icon: TAB_ICONS[name], ...(name === 'Hoy' && late ? { dot: 'terracota' as const } : {}) }));
  return <NavBar items={items} active={active} onSelect={(name) => select(name as keyof TabParams)} />;
}

function TodayTab() {
  const { api } = useShell();
  const { nav, newQuote, openQuote, openOrder } = useActions();
  return <TodayScreen api={api} onNewQuote={() => { if (api.firstTip) api.dismissFirstTip(); newQuote(); }} onOpenQuote={openQuote} onOpenOrder={openOrder}
    onSettings={() => { api.setMessage(''); nav.navigate('Ajustes'); }} onQuotes={() => nav.navigate('Inicio', { screen: 'Pedidos', params: { vista: 'cotizaciones' } })} onOrders={() => nav.navigate('Inicio', { screen: 'Pedidos', params: { vista: 'entregar' } })} />;
}

function OrdersTab({ navigation, route }: BottomTabScreenProps<TabParams, 'Pedidos'>) {
  const { api } = useShell();
  const { nav, newQuote, openOrder, openQuote, recoverOrder } = useActions();
  return <OrdersScreen api={api} onSale={() => { api.setMessage(''); nav.navigate('VentaRamos'); }} onOpen={openOrder} onOpenQuote={openQuote} onRecover={recoverOrder}
    onQuote={() => newQuote()} requested={route.params?.vista} onRequestSeen={() => navigation.setParams({ vista: undefined })} />;
}

function CatalogTab() {
  const { api, catalogResult, setCatalogResult } = useShell();
  const { nav } = useActions();
  return <CatalogScreen api={api} onOpenRamo={(id, name) => { api.setMessage(''); nav.navigate('Ramo', { id, name }); }}
    onOpenInsumo={(id, name) => { api.setMessage(''); nav.navigate('Insumo', { id, name }); }} result={catalogResult} onResultSeen={() => setCatalogResult(null)}
    onOpenAccount={() => { api.setMessage(''); nav.navigate('Cuenta'); }} />;
}

function ClientsTab() {
  const { api } = useShell();
  const { nav } = useActions();
  return <ClientsScreen api={api} onOpen={(id) => { api.setMessage(''); nav.navigate('Clienta', { id }); }}
    onNew={(start) => { api.setMessage(''); nav.navigate('DatosClienta', { id: null, ...start }); }} />;
}

function HomeTabs() {
  const rail = sideNavWidth(useWindowDimensions().width);
  const reduced = useReducedMotion();
  return (
    <Tabs.Navigator initialRouteName="Hoy" backBehavior="firstRoute" tabBar={(props) => <TabBar {...props} />} screenLayout={({ children }) => <TabFrame>{children}</TabFrame>}
      screenOptions={{ headerShown: false, tabBarPosition: rail > 0 ? 'left' : 'bottom', animation: reduced ? 'none' : 'fade', sceneStyle: { backgroundColor: background },
        transitionSpec: { animation: 'timing', config: { duration: TAB_MS, easing: Easing.inOut(Easing.ease) } } }}>
      <Tabs.Screen name="Hoy" component={TodayTab} />
      <Tabs.Screen name="Pedidos" component={OrdersTab} />
      <Tabs.Screen name="Catalogo" component={CatalogTab} />
      <Tabs.Screen name="Clientas" component={ClientsTab} />
    </Tabs.Navigator>
  );
}

function NewQuoteRoute({ navigation, route }: Props<'NuevaCotizacion'>) {
  const { api, budget, setBudget, setSpecial } = useShell();
  const { beginQuote } = useActions();
  const { clientId } = route.params;
  const [query, setQuery] = useState('');
  const adjust = (quote: QuoteDraft) => { api.setMessage(''); navigation.navigate('Ajustar', { quote: clientId ? editDraft(quote, { clientId }) : quote }); };
  return <PickBouquetScreen api={api} backLabel={useBackLabel(route.key)} onBack={() => { api.setMessage(''); navigation.goBack(); }}
    query={query} onQuery={setQuery} budget={budget.amount} onBudget={(amount) => setBudget({ ...budget, amount })}
    onPick={(model) => beginQuote(model, clientId)} onCatalog={() => navigation.popTo('Inicio', { screen: 'Catalogo' })}
    onScratch={(budgetCents) => { api.setMessage(''); setSpecial({ ...NO_SPECIAL, budgetCents, clientId }); navigation.navigate('Especial'); }}
    onPickBudget={(option, budgetCents) => {
      const model = api.catalog?.models.find(({ id }) => id === option.modelId);
      if (!api.catalog || !model) return;
      try {
        const reopened = budgetDraft(api.quoteData?.quotes ?? [], budget.drafts, budgetKey(model.id, option.variantId, budgetCents), clientId ?? null);
        adjust(reopened ? draftFromRecord(reopened)
          : openBudgetQuote(model, api.catalog.materials, api.catalog.factors, option.variantId, budgetCents, api.catalog.pricing.mode));
      } catch {
        api.setMessage('No pude calcular este ramo. Revisa que tenga todas sus flores e insumos.');
      }
    }} />;
}

const savedDraft = (api: SessionApi, id: string | undefined) => draftById(api.quoteData?.quotes ?? [], id);

function SpecialRoute({ navigation, route }: Props<'Especial'>) {
  const { api, special, setSpecial } = useShell();
  return <SpecialScreen api={api} picks={special.picks} query={special.query} budgetCents={special.budgetCents}
    useSeasonPrices={savedDraft(api, special.draftId)?.useSeasonPrices ?? false} backLabel={useBackLabel(route.key)}
    onChangePicks={(picks) => setSpecial({ ...special, picks })} onChangeQuery={(query) => setSpecial({ ...special, query })}
    onBack={() => { api.setMessage(''); navigation.goBack(); }}
    onNext={() => {
      if (!api.catalog) return;
      try {
        const reopened = savedDraft(api, special.draftId);
        const quote = reopened ? reopenScratchQuote(reopened, api.catalog.materials, special.picks)
          : openScratchQuote(api.catalog.materials, api.catalog.factors, special.picks, special.budgetCents, api.catalog.pricing.mode);
        api.setMessage('');
        navigation.navigate('Ajustar', { quote: special.clientId ? editDraft(quote, { clientId: special.clientId }) : quote });
      } catch {
        api.setMessage('No pude calcular este ramo. Revisa las cantidades de sus flores e insumos.');
      }
    }} />;
}

/** Paso 3. Al volver de los pasos siguientes se monta otra vez con lo guardado, que ya trae a la clienta. */
function AdjustRoute({ navigation, route }: Props<'Ajustar'>) {
  const { api, budget, setBudget, special, setSpecial } = useShell();
  const { quote, version = 0 } = route.params;
  const routes = useNavigationState<StackParams, readonly { name: string }[]>((state) => state.routes);
  const focused = useIsFocused();
  const left = useRef<string | null>(null);
  useEffect(() => {
    if (!focused || !left.current) return;
    const saved = savedDraft(api, left.current);
    left.current = null;
    if (saved) navigation.setParams({ quote: draftFromRecord(saved), version: version + 1 });
  }, [focused, api, navigation, version]);
  const back = (saved: SavedDraft | null | undefined) => {
    api.setMessage('');
    // La lista de atrás conserva el borrador que abrió, y «Desde cero» muestra lo que ese borrador tiene (#49).
    if (saved !== undefined) {
      if (quote.entry === 'cero' && routes.some(({ name }) => name === 'Especial')) {
        setSpecial(saved ? { ...special, picks: scratchPicks(saved.lines), draftId: saved.id } : { ...special, draftId: undefined });
      } else if (quote.entry === 'presupuesto') {
        const drafts = { ...budget.drafts };
        const key = budgetKey(quote.modelId, quote.variantId, quote.budgetCents);
        if (saved) drafts[key] = saved.id;
        else delete drafts[key];
        setBudget({ ...budget, drafts });
      }
    }
    navigation.goBack();
  };
  return <QuoteEditor key={`${quote.id ?? 'new'}:${version}`} api={api} initial={quote} backLabel={useBackLabel(route.key)} onBack={back}
    onNext={(record) => {
      api.setMessage('');
      left.current = record.id;
      if (record.clientId) navigation.navigate('Cotizacion', { quote: record });
      else navigation.navigate('ParaQuien', { quote: record });
    }} />;
}

/** Paso 4. */
function ClientStepRoute({ navigation, route }: Props<'ParaQuien'>) {
  const { api, clientForm, setClientForm } = useShell();
  const { startOrder } = useActions();
  const { quote } = route.params;
  return <ClientStep api={api} kept={clientForm?.quoteId === quote.id ? clientForm.form : null} onKeep={(form) => setClientForm(form && { quoteId: quote.id, form })} quote={quote} backLabel={useBackLabel(route.key)} onBack={() => { api.setMessage(''); navigation.goBack(); }}
    onNext={(record) => { api.setMessage(''); navigation.navigate('Cotizacion', { quote: record }); }}
    onStoreSale={api.ordersEnabled ? () => startOrder({ kind: 'counter', id: randomUUID(), draft: draftFromRecord(savedDraft(api, quote.id) ?? quote) }) : undefined} />;
}

/** Los pasos para armar la cotización se van al enviarla: «‹» ya regresa a Hoy o a la lista. */
const QUOTE_STEPS = ['NuevaCotizacion', 'Especial', 'Ajustar', 'ParaQuien'];

/** Pasos 5 y 6. */
function QuoteRoute({ navigation, route }: Props<'Cotizacion'>) {
  const { api } = useShell();
  const { startOrder } = useActions();
  const adjust = (record: QuoteRecord) => { api.setMessage(''); navigation.popTo('Ajustar', { quote: draftFromRecord(record), version: Date.now() }); };
  return <QuoteReview api={api} quote={route.params.quote} backLabel={useBackLabel(route.key)} onBack={() => { api.setMessage(''); navigation.goBack(); }}
    onAdjust={adjust} onVersion={adjust} onClient={(record) => navigation.popTo('ParaQuien', { quote: record })}
    onSent={() => navigation.dispatch((state) => {
      const left = state.routes.filter(({ name }) => !QUOTE_STEPS.includes(name));
      return CommonActions.reset({ ...state, routes: left, index: left.length - 1 } as Parameters<typeof CommonActions.reset>[0]);
    })}
    onConvert={(record) => startOrder({ kind: 'quote', id: record.id })}
    onOrder={(id) => navigation.navigate('Pedido', { id })} />;
}

function useReserve(quoteId: string) {
  const { api, reserve } = useShell();
  return {
    api, draft: reserve.get(quoteId),
    onDraft: (change: Partial<ReserveDraft>) => reserve.update(quoteId, change),
    forget: () => reserve.forget(quoteId),
  };
}

/** Pasos 7, 8 y 9. */
function ReserveDayRoute({ navigation, route }: Props<'Apartar'>) {
  const { forget: _, ...step } = useReserve(route.params.source.id);
  return <ReserveDay {...step} source={route.params.source} backLabel={useBackLabel(route.key)} onBack={navigation.goBack}
    onNext={() => navigation.navigate('ApartarEntrega', route.params)} />;
}

function ReserveDeliveryRoute({ navigation, route }: Props<'ApartarEntrega'>) {
  const { forget: _, ...step } = useReserve(route.params.source.id);
  return <ReserveDelivery {...step} source={route.params.source} backLabel={useBackLabel(route.key)} onBack={navigation.goBack}
    onNext={() => navigation.navigate('ApartarAnticipo', route.params)} />;
}

function ReserveDepositRoute({ navigation, route }: Props<'ApartarAnticipo'>) {
  const { forget, ...step } = useReserve(route.params.source.id);
  const { finishOrder } = useActions();
  return <ReserveDeposit {...step} {...route.params} backLabel={useBackLabel(route.key)} onBack={navigation.goBack}
    onSavingChange={(saving) => navigation.setOptions({ gestureEnabled: !saving })}
    onSaved={(order) => { finishOrder(order, undefined, 'Apartado'); forget(); }} />;
}

/** Paso 10. */
function ReservedRoute({ navigation, route }: Props<'Apartado'>) {
  const { api } = useShell();
  const order = api.orderData?.orders.find(({ id }) => id === route.params.id);
  const backLabel = useBackLabel(route.key);
  return order ? <ReservedScreen api={api} order={order} backLabel={backLabel} onBack={navigation.goBack}
    onReceipt={() => navigation.navigate('Comprobante', { id: order.id })} onOrder={() => navigation.replace('Pedido', { id: order.id })} /> : <MissingOrder onBack={navigation.goBack} />;
}

function ReceiptRoute({ navigation, route }: Props<'Comprobante'>) {
  const { api } = useShell();
  const order = api.orderData?.orders.find(({ id }) => id === route.params.id);
  const backLabel = useBackLabel(route.key);
  return order ? <OrderReceiptScreen api={api} order={order} backLabel={backLabel} onBack={navigation.goBack} /> : <MissingOrder onBack={navigation.goBack} />;
}

function SalePickRoute({ navigation, route }: Props<'VentaRamos'>) {
  const { api } = useShell();
  const { startOrder } = useActions();
  return <SalePickScreen api={api} backLabel={useBackLabel(route.key)} onBack={navigation.goBack} onPick={(model) => {
    if (!api.catalog) return;
    try {
      startOrder({ kind: 'counter', id: randomUUID(), draft: openBouquetQuote(model, api.catalog.materials, api.catalog.factors, null, false, api.catalog.pricing.mode) });
    } catch {
      api.setMessage('No pude calcular este ramo. Revisa sus flores e insumos.');
    }
  }} />;
}

function SaleRoute({ navigation, route }: Props<'Venta'>) {
  const { api } = useShell();
  const { finishOrder } = useActions();
  const { source } = route.params;
  // Si la venta salió de una cotización a medias, ese borrador ya no espera nada.
  const draftId = source.kind === 'counter' ? source.draft.id : null;
  return <StoreSale api={api} orderId={route.params.orderId} source={source} backLabel={useBackLabel(route.key)}
    onBack={navigation.goBack} onFinished={(order, ...rest) => {
      finishOrder(order, ...rest);
      if (draftId) void api.change((deps) => closeSoldDraft(deps, draftId));
    }} />;
}

function MissingOrder({ backLabel = 'Atrás', onBack }: { backLabel?: string; onBack: () => void }) {
  return (
    <View style={styles.flex}>
      <BackBar label={backLabel} onPress={onBack} />
      <Screen><Notice tone="warn">El pedido ya no está disponible. Revisa tus avisos en Ajustes.</Notice></Screen>
    </View>
  );
}

function OrderRoute({ navigation, route }: Props<'Pedido'>) {
  const { api } = useShell();
  const backLabel = useBackLabel(route.key);
  const { id, notice } = route.params;
  // Si la cuenta ya tenía este pedido con otro id, se muestra el que quedó (#262).
  const conflict = api.conflicts.find(({ op, current }) => op.entity === 'order' && op.kind === 'create' && current !== null && op.entityId !== current.id && (op.entityId === id || current.id === id));
  const order = api.orderData?.orders.find((item) => item.id === (conflict?.current?.id ?? id));
  if (!order) {
    return <MissingOrder backLabel={backLabel} onBack={navigation.goBack} />;
  }
  return <OrderDetail key={order.id} api={api} order={order} recovered={Boolean(conflict)} savedNotice={notice} backLabel={backLabel} onBack={navigation.goBack}
    onDeliver={() => navigation.navigate('Entregar', { id: order.id })} onReceipt={() => navigation.navigate('Comprobante', { id: order.id })} />;
}

/** Paso 12. */
function DeliverRoute({ navigation, route }: Props<'Entregar'>) {
  const { api } = useShell();
  const { finishOrder } = useActions();
  const backLabel = useBackLabel(route.key);
  const order = api.orderData?.orders.find(({ id }) => id === route.params.id);
  return order ? <DeliverScreen api={api} order={order} backLabel={backLabel} onBack={navigation.goBack}
    onSavingChange={(saving) => navigation.setOptions({ gestureEnabled: !saving })}
    onDelivered={() => finishOrder(order, undefined, 'Entregado')} />
    : <MissingOrder onBack={navigation.goBack} />;
}

function DeliveredRoute({ navigation, route }: Props<'Entregado'>) {
  const { api } = useShell();
  const backLabel = useBackLabel(route.key);
  const order = api.orderData?.orders.find(({ id }) => id === route.params.id);
  return order ? <DeliveredScreen api={api} order={order} backLabel={backLabel} onBack={navigation.goBack} onOrder={() => navigation.replace('Pedido', { id: order.id })} />
    : <MissingOrder onBack={navigation.goBack} />;
}

/**
 * Una ficha con cambios pregunta antes de irse, venga de donde venga la salida: «‹», «atrás» de Android o el navegador.
 * `finish` sale sin preguntar, cuando la ficha ya guardó o borró: regresa, o sigue a donde diga `next`.
 */
function useLeaveGuard(navigation: { dispatch: (action: NavigationAction) => void; goBack: () => void }) {
  const [dirty, setDirty] = useState(false);
  const [action, setAction] = useState<NavigationAction | null>(null);
  const [finished, setFinished] = useState<{ next?: NavigationAction } | null>(null);
  usePreventRemove(dirty && !finished, ({ data }) => setAction(data.action));
  useEffect(() => {
    if (finished?.next) navigation.dispatch(finished.next);
    else if (finished) navigation.goBack();
  }, [finished]);
  return {
    onDirtyChange: setDirty,
    leaving: action !== null,
    onStay: () => setAction(null),
    onLeave: () => { setAction(null); if (action) navigation.dispatch(action); },
    finish: (next?: NavigationAction) => { setAction(null); setFinished({ next }); },
  };
}

/** Se borró en otro teléfono mientras su ficha estaba por abrirse. */
const goneFile = (title: string, onBack: () => void) => (
  <View style={styles.centered}><EmptyState kind="primer-uso" title={title} body="Puede que alguien del taller lo borrara." action={{ label: 'Volver', onPress: onBack }} /></View>
);

function BouquetRoute({ navigation, route }: Props<'Ramo'>) {
  const { api, setCatalogResult } = useShell();
  const { beginQuote } = useActions();
  const { finish, ...guard } = useLeaveGuard(navigation);
  const backLabel = useBackLabel(route.key);
  const { id, name } = route.params;
  // Se recuerda el último que se vio: al borrarlo, la ficha no parpadea mientras se va.
  const seen = useRef<ModelRecord | null>(null);
  seen.current = api.catalog?.models.find((model) => model.id === id) ?? seen.current;
  if (id && !seen.current) return goneFile('Este ramo ya no está en tu catálogo.', navigation.goBack);
  return (
    <ToastProvider>
      <RamoScreen {...guard} api={api} model={seen.current} initialName={name} backLabel={backLabel} onBack={navigation.goBack} onQuote={beginQuote}
        onCreated={(created) => navigation.setParams({ id: created, name: undefined })}
        onGone={(text, undo) => { setCatalogResult({ text, undo, tab: 'ramos' }); finish(); }} />
    </ToastProvider>
  );
}

function SupplyRoute({ navigation, route }: Props<'Insumo'>) {
  const { api, setCatalogResult } = useShell();
  const { finish, ...guard } = useLeaveGuard(navigation);
  const backLabel = useBackLabel(route.key);
  const { id, name } = route.params;
  const seen = useRef<MaterialRecord | null>(null);
  seen.current ??= api.catalog?.materials.find((material) => material.id === id) ?? null;
  if (id && !seen.current) return goneFile('Esta flor o insumo ya no está en tu catálogo.', navigation.goBack);
  return <InsumoScreen {...guard} api={api} material={seen.current} initialName={name} backLabel={backLabel} onBack={navigation.goBack}
    onDone={(text, undo) => { setCatalogResult({ text, undo, tab: 'insumos' }); finish(); }} />;
}

function ClientRoute({ navigation, route }: Props<'Clienta'>) {
  const { api } = useShell();
  const { newQuote, openOrder, openQuote } = useActions();
  const backLabel = useBackLabel(route.key);
  const { id } = route.params;
  const client = api.quoteData?.clients.find((entry) => entry.id === id);
  if (!client) return goneFile('Esta ficha ya no está.', navigation.goBack);
  return (
    <ToastProvider>
      <ClientaScreen api={api} client={client} backLabel={backLabel} onBack={navigation.goBack} onOpenOrder={openOrder} onNewQuote={() => newQuote(id)}
        onEdit={() => { api.setMessage(''); navigation.navigate('DatosClienta', { id }); }}
        onOpenQuote={(quoteId) => { const quote = api.quoteData?.quotes.find((entry) => entry.id === quoteId); if (quote) openQuote(quote); }} />
    </ToastProvider>
  );
}

function ClientFormRoute({ navigation, route }: Props<'DatosClienta'>) {
  const { api } = useShell();
  const { finish, ...guard } = useLeaveGuard(navigation);
  const backLabel = useBackLabel(route.key);
  const { id, name, phone } = route.params;
  const client = api.quoteData?.clients.find((entry) => entry.id === id) ?? null;
  if (id && !client) return goneFile('Esta ficha ya no está.', navigation.goBack);
  return <ClientaFormScreen {...guard} api={api} client={client} start={{ name, phone }} backLabel={backLabel} onBack={navigation.goBack}
    onOpen={(other) => navigation.push('Clienta', { id: other })} onDone={(saved) => finish(id ? undefined : StackActions.replace('Clienta', { id: saved }))} />;
}

/** Las pantallas de Ajustes son de la pila, como las demás; cada una pinta sus propios avisos. */
function useSettings() {
  const { api } = useShell();
  const navigation = useNavigation<Nav>();
  const focused = useIsFocused();
  const { key } = useRoute();
  return {
    api, backLabel: useBackLabel(key), onBack: navigation.goBack, active: focused && api.phase === 'lista',
    open: (page: 'Precios' | 'Reglas' | 'Envios' | 'Zonas' | 'Avisos' | 'Fechas' | 'Temporada' | 'Cuenta' | 'Personas' | 'Contrasena' | 'Guardado' | 'Ayuda') => {
      api.setMessage('');
      navigation.navigate(page);
    },
  };
}

function SettingsRoute() {
  const { api, backLabel, onBack, open } = useSettings();
  return <AjustesScreen api={api} backLabel={backLabel} onBack={onBack} onOpen={open} />;
}

function PricesRoute({ navigation, route }: Props<'Precios'>) {
  const { api, backLabel, onBack, open } = useSettings();
  const { finish: _finish, ...guard } = useLeaveGuard(navigation);
  return (
    <ToastProvider>
      <SettingsScreen {...guard} api={api} backLabel={backLabel} onBack={onBack} promo={route.params?.promo ?? null}
        onPromoUsed={() => navigation.setParams({ promo: undefined })} onOpenAccount={() => open('Cuenta')} />
    </ToastProvider>
  );
}

function QuoteRulesRoute({ navigation }: Props<'Reglas'>) {
  const { api, backLabel, onBack, open } = useSettings();
  const { finish: _finish, ...guard } = useLeaveGuard(navigation);
  return <ToastProvider><QuoteRulesScreen {...guard} api={api} backLabel={backLabel} onBack={onBack} onOpenAccount={() => open('Cuenta')} /></ToastProvider>;
}

function DeliveryRoute() {
  const { api, backLabel, onBack, open } = useSettings();
  const { showAgenda } = useActions();
  return <ToastProvider><DeliveryScreen api={api} backLabel={backLabel} onBack={onBack} onOpenZones={() => open('Zonas')} onOpenOrders={showAgenda} onOpenAccount={() => open('Cuenta')} /></ToastProvider>;
}

function ZonesRoute() {
  const { api, backLabel, onBack, open } = useSettings();
  return <ToastProvider><ZonesScreen api={api} backLabel={backLabel} onBack={onBack} onOpenAccount={() => open('Cuenta')} /></ToastProvider>;
}

function NoticesRoute() {
  const { api, backLabel, onBack, open } = useSettings();
  return <ToastProvider><PreferencesScreen api={api} backLabel={backLabel} onBack={onBack} onOpenDates={() => open('Fechas')} /></ToastProvider>;
}

function DatesRoute() {
  const { api, backLabel, onBack } = useSettings();
  return <ToastProvider><FechasScreen api={api} backLabel={backLabel} onBack={onBack} /></ToastProvider>;
}

function SeasonRoute() {
  const { api, backLabel, onBack } = useSettings();
  const { newQuote, openOrder } = useActions();
  return <SeasonResultsScreen api={api} backLabel={backLabel} onBack={onBack} onOpen={openOrder} onQuote={() => newQuote()} />;
}

function AccountRoute({ navigation, route }: Props<'Cuenta'>) {
  const { api, backLabel, onBack, active, open } = useSettings();
  return <ToastProvider><DeviceScreen api={api} active={active} backLabel={backLabel} onBack={onBack}
    notice={route.params?.notice} onNoticeSeen={() => navigation.setParams({ notice: undefined })} onOpenPeople={() => open('Personas')}
    onOpenPassword={() => open('Contrasena')} onOpenSaved={() => open('Guardado')} /></ToastProvider>;
}

function PeopleRoute() {
  const { api, backLabel, onBack, active } = useSettings();
  return <ToastProvider><PeopleScreen api={api} active={active} backLabel={backLabel} onBack={onBack} /></ToastProvider>;
}

function PasswordRoute({ navigation }: Props<'Contrasena'>) {
  const { api, backLabel, onBack } = useSettings();
  return <ToastProvider><ChangePasswordScreen onChange={api.changeMyPassword} backLabel={backLabel} onBack={onBack}
    onDone={() => navigation.popTo('Cuenta', { notice: 'Cambiaste tu contraseña.' })} /></ToastProvider>;
}

function SavedRoute() {
  const { api, backLabel, onBack, active, open } = useSettings();
  const { openQuote } = useActions();
  return <ToastProvider><SavedScreen api={api} active={active} backLabel={backLabel} onBack={onBack} onOpenQuote={openQuote} onOpenPrices={() => open('Precios')}
    onOpenAccount={() => open('Cuenta')} /></ToastProvider>;
}

function HelpRoute() {
  const { api, backLabel, onBack } = useSettings();
  return <HelpScreen api={api} backLabel={backLabel} onBack={onBack} />;
}

function Routes() {
  const reduced = useReducedMotion();
  return (
    <Stack.Navigator initialRouteName="Inicio" screenLayout={({ children, route }) => (route.name === 'Inicio' ? <>{children}</> : <ScreenFrame>{children}</ScreenFrame>)}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: background }, animation: reduced ? 'fade' : Platform.OS === 'android' ? 'slide_from_right' : 'default' }}>
      <Stack.Screen name="Inicio" component={HomeTabs} />
      <Stack.Screen name="NuevaCotizacion" component={NewQuoteRoute} />
      <Stack.Screen name="Especial" component={SpecialRoute} />
      <Stack.Screen name="ParaQuien" component={ClientStepRoute} />
      {/* Estas guardan o preguntan antes de salir: en iPhone el gesto del borde se saltaría esa pregunta. */}
      <Stack.Screen name="Ajustar" component={AdjustRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Cotizacion" component={QuoteRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Apartar" component={ReserveDayRoute} />
      <Stack.Screen name="ApartarEntrega" component={ReserveDeliveryRoute} />
      <Stack.Screen name="ApartarAnticipo" component={ReserveDepositRoute} />
      <Stack.Screen name="Apartado" component={ReservedRoute} options={{ animation: 'fade' }} />
      <Stack.Screen name="Comprobante" component={ReceiptRoute} />
      <Stack.Screen name="Precios" component={PricesRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Reglas" component={QuoteRulesRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Ramo" component={BouquetRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Insumo" component={SupplyRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Clienta" component={ClientRoute} />
      <Stack.Screen name="Ajustes" component={SettingsRoute} />
      <Stack.Screen name="Envios" component={DeliveryRoute} />
      <Stack.Screen name="Zonas" component={ZonesRoute} />
      <Stack.Screen name="Avisos" component={NoticesRoute} />
      <Stack.Screen name="Fechas" component={DatesRoute} />
      <Stack.Screen name="Temporada" component={SeasonRoute} />
      <Stack.Screen name="Cuenta" component={AccountRoute} />
      <Stack.Screen name="Personas" component={PeopleRoute} />
      <Stack.Screen name="Contrasena" component={PasswordRoute} />
      <Stack.Screen name="Guardado" component={SavedRoute} />
      <Stack.Screen name="Ayuda" component={HelpRoute} />
      <Stack.Screen name="DatosClienta" component={ClientFormRoute} options={{ gestureEnabled: false }} />
      <Stack.Screen name="VentaRamos" component={SalePickRoute} />
      <Stack.Screen name="Venta" component={SaleRoute} />
      <Stack.Screen name="Pedido" component={OrderRoute} />
      <Stack.Screen name="Entregar" component={DeliverRoute} />
      <Stack.Screen name="Entregado" component={DeliveredRoute} options={{ animation: 'fade' }} />
    </Stack.Navigator>
  );
}

export function quoteWorkshop117(api: SessionApi): string | null {
  if (!process.env.EXPO_PUBLIC_QUOTE_WORKSHOP) return null;
  const workshop = process.env.EXPO_PUBLIC_WORKSHOP_ID;
  const policy = entryPolicy117(
    workshop,
    process.env.EXPO_PUBLIC_ENTRY_WORKSHOP,
    process.env.EXPO_PUBLIC_GUEST_WORKSHOP,
  );
  const dataScope = api.session ? (api.session.dataScope ?? 'default') : 'none';
  if (
    workshop &&
    process.env.EXPO_PUBLIC_ENTRY_WORKSHOP === workshop &&
    process.env.EXPO_PUBLIC_QUOTE_WORKSHOP === workshop &&
    policy !== null &&
    Boolean(api.session) &&
    Boolean(api.session?.linkedCode) &&
    Boolean(api.session?.author?.trim()) &&
    api.session?.author?.trim().toLowerCase() !== 'local' &&
    Boolean(api.session?.dataScope?.trim()) &&
    api.session?.dataScope !== 'default' &&
    dataScope !== '' &&
    dataScope !== 'none' && process.env.EXPO_PUBLIC_STORAGE_WORKSHOP===workshop && api.session?.hasCredential?.()===true && api.report?.state !== 'needs_password' && api.report?.state !== 'revoked' && api.report?.state !== 'update_required'
  ) return workshop;
  return null;
}

export function Shell({ api }: { api: SessionApi }) {
  // De quién son los datos abiertos. Al entrar o salir una cuenta, toda la navegación empieza de nuevo: nada de lo que se
  // estaba viendo o escribiendo pasa a la otra (#250). Si se estaba en Ajustes, ahí se queda;
  // en Cuenta, también, para leer cómo terminó.
  const dataScope = api.session ? (api.session.dataScope ?? 'default') : 'none';
  const settings = useRef<string[]>([]);
  const initialState: InitialState | undefined = settings.current.length > 0
    ? { index: settings.current.length, routes: ['Inicio', ...settings.current].map((name) => ({ name })) } : undefined;
  if (process.env.EXPO_PUBLIC_QUOTE_WORKSHOP) {
    const workshop = quoteWorkshop117(api);
    if (workshop) {
      const ConnectedQuote = require('../shell/ConnectedQuote117').ConnectedQuote117 as import('react').ComponentType<{ api: SessionApi; workshop: string }>;
      return <ConnectedQuote key={dataScope} api={api} workshop={workshop} />;
    }
  }
  return (
    <SystemProvider scheme="dia">
      <FlowProvider key={dataScope} api={api}>
        <NavigationContainer ref={navigationRef} theme={theme} initialState={initialState} documentTitle={{ enabled: false }}
          onStateChange={(state) => { settings.current = settingsTrail(state?.routes[state.index ?? 0]?.name); }}>
          <Routes />
          <Reminders api={api} />
        </NavigationContainer>
      </FlowProvider>
    </SystemProvider>
  );
}

function FlowProvider({ api, children }: { api: SessionApi; children: ReactNode }) {
  const [budget, setBudget] = useState(NO_BUDGET);
  const [special, setSpecial] = useState(NO_SPECIAL);
  const reserve = useReserveDrafts();
  const [catalogResult, setCatalogResult] = useState<CatalogResult | null>(null);
  const [clientForm, setClientForm] = useState<Flow['clientForm']>(null);
  return <ShellContext.Provider value={{ api, budget, setBudget, special, setSpecial, reserve, clientForm, setClientForm, catalogResult, setCatalogResult }}>{children}</ShellContext.Provider>;
}

/** Tocar un aviso del teléfono abre su pedido, o Precios con la promoción de la fecha. */
function Reminders({ api }: { api: SessionApi }) {
  const go = useRef<{ order: (ids: readonly string[]) => void; date: (payload: { dateId?: string; name?: string }) => void }>({ order: () => {}, date: () => {} });
  go.current = {
    order: (ids) => {
      if (!api.orderData || !api.remindersAvailable || !api.preferences.reminders || !navigationRef.isReady()) return;
      const id = reminderDestination(ids, api.orderData.orders);
      navigationRef.dispatch(StackActions.popTo('Inicio', { screen: 'Pedidos' }));
      if (id) navigationRef.navigate('Pedido', { id });
    },
    date: (payload) => {
      const name = resolveSpecialDateOpenTarget(payload, api.specialDates.dates);
      if (!name || !navigationRef.isReady()) return;
      const state = navigationRef.getRootState();
      const home = state?.routes[0];
      if (!state || !home) return;
      const promo = { key: randomUUID(), name };
      // Conservar la pestaña de origen y abrir Ajustes → Precios en la misma acción de salida.
      navigationRef.resetRoot({ ...state, index: 2, routes: [
        home,
        { key: `Ajustes-${promo.key}`, name: 'Ajustes' },
        { key: `Precios-${promo.key}`, name: 'Precios', params: { promo } },
      ] });
    },
  };
  const ordersReady = api.phase === 'lista' && api.orderData !== null;
  useEffect(() => (ordersReady ? listenForOrderReminder((ids) => go.current.order(ids)) : undefined), [ordersReady]);
  const datesReady = api.phase === 'lista' && api.catalog !== null;
  useEffect(() => (datesReady ? listenForSpecialDateReminder((payload) => go.current.date(payload)) : undefined), [datesReady]);
  return null;
}

const styles = StyleSheet.create({ centered: { flex: 1, justifyContent: 'center' }, flex: { flex: 1, backgroundColor: background } });
