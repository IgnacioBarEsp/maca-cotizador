// Vitrina del sistema base (lote 2): cada componente en sus estados, en Día o Noche, con las variantes que Fable elige.
// Solo existe en desarrollo y QA (vitrinaGate.ts). Datos ficticios del veredicto: Ramo Luna, D1-0002, $480.00.
import { LibreCaslonText_700Bold } from '@expo-google-fonts/libre-caslon-text';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Trash2 } from 'lucide-react-native';
import { formatMoney, parseMoney } from '../../catalog/format';
import { fontSources } from '../fontSources';
import { cappedSize, TITLE_MAX_SCALE } from '../textScale';
import { ActionFooter } from './ActionFooter';
import { SheetPanel, SystemSheet } from './BottomSheet';
import { SystemButton } from './Button';
import { ConfirmPanel, ConfirmSheet } from './ConfirmSheet';
import { EmptyState } from './EmptyState';
import { MoneyPill, ORDER_STATES, StatusPill } from './Pills';
import { SaveIndicator } from './SaveIndicator';
import { SystemSearch } from './SearchField';
import { SkeletonRows } from './Skeleton';
import { SystemProvider, useSystem, type Variants } from './SystemProvider';
import { SystemField } from './TextField';
import { ToastProvider, UndoToast, useToast } from './Toast';
import { heights, motionTokens, palettes, radii, spacing } from './tokens';
import { readVitrinaState, SECTIONS, writeVitrinaState, type Section, type VitrinaState } from './vitrinaGate';

const SECTION_NAMES: Record<Section, string> = {
  tokens: 'Tokens', botones: 'Botones', pie: 'Pie de acción', campo: 'Campo', buscador: 'Buscador', hoja: 'Hoja',
  confirmacion: 'Confirmación', aviso: 'Aviso', vacio: 'Vacío', esqueleto: 'Esqueleto', pildoras: 'Píldoras', guardado: 'Guardado',
};

/** Qué variante pertenece a qué sección, para mostrar solo el interruptor que importa. */
const VARIANT_SWITCHES: { key: keyof Variants; name: string; options: readonly [string, string][]; sections: readonly Section[] }[] = [
  { key: 'serif', name: 'Serif', options: [['regular', 'A · 400'], ['bold', 'B · 700']], sections: ['tokens', 'pie', 'hoja', 'confirmacion', 'vacio'] },
  { key: 'toast', name: 'Aviso', options: [['A', 'A · tinta'], ['B', 'B · superficie']], sections: ['aviso'] },
  { key: 'saveIndicator', name: 'Indicador', options: [['A', 'A · píldora'], ['B', 'B · ícono']], sections: ['guardado'] },
  { key: 'skeleton', name: 'Esqueleto', options: [['A', 'A · brillo'], ['B', 'B · pulso']], sections: ['esqueleto'] },
  { key: 'statusTone', name: 'Estados', options: [['A', 'A · por familia'], ['B', 'B · pizarra']], sections: ['pildoras'] },
];

function initialState(): VitrinaState {
  return readVitrinaState(Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '');
}

