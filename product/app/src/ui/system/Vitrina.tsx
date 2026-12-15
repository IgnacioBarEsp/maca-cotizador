// Vitrina del sistema base (lote 2): cada componente en sus estados, en Día o Noche, con las variantes que Fable ya eligió
// (serif A · 400, aviso A · tinta, esqueleto B · pulso).
// Solo existe en desarrollo y QA (vitrinaGate.ts). Datos ficticios del veredicto: Ramo Luna, D1-0002, $480.00.
import { useFonts } from 'expo-font';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  Calculator, Check, ChevronRight, CircleAlert, CloudOff, Flower2, MapPin, MessageCircle, Minus, MoreVertical, Package, Pencil,
  Phone, Plus, Search, Settings, Share2, Trash2, Undo2, Users, X, type LucideIcon,
} from 'lucide-react-native';
import { formatMoney, parseMoney } from '../../catalog/format';
import { fontSources } from '../fontSources';
import { cappedSize, TITLE_MAX_SCALE } from '../textScale';
import { ActionFooter } from './ActionFooter';
import { AmountField } from './AmountField';
import { SheetPanel, SystemSheet } from './BottomSheet';
import { SystemButton } from './Button';
import { ActionChip, Chip, Segmented } from './Chips';
import { ConfirmPanel, ConfirmSheet } from './ConfirmSheet';
import { EmptyState } from './EmptyState';
import { Fab } from './Fab';
import { SystemIcon } from './Icon';
import { IconButton } from './IconButton';
import { ListRow } from './ListRow';
import { NavBar } from './NavBar';
import { Notice } from './Notice';
import { Paper } from './Paper';
import { AgendaRow, MoneyLabel, ORDER_STATES, StatusPill, StatusRow, type OrderState } from './Pills';
import { SaveIndicator, saveIndicatorLook } from './SaveIndicator';
import { SearchCreateRow, SystemSearch } from './SearchField';
import { SkeletonRows } from './Skeleton';
import { Stepper } from './Stepper';
import { Surface } from './Surface';
import { SystemProvider, useSystem } from './SystemProvider';
import { SystemField } from './TextField';
import { ToastProvider, UndoToast, useToast } from './Toast';
import { TopBar } from './TopBar';
import { heights, motionTokens, palettes, radii, spacing } from './tokens';
import { readVitrinaState, SECTIONS, writeVitrinaState, type Section, type VitrinaState } from './vitrinaGate';

const SECTION_NAMES: Record<Section, string> = {
  tokens: 'Tokens', botones: 'Botones', pie: 'Pie de acción', campo: 'Campo', buscador: 'Buscador', hoja: 'Hoja',
  confirmacion: 'Confirmación', aviso: 'Aviso', vacio: 'Vacío', esqueleto: 'Esqueleto', pildoras: 'Píldoras', guardado: 'Guardado',
  navegacion: 'Navegación', iconos: 'Íconos', chips: 'Chips y segmentos', lista: 'Fila de lista', importe: 'Importe grande',
};

function initialState(): VitrinaState {
  return readVitrinaState(Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '');
}

export function Vitrina() {
  const [fontsReady, fontError] = useFonts(fontSources);
  const [state, setState] = useState<VitrinaState>(initialState);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.history.replaceState(null, '', writeVitrinaState(state));
  }, [state]);
  if (!fontsReady && !fontError) return null;
  return (
    <SafeAreaProvider>
      <SystemProvider scheme={state.scheme} reducedMotion={state.reduced}>
        <ToastProvider>
          <Page state={state} onChange={setState} />
        </ToastProvider>
      </SystemProvider>
    </SafeAreaProvider>
  );
}

function Page({ state, onChange }: { state: VitrinaState; onChange: (next: VitrinaState) => void }) {
  const { c, t } = useSystem();
  const set = (patch: Partial<VitrinaState>) => onChange({ ...state, ...patch });
  const footerSection = state.section === 'pie';
  // En la web el fondo de la página también toma el tema: sin esto, bajo el contenido quedaba una franja crema en Noche.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = c.paperBottom;
    document.body.style.backgroundColor = c.paperBottom;
  }, [c.paperBottom]);
  return (
    <Paper style={styles.root}>
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.page} testID="vitrina">
        {state.controls ? (
          <>
          <Text style={[t.screenTitle, { color: c.ink }]} accessibilityRole="header">Vitrina · sistema base</Text>
          <Text style={[t.meta, { color: c.meta }]}>Lote 2 · especificación de Fable · datos ficticios</Text>
          <Switch label="Tema" value={state.scheme} options={[['dia', 'Día'], ['noche', 'Noche']]} onChange={(scheme) => set({ scheme: scheme as VitrinaState['scheme'] })} />
          <Switch label="Movimiento" value={state.reduced === undefined ? 'sistema' : state.reduced ? '1' : '0'} options={[['sistema', 'Como el sistema'], ['0', 'Normal'], ['1', 'Reducido']]}
            onChange={(v) => set({ reduced: v === 'sistema' ? undefined : v === '1' })} />
          <Switch label="Sección" value={state.section} options={SECTIONS.map((s) => [s, SECTION_NAMES[s]] as [string, string])} onChange={(section) => set({ section: section as Section })} />
          </>
        ) : (
          <Text style={[t.meta, { color: c.meta }]}>
            Vitrina · {state.scheme === 'dia' ? 'Día' : 'Noche'}{state.reduced ? ' · movimiento reducido' : ''}
          </Text>
        )}
        <View style={[styles.divider, { backgroundColor: c.line }]} />
        <Text style={[t.cardTitle, { color: c.ink }]} accessibilityRole="header">{SECTION_NAMES[state.section]}</Text>
        <SectionBody section={state.section} />
      </ScrollView>
      {footerSection ? <ActionFooter label="Falta" figure="$480.00" action={{ label: 'Cobrar', onPress: () => undefined }} /> : null}
    </SafeAreaView>
    </Paper>
  );
}