export function Vitrina() {
  const [fontsReady, fontError] = useFonts({ ...fontSources, LibreCaslonText_700Bold });
  const [state, setState] = useState<VitrinaState>(initialState);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.history.replaceState(null, '', writeVitrinaState(state));
  }, [state]);
  if (!fontsReady && !fontError) return null;
  return (
    <SafeAreaProvider>
      <SystemProvider scheme={state.scheme} variants={state.variants} reducedMotion={state.reduced}>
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
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.page} testID="vitrina">
        {state.controls ? (
          <>
          <Text style={[t.screenTitle, { color: c.ink }]} accessibilityRole="header">Vitrina · sistema base</Text>
          <Text style={[t.meta, { color: c.meta }]}>Lote 2 · especificación de Fable · datos ficticios</Text>
          <Switch label="Tema" value={state.scheme} options={[['dia', 'Día'], ['noche', 'Noche']]} onChange={(scheme) => set({ scheme: scheme as VitrinaState['scheme'] })} />
          <Switch label="Movimiento" value={state.reduced ? '1' : '0'} options={[['0', 'Normal'], ['1', 'Reducido']]} onChange={(v) => set({ reduced: v === '1' })} />
          <Switch label="Sección" value={state.section} options={SECTIONS.map((s) => [s, SECTION_NAMES[s]] as [string, string])} onChange={(section) => set({ section: section as Section })} />
          {VARIANT_SWITCHES.filter((sw) => sw.sections.includes(state.section)).map((sw) => (
            <Switch key={sw.key} label={`Variante · ${sw.name}`} value={state.variants[sw.key]} options={sw.options}
              onChange={(value) => set({ variants: { ...state.variants, [sw.key]: value } as Variants })} />
          ))}
          </>
        ) : (
          <Text style={[t.meta, { color: c.meta }]}>
            Vitrina · {state.scheme === 'dia' ? 'Día' : 'Noche'}{state.reduced ? ' · movimiento reducido' : ''}
            {VARIANT_SWITCHES.filter((sw) => sw.sections.includes(state.section))
              .map((sw) => ` · ${sw.name} ${sw.options.find(([id]) => id === state.variants[sw.key])?.[1] ?? ''}`).join('')}
          </Text>
        )}
        <View style={[styles.divider, { backgroundColor: c.line }]} />
        <Text style={[t.cardTitle, { color: c.ink }]} accessibilityRole="header">{SECTION_NAMES[state.section]}</Text>
        <SectionBody section={state.section} />
      </ScrollView>
      {footerSection ? <ActionFooter label="Falta" figure="$480.00" action={{ label: 'Cobrar', onPress: () => undefined }} /> : null}
    </SafeAreaView>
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
              style={[styles.chip, { borderColor: on ? c.selectedBorder : c.fieldBorder, backgroundColor: on ? c.selected : 'transparent' }]}>
              <Text style={[t.metaStrong, { color: c.ink }]}>{name}</Text>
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
            <Text style={[t.meta, t.money, { color: c.meta }]}>{value}</Text>
          </View>
        ))}
      </View>
      <Caption>Tipografía</Caption>
      <Text style={[t.hero, { color: c.ink, fontSize: cappedSize(34, TITLE_MAX_SCALE), lineHeight: undefined }]} maxFontSizeMultiplier={TITLE_MAX_SCALE}>$1,040.00</Text>
      <Text style={[t.screenTitle, { color: c.ink }]}>Pedidos de hoy</Text>
      <Text style={[t.cardTitle, { color: c.ink }]}>Ramo Luna · Chico</Text>
      <Text style={[t.footerFigure, { color: c.ink }]}>$480.00</Text>
      <Text style={[t.sheetTitle, { color: c.ink }]}>Anotar pago</Text>
      <Text style={[t.rowTitle, { color: c.ink }]}>Ramo Luna · título de fila 16</Text>
      <Text style={[t.body, { color: c.ink }]}>Cuerpo 15/21: 4 rosas rojas en papel kraft.</Text>
      <Text style={[t.meta, { color: c.meta }]}>Meta 13/18 · Lo anotó tu socia</Text>
      <Caption>Radios y alturas</Caption>
      <View style={styles.row}>
        {([['campo 14', radii.field], ['tarjeta 16', radii.card], ['hoja 24', radii.sheet]] as const).map(([name, r]) => (
          <View key={name} style={[styles.radius, { borderRadius: r, borderColor: c.fieldBorder, backgroundColor: c.surface }]}>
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
  const [busy, setBusy] = useState(false);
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
      <Caption>Registrando (toca para alternar)</Caption>
      <SystemButton label="Registrar $480.00 en efectivo" busy={busy} onPress={noop} />
      <SystemButton level="terciario" inline label={busy ? 'Terminar' : 'Simular guardado'} onPress={() => setBusy((b) => !b)} />
      <Caption>Con ícono</Caption>
      <SystemButton level="secundario" icon={Plus} label="Pedido" accessibilityLabel="Nuevo pedido" onPress={noop} />
    </View>
  );
}

function Footers() {
  const { c } = useSystem();
  return (
    <View style={styles.stack}>
      <Caption>Cobro (fijo abajo de la pantalla)</Caption>
      <Caption>Pagado · Marcar entregado</Caption>
      <View style={[styles.frame, { borderColor: c.line }]}>
        <ActionFooter label="Pagado" figure="$520.00" action={{ label: 'Marcar entregado', onPress: noop }} />
      </View>
      <Caption>Editor de cotización</Caption>
      <View style={[styles.frame, { borderColor: c.line }]}>
        <ActionFooter label="ganas $640.00" figure="$1,040.00" action={{ label: 'Ver para enviar', onPress: noop }} />
      </View>
      <Caption>Deshabilitado con causa</Caption>
      <View style={[styles.frame, { borderColor: c.line }]}>
        <ActionFooter label="Total" figure="$520.00" action={{ label: 'Guardar pedido', disabled: true, reason: 'Falta la fecha de entrega', onPress: noop }} />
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
      <SystemField label="Importe" value={amount} onChangeText={setAmount} prefix="$" suffix="MXN" inputMode="decimal" format={toMoney} hint="Quedará saldo $0.00" />
      <SystemField label="Teléfono" value="55 0000" onChangeText={noop} error="Faltan 4 números." inputMode="tel" />
      <SystemField label="Folio" value="D1-0002" onChangeText={noop} editable={false} />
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
    </View>
  );
}

function PaymentBody() {
  const { c, t } = useSystem();
  return (
    <View style={styles.stack}>
      <Text style={[t.body, { color: c.ink }]}>Falta $480.00</Text>
      <SystemField label="Importe" value="480.00" onChangeText={noop} prefix="$" suffix="MXN" hint="Quedará saldo $0.00" />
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
  return (
    <View style={styles.stack}>
      <Caption>Confirmación en línea</Caption>
      <ConfirmPanel {...props} onConfirm={noop} onCancel={noop} />
      <SystemButton level="secundario" label="Abrir la confirmación" onPress={() => setOpen(true)} />
      <ConfirmSheet open={open} {...props} onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} />
    </View>
  );
}

function Toasts() {
  const toast = useToast();
  return (
    <View style={styles.stack}>
      <Caption>Aviso con «Deshacer» (dura 5 s)</Caption>
      <UndoToast text="Pago de $480.00 anotado · Saldo $0.00" onUndo={noop} />
      <UndoToast text="Ramo Luna archivado" onUndo={noop} />
      <SystemButton level="secundario" label="Mostrar el aviso flotante" onPress={() => toast.show({ text: 'Ramo Luna archivado', onUndo: noop })} />
    </View>
  );
}

function Empties() {
  return (
    <View style={styles.stack}>
      <EmptyState kind="primer-uso" title="Tu catálogo está vacío" body="Agrega tu primer ramo para cotizar en segundos." action={{ label: 'Agregar mi primer ramo', onPress: noop }} />
      <EmptyState kind="sin-resultados" title="Nada con «zzzz»" body="Revisa cómo se escribe o crea el ramo." action={{ label: '+ Crear “zzzz”', onPress: noop }} secondary={{ label: 'Limpiar búsqueda', onPress: noop }} />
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
  return (
    <View style={styles.stack}>
      <Caption>Estado</Caption>
      <View style={styles.wrap}>{ORDER_STATES.map((s) => <StatusPill key={s} state={s} />)}</View>
      <Caption>Dinero</Caption>
      <View style={styles.wrap}>
        <MoneyPill money={{ kind: 'falta', cents: 48000 }} />
        <MoneyPill money={{ kind: 'sin-anticipo' }} />
        <MoneyPill money={{ kind: 'pagado' }} />
      </View>
      <Caption>En una fila de pedido</Caption>
      <OrderRowSample />
    </View>
  );
}

function OrderRowSample() {
  const { c, t } = useSystem();
  return (
    <View style={[styles.orderRow, { backgroundColor: c.surface, borderColor: c.line }]}>
      <Text style={[t.metaStrong, t.money, styles.hour, { color: c.ink }]} numberOfLines={1}>11:20</Text>
      <View style={styles.orderText}>
        <View style={styles.orderLine}>
          <Text style={[t.rowTitle, { color: c.ink, flexShrink: 1 }]} numberOfLines={1}>Ramo Luna</Text>
          <Text style={[t.metaStrong, t.money, { color: c.ocre }]}>Falta $480.00</Text>
        </View>
        <View style={styles.orderLine}>
          <StatusPill state="En camino" />
          <Text style={[t.meta, { color: c.meta, flexShrink: 1 }]}>Envío · Florista ficticia</Text>
        </View>
      </View>
    </View>
  );
}

function Saving() {
  return (
    <View style={styles.stack}>
      <SaveIndicator state={{ kind: 'guardado' }} onPress={noop} />
      <SaveIndicator state={{ kind: 'sin-conexion', local: 2 }} onPress={noop} />
      <SaveIndicator state={{ kind: 'por-resolver', count: 3 }} onPress={noop} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { padding: spacing.page, paddingBottom: heights.listBottom + 72, gap: spacing.s12 },
  switch: { gap: spacing.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  chip: { minHeight: heights.touch, paddingHorizontal: spacing.s12, borderRadius: radii.pill, borderWidth: 1.5, justifyContent: 'center' },
  divider: { height: 1, marginVertical: spacing.s8 },
  caption: { marginTop: spacing.s8 },
  stack: { gap: spacing.s12 },
  swatches: { gap: spacing.s4 },
  swatch: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.s12, minHeight: 40 },
  swatchColor: { width: 40, height: 32, borderRadius: radii.thumb, borderWidth: 1 },
  swatchName: { flexGrow: 1 },
  row: { flexDirection: 'row', gap: spacing.s8, flexWrap: 'wrap' },
  radius: { width: 96, height: 64, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  frame: { borderWidth: 1, borderRadius: radii.card, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  orderRow: { minHeight: heights.orderRow, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radii.card, paddingHorizontal: spacing.s12, gap: spacing.s8 },
  hour: { minWidth: 52 },
  orderText: { flex: 1, gap: spacing.s4, paddingVertical: spacing.s8 },
  orderLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s8 },
});