function Switch({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.switch} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map(([id, name]) => {
          const on = id === value;
          return (
            <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${label}: ${name}`} onPress={() => onChange(id)}
              style={[styles.chip, { backgroundColor: on ? c.pizarraSoft : c.skeleton }]}>
              <Text style={[on ? t.metaStrong : t.meta, { color: on ? c.pizarra : c.ink }]}>{on ? `✓ ${name}` : name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Caption({ children }: { children: ReactNode }) {
  const { c, t } = useSystem();
  return <Text style={[t.label, styles.caption, { color: c.meta }]}>{children}</Text>;
}

const noop = () => undefined;

function SectionBody({ section }: { section: Section }) {
  switch (section) {
    case 'tokens': return <Tokens />;
    case 'botones': return <Buttons />;
    case 'pie': return <Footers />;
    case 'campo': return <Fields />;
    case 'buscador': return <Searches />;
    case 'hoja': return <Sheets />;
    case 'confirmacion': return <Confirms />;
    case 'aviso': return <Toasts />;
    case 'vacio': return <Empties />;
    case 'esqueleto': return <Skeletons />;
    case 'pildoras': return <PillsShow />;
    case 'guardado': return <Saving />;
    case 'navegacion': return <Navigation />;
    case 'iconos': return <Icons />;
    case 'chips': return <ChipsShow />;
    case 'lista': return <Lists />;
    case 'importe': return <Amounts />;
  }
}

function Tokens() {
  const { c, t, scheme } = useSystem();
  const swatches = Object.entries(palettes[scheme]).filter(([, value]) => value.startsWith('#'));
  return (
    <View style={styles.stack}>
      <Caption>Color · {scheme === 'dia' ? 'Día' : 'Noche'}</Caption>
      <View style={styles.swatches}>
        {swatches.map(([name, value]) => (
          <View key={name} style={styles.swatch}>
            <View style={[styles.swatchColor, { backgroundColor: value, borderColor: c.line }]} />
            <Text style={[t.meta, styles.swatchName, { color: c.ink }]}>{name}</Text>
            <Text style={[t.meta, { color: c.meta }]}>{value}</Text>
          </View>
        ))}
      </View>
      <Caption>Tipografía</Caption>
      <Text style={[t.hero, { color: c.ink, fontSize: cappedSize(34, TITLE_MAX_SCALE), lineHeight: undefined }]} maxFontSizeMultiplier={TITLE_MAX_SCALE}>$1,040.00</Text>
      <Text style={[t.screenTitle, { color: c.ink }]}>Pedidos de hoy</Text>
      <Text style={[t.cardTitle, { color: c.ink }]}>Ramo Luna · Chico</Text>
      <Text style={[t.footerFigure, { color: c.figure }]}>$480.00</Text>
      <Text style={[t.sheetTitle, { color: c.ink }]}>Anotar pago</Text>
      <Text style={[t.rowTitle, { color: c.ink }]}>Ramo Luna · título de fila 16</Text>
      <Text style={[t.body, { color: c.ink }]}>Cuerpo 15/21: 4 rosas rojas en papel kraft.</Text>
      <Text style={[t.meta, { color: c.meta }]}>Meta 13/18 · Lo anotó tu socia</Text>
      <Text style={[t.button, { color: c.ink }]}>Botón lleno 17/22 · Registrar pago</Text>
      <Text style={[t.action, { color: c.ink }]}>Acción 16/22 en 500 · Completar anticipo</Text>
      <Text style={[t.state, { color: c.ink }]}>Estado 13/18 en 600 · En camino</Text>
      <Text style={[t.label, { color: c.meta }]}>Etiqueta 13/16 en 500 · Importe</Text>
      <Text style={[t.rowFigure, { color: c.figure }]}>$480.00 · cifra de fila en Caslon tabular</Text>
      <Caption>Radios y alturas</Caption>
      <View style={styles.row}>
        {([['control 4', radii.control], ['tarjeta 16', radii.card], ['hoja 24', radii.sheet]] as const).map(([name, r]) => (
          <View key={name} style={[styles.radius, { borderRadius: r, backgroundColor: c.surface }]}>
            <Text style={[t.meta, { color: c.ink }]}>{name}</Text>
          </View>
        ))}
      </View>
      <Text style={[t.meta, { color: c.meta }]}>
        Toque {heights.touch} · campo y botón {heights.field} · fila {heights.row} · barra {heights.bar} · fila de pedido {heights.orderRow} · pie {heights.footer} · flotante {heights.fab} · relleno de lista {heights.listBottom}
      </Text>
      <Text style={[t.meta, { color: c.meta }]}>
        Movimiento: estado {motionTokens.state} ms · presión {motionTokens.press} ms a {motionTokens.pressScale} · hoja resorte 20/220 (web {motionTokens.sheetWeb} ms) · salida {motionTokens.exit} · velo {motionTokens.veil} · aviso {motionTokens.toastEnter} ms y {motionTokens.toastLife / 1000} s · reducido {motionTokens.reduced} ms
      </Text>
    </View>
  );
}

function Buttons() {
  const [saves, setSaves] = useState(0);
  const [taps, setTaps] = useState(0);
  // Guardado de muestra de 1.5 s: cuenta cada llamada al empezar, para ver que ni dos toques ni Enter repetido escriben dos veces.
  const slowSave = () => { setSaves((n) => n + 1); return new Promise<void>((done) => setTimeout(done, 1500)); };
  return (
    <View style={styles.stack}>
      <Caption>Primario</Caption>
      <SystemButton label="Registrar $480.00 en efectivo" onPress={noop} />
      <Caption>Secundario</Caption>
      <SystemButton level="secundario" label="Ver comprobante" onPress={noop} />
      <Caption>Terciario</Caption>
      <SystemButton level="terciario" label="Cancelar" onPress={noop} inline />
      <Caption>Destructivo en menú</Caption>
      <SystemButton level="terciario" destructive icon={Trash2} label="Borrar…" onPress={noop} inline />
      <Caption>Destructivo lleno (solo en su confirmación)</Caption>
      <SystemButton destructive label="Borrar Ramo Luna" onPress={noop} />
      <Caption>Deshabilitado con causa</Caption>
      <SystemButton label="Guardar pedido" disabled reason="Falta la fecha de entrega" onPress={noop} />
      <Caption>Registrando: un guardado de 1.5 s; tocar otra vez o repetir Enter no escribe dos veces</Caption>
      <SystemButton label="Registrar $480.00 en efectivo" accessibilityLabel="Registrar $480.00 en efectivo, muestra lenta" onPress={slowSave} />
      <Caption>{`Pagos anotados: ${saves}`}</Caption>
      <Caption>Acción inmediata: mantener Enter apretado cuenta una sola vez</Caption>
      <SystemButton level="secundario" label="Sumar un ramo" onPress={() => setTaps((n) => n + 1)} />
      <Caption>{`Ramos sumados: ${taps}`}</Caption>
      <Caption>Con ícono</Caption>
      <SystemButton level="secundario" icon={Plus} label="Pedido" accessibilityLabel="Nuevo pedido" onPress={noop} />
    </View>
  );
}

function Footers() {
  const toast = useToast();
  return (
    <View style={styles.stack}>
      <Caption>El aviso flota encima del pie fijo, nunca sobre «Cobrar»</Caption>
      <SystemButton level="secundario" label="Mostrar el aviso sobre el pie" onPress={() => toast.show({ text: 'Pago de $480.00 anotado · Saldo $0.00', onUndo: noop })} />
      <Caption>Cobro (fijo abajo de la pantalla)</Caption>
      <Caption>Pagado · Marcar entregado</Caption>
      <View style={styles.frame}>
        <ActionFooter inline label="Pagado" figure="$520.00" action={{ label: 'Marcar entregado', onPress: noop }} />
      </View>
      <Caption>Editor de cotización</Caption>
      <View style={styles.frame}>
        {/* Como el pie real del editor: la cifra arriba y «Ganas» en salvia con su importe en Caslon (1A, §2.10). */}
        <ActionFooter inline figure="$1,040.00" detail="Ganas $640.00" detailTone="salvia" action={{ label: 'Ver para enviar', onPress: noop }} />
      </View>
      <Caption>Deshabilitado con causa</Caption>
      <View style={styles.frame}>
        <ActionFooter inline label="Total" figure="$520.00" action={{ label: 'Guardar pedido', disabled: true, reason: 'Falta la fecha de entrega', onPress: noop }} />
      </View>
      <View style={{ height: 120 }} />
    </View>
  );
}

function Fields() {
  const [amount, setAmount] = useState('480');
  const [name, setName] = useState('');
  const toMoney = (text: string) => { const cents = parseMoney(text); return cents === null ? text : formatMoney(cents).slice(1); };
  return (
    <View style={styles.stack}>
      <SystemField label="Nombre de la clienta" value={name} onChangeText={setName} placeholder="Florista ficticia" />
      <SystemField label="Recibe" value="Destinataria ficticia" onChangeText={noop} showFocus />
      <SystemField label="Importe" value={amount} onChangeText={setAmount} prefix="$" inputMode="decimal" format={toMoney} hint="Quedará saldo $0.00" />
      <SystemField label="Precio del insumo" value="100.00" onChangeText={noop} prefix="$" suffix="c/tallo" inputMode="decimal" />
      <SystemField label="Teléfono" value="55 0000" onChangeText={noop} error="Faltan 4 números." inputMode="tel" />
      <SystemField label="Folio" value="D1-0002" onChangeText={noop} readOnly />
      <SystemField label="Hora de entrega" value="" onChangeText={noop} placeholder="Elige primero la fecha" editable={false} />
    </View>
  );
}

function Searches() {
  const [text, setText] = useState('Luna');
  return (
    <View style={styles.stack}>
      <Caption>Vacío</Caption>
      <SystemSearch value="" onChangeText={noop} placeholder="Buscar ramo o insumo" />
      <Caption>Con texto y ×</Caption>
      <SystemSearch value={text} onChangeText={setText} placeholder="Buscar ramo o insumo" />
      <Caption>Con foco</Caption>
      <SystemSearch value="ros" onChangeText={noop} placeholder="Buscar ramo o insumo" showFocus />
      <Caption>Sin resultados: la fila de crear, pegada al buscador</Caption>
      <View>
        <SystemSearch value="zzzz" onChangeText={noop} placeholder="Buscar ramo o insumo" />
        <SearchCreateRow query="zzzz" onPress={noop} />
      </View>
    </View>
  );
}

function PaymentBody() {
  return (
    <View style={styles.stack}>
      <View style={styles.alignStart}><MoneyLabel money={{ kind: 'falta', cents: 48000 }} /></View>
      <SystemField label="Importe" value="480.00" onChangeText={noop} prefix="$" inputMode="decimal" hint="Quedará saldo $0.00" />
    </View>
  );
}

function Sheets() {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.stack}>
      <Caption>Hoja en línea (asa, título, ×, pie)</Caption>
      <SheetPanel title="Anotar pago" onClose={noop} footer={<SystemButton label="Registrar $480.00 en efectivo" onPress={noop} />}>
        <PaymentBody />
      </SheetPanel>
      <SystemButton level="secundario" label="Abrir la hoja con velo y resorte" onPress={() => setOpen(true)} />
      <SystemSheet open={open} title="Anotar pago" onClose={() => setOpen(false)}
        footer={<SystemButton label="Registrar $480.00 en efectivo" onPress={() => setOpen(false)} />}>
        <PaymentBody />
      </SystemSheet>
    </View>
  );
}

function Confirms() {
  const [open, setOpen] = useState(false);
  const props = { question: '¿Borrar Ramo Luna?', consequence: 'Se borra el ramo. Sus 2 cotizaciones enviadas conservan el precio.', confirmLabel: 'Borrar Ramo Luna' };
  // Borrado de muestra que tarda 4 s, para ver que mientras dice «Borrando…» ninguna salida cierra la hoja.
  const slowDelete = () => new Promise<void>((done) => setTimeout(() => { done(); setOpen(false); }, 4000));
  // Borrado de muestra que falla como `api.change`: tarda 1 s y se cumple con `null`.
  const failingDelete = () => new Promise<null>((done) => setTimeout(() => done(null), 1000));
  return (
    <View style={styles.stack}>
      <Caption>Confirmación en línea</Caption>
      <ConfirmPanel {...props} onConfirm={noop} onCancel={noop} />
      <Caption>Cuando el borrado falla (sin red): lo dice debajo del botón y se quita al reintentar</Caption>
      <View testID="confirmacion-que-falla">
        <ConfirmPanel {...props} onConfirm={failingDelete} onCancel={noop} />
      </View>
      <SystemButton level="secundario" label="Abrir la confirmación" onPress={() => setOpen(true)} />
      <ConfirmSheet open={open} {...props} onConfirm={slowDelete} onCancel={() => setOpen(false)} />
    </View>
  );
}

function Toasts() {
  const toast = useToast();
  return (
    <View style={styles.stack}>
      <Caption>Banda: pizarra, ocre y terracota; con acción</Caption>
      <Notice text="Lía Ficticia · desde hoy" />
      <Notice tone="ocre" text="Falta elegir a la clienta." />
      <Notice tone="terracota" text="No pudimos completar este cambio. Intenta de nuevo." />
      <Notice text="Guardamos la imagen. El texto quedó copiado; pégalo en el chat" action={{ label: 'Deshacer', onPress: noop }} />
      <Caption>Aviso con «Deshacer» (dura 5 s)</Caption>
      <UndoToast text="Pago de $480.00 anotado · Saldo $0.00" onUndo={noop} />
      <UndoToast text="Ramo Luna archivado" onUndo={noop} />
      <Caption>Mensaje largo: dos renglones completos, sin «…», y «Deshacer» a la derecha</Caption>
      <UndoToast text="Ramo Luna archivado con 2 cotizaciones" onUndo={noop} />
      <Caption>Texto que no respeta los dos renglones: no se corta; se corrige el texto</Caption>
      <UndoToast text="Ramo Luna archivado con sus 2 cotizaciones enviadas" onUndo={noop} />
      <SystemButton level="secundario" label="Mostrar el aviso flotante" onPress={() => toast.show({ text: 'Ramo Luna archivado', onUndo: noop })} />
    </View>
  );
}

function Empties() {
  return (
    <View style={styles.stack}>
      <EmptyState kind="primer-uso" title="Tu catálogo está vacío" body="Agrega tu primer ramo o carga tu lista de Excel." action={{ label: 'Agregar mi primer ramo', onPress: noop }} secondary={{ label: 'Cargar desde Excel', onPress: noop }} />
      <EmptyState kind="sin-entregas" title="Hoy no hay entregas" body="Mañana tienes 3 pedidos." action={{ label: 'Ver mañana', onPress: noop }} />
    </View>
  );
}

function Skeletons() {
  return (
    <View style={styles.stack}>
      <Caption>Filas de pedido</Caption>
      <SkeletonRows kind="fila" count={3} active />
      <Caption>Tarjetas de catálogo</Caption>
      <SkeletonRows kind="tarjeta" count={2} active />
    </View>
  );
}

function PillsShow() {
  const [state, setState] = useState<OrderState>('En camino');
  const [open, setOpen] = useState(false);
  const { c, t } = useSystem();
  return (
    <View style={styles.stack}>
      <Caption>Estado: glifo y palabra en tinta, sin caja; Cancelado con trazo punteado</Caption>
      <View style={styles.wrap}>{ORDER_STATES.map((s) => <StatusPill key={s} state={s} />)}</View>
      <Caption>Dinero: la palabra lleva el color y la cifra va en Caslon; «Sin anticipo» en ocre, sin caja</Caption>
      <View style={styles.wrap}>
        <MoneyLabel money={{ kind: 'falta', cents: 48000 }} />
        <MoneyLabel money={{ kind: 'pagado' }} />
        <MoneyLabel money={{ kind: 'sin-anticipo' }} />
      </View>
      <Caption>En la agenda</Caption>
      <View>
        <AgendaRow hour="11:20" name="Ramo Luna" state="En camino" money={{ kind: 'falta', cents: 48000 }} client="Florista ficticia" mode="Envío" onPress={noop} />
        <AgendaRow hour="18:30" name="Ramo Jardín" state="Listo" money={{ kind: 'pagado' }} client="Clienta ficticia" mode="Envío" onPress={noop} />
        <AgendaRow hour="Sin hora" name="Ramo Atardecer" state="Apartado" money={{ kind: 'falta', cents: 52000 }} client="Destinataria ficticia" mode="Recoge en tienda" noDeposit onPress={noop} />
      </View>
      <Caption>En el detalle, en lugar del riel de pasos</Caption>
      <StatusRow state={state} onPress={() => setOpen(true)} />
      <SystemSheet open={open} title="Estado del pedido" onClose={() => setOpen(false)}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Estado del pedido">
          {ORDER_STATES.filter((s) => s !== 'Cancelado').map((s) => (
            <Pressable key={s} accessibilityRole="radio" accessibilityState={{ checked: s === state }} accessibilityLabel={s}
              onPress={() => { setState(s); setOpen(false); }} style={[styles.choice, { borderBottomColor: c.line }]}>
              <Text style={[s === state ? t.rowTitle : t.body, { color: c.ink }]}>{s}</Text>
              {s === state ? <Text style={[t.rowTitle, { color: c.pizarra }]}>✓</Text> : null}
            </Pressable>
          ))}
        </View>
      </SystemSheet>
    </View>
  );
}

function Saving() {
  return (
    <View style={styles.stack}>
      <SaveIndicator state={{ kind: 'guardado' }} onPress={noop} />
      <SaveIndicator state={{ kind: 'por-guardar', local: 2 }} onPress={noop} />
      <SaveIndicator state={{ kind: 'sin-conexion', local: 0 }} onPress={noop} />
      <Caption>{saveIndicatorLook({ kind: 'sin-conexion', local: 0 }).detail}</Caption>
      <SaveIndicator state={{ kind: 'sin-conexion', local: 2 }} onPress={noop} />
      <SaveIndicator state={{ kind: 'por-resolver', count: 3 }} onPress={noop} />
      <SaveIndicator state={{ kind: 'por-resolver', count: 3, offline: true }} onPress={noop} />
      <SaveIndicator state={{ kind: 'comprobando' }} onPress={noop} />
      <SaveIndicator state={{ kind: 'sin-cuenta' }} onPress={noop} />
    </View>
  );
}

// Las cinco raíces de la app (Fable R2, ajuste 3): no hay «Agenda» ni «Caja».
const ROOTS = [
  { key: 'cotizar', label: 'Cotizar', icon: Calculator },
  { key: 'pedidos', label: 'Pedidos', icon: Package },
  { key: 'clientas', label: 'Clientas', icon: Users },
  { key: 'catalogo', label: 'Catálogo', icon: Flower2 },
  { key: 'ajustes', label: 'Ajustes', icon: Settings },
] as const;

function Navigation() {
  const [active, setActive] = useState<string>('pedidos');
  return (
    <View style={styles.stack}>
      <Caption>Barra inferior: 5 raíces, 64 más el área segura</Caption>
      <View style={styles.frame}>
        <NavBar items={ROOTS} active={active} onSelect={setActive} />
      </View>
      <Caption>Con aviso en Pedidos (ocre) y un problema en Ajustes (terracota)</Caption>
      <View style={styles.frame}>
        <NavBar items={ROOTS.map((r) => (r.key === 'pedidos' ? { ...r, dot: 'ocre' as const } : r.key === 'ajustes' ? { ...r, dot: 'terracota' as const } : r))} active="catalogo" onSelect={noop} />
      </View>
      <Caption>Barra superior: «‹ Regreso», el título y la acción al mismo centro</Caption>
      <View style={styles.frame}>
        <TopBar backLabel="Cotizar" onBack={noop} title="Por responder" trailing={<IconButton icon={MoreVertical} label="Acciones" onPress={noop} />} />
      </View>
      <Caption>Sin acción: guarda su hueco para que el título no se corra</Caption>
      <View style={styles.frame}>
        <TopBar backLabel="Cotización" onBack={noop} title="Apartar pedido" />
      </View>
      <Caption>Botón de ícono de 48</Caption>
      <View style={styles.row}>
        <IconButton icon={Share2} label="Compartir" onPress={noop} />
        <IconButton icon={Pencil} label="Editar" onPress={noop} />
        <IconButton icon={MoreVertical} label="Más opciones" onPress={noop} tone="meta" />
      </View>
      <Caption>Botón flotante de 56 (al 200 % queda solo el ícono)</Caption>
      <Fab icon={Plus} label="Pedido" onPress={noop} />
    </View>
  );
}

const ICONS: [string, LucideIcon][] = [
  ['Cotizar', Calculator], ['Pedidos', Package], ['Clientas', Users], ['Catálogo', Flower2], ['Ajustes', Settings],
  ['Buscar', Search], ['Cerrar', X], ['Listo', Check], ['Abrir', ChevronRight], ['Agregar', Plus], ['Menos', Minus],
  ['Papelera', Trash2], ['Deshacer', Undo2], ['Editar', Pencil], ['Compartir', Share2], ['Más', MoreVertical],
  ['Llamar', Phone], ['WhatsApp', MessageCircle], ['Mapa', MapPin], ['Sin conexión', CloudOff], ['Problema', CircleAlert],
];

function Icons() {
  const { c, t } = useSystem();
  return (
    <View style={styles.stack}>
      <Caption>Lucide, una sola familia: 24 de lado, trazo 1.75, en tinta</Caption>
      <View style={styles.wrap}>
        {ICONS.map(([name, icon]) => (
          <View key={name} style={styles.iconCell}>
            <SystemIcon icon={icon} color={c.ink} />
            <Text style={[t.meta, styles.center, { color: c.meta }]}>{name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ChipsShow() {
  const [time, setTime] = useState('12:00');
  const [size, setSize] = useState<'chico' | 'mediano' | 'grande'>('mediano');
  const [mode, setMode] = useState<'envio' | 'recoge'>('envio');
  return (
    <View style={styles.stack}>
      <Caption>Chip elegible: tonal; elegido en pizarra con palomita</Caption>
      <View style={styles.wrap}>
        {['10:00', '12:00', '14:00', '16:00'].map((h) => <Chip key={h} label={h} selected={h === time} onPress={() => setTime(h)} />)}
      </View>
      <Caption>Chip de acción tonal (contacto); no es un cuarto nivel de botón</Caption>
      <View style={styles.wrap}>
        <ActionChip icon={Phone} label="Llamar" onPress={noop} />
        <ActionChip icon={MessageCircle} label="WhatsApp" onPress={noop} />
        <ActionChip icon={MapPin} label="Mapa" onPress={noop} />
      </View>
      <Caption>Control segmentado</Caption>
      <Segmented label="Tamaño" value={size} onChange={setSize}
        options={[{ value: 'chico', label: 'Chico' }, { value: 'mediano', label: 'Mediano' }, { value: 'grande', label: 'Grande' }]} />
      <Segmented label="Entrega" value={mode} onChange={setMode}
        options={[{ value: 'envio', label: 'Envío' }, { value: 'recoge', label: 'Recoge en tienda' }]} />
    </View>
  );
}

function Lists() {
  const [stems, setStems] = useState(4);
  return (
    <View style={styles.stack}>
      <Caption>Superficie: la tarjeta del sistema que agrupa filas</Caption>
      <Surface>
        <ListRow title="Rosas rojas" meta="12 tallos" value="$300.00" />
        <ListRow title="Eucalipto" meta="3 varitas" value="$45.00" />
      </Surface>
      <Caption>Fila de lista: 56, línea inferior, sin caja</Caption>
      <View>
        <ListRow title="Rosa roja" meta="4 tallos · $100.00 c/tallo" value="$400.00" onPress={noop} chevron />
        <ListRow title="Papel kraft" meta="1 pliego" value="$15.00" onPress={noop} chevron />
        <ListRow title="Folio" value="D1-0002" />
      </View>
      <Caption>Selector − y +</Caption>
      <Stepper label="Tallos" value={stems} onChange={setStems} min={1} max={24} unit="tallos" />
    </View>
  );
}

function Amounts() {
  const [price, setPrice] = useState('1,040.00');
  const [paid, setPaid] = useState('480.00');
  return (
    <View style={styles.stack}>
      <AmountField label="Precio" value={price} onChangeText={setPrice} hint="Te cuesta $400.00 · ganas $640.00" />
      <AmountField label="Importe" value={paid} onChangeText={setPaid} hint="Quedará saldo $0.00" showFocus />
      <AmountField label="Importe" value="" onChangeText={noop} error="Escribe cuánto te pagaron." />
    </View>
  );
}

const styles = StyleSheet.create({
  alignStart: { alignSelf: 'flex-start' },
  root: { flex: 1 },
  page: { padding: spacing.page, paddingBottom: heights.listBottom + 72, gap: spacing.s12 },
  switch: { gap: spacing.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  // Chips con relleno tonal y sin contorno (§3, regla 2).
  chip: { minHeight: heights.touch, paddingHorizontal: spacing.s12, borderRadius: radii.pill, justifyContent: 'center' },
  divider: { height: 1, marginVertical: spacing.s8 },
  caption: { marginTop: spacing.s8 },
  stack: { gap: spacing.s12 },
  swatches: { gap: spacing.s4 },
  swatch: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.s12, minHeight: 40 },
  swatchColor: { width: 40, height: 32, borderRadius: radii.thumb, borderWidth: 1 },
  swatchName: { flexGrow: 1 },
  row: { flexDirection: 'row', gap: spacing.s8, flexWrap: 'wrap' },
  radius: { width: 96, height: 64, alignItems: 'center', justifyContent: 'center' },
  frame: { borderRadius: radii.card, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  iconCell: { minWidth: 76, maxWidth: '100%', paddingHorizontal: spacing.s4, minHeight: heights.touch + 24, alignItems: 'center', gap: spacing.s4 },
  center: { textAlign: 'center' },
  choice: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
});
