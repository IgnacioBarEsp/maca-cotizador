// Estado y dinero (E4, E8; veredicto §3, regla 1). El color es dinero o excepción: ocre falta, salvia pagado, terracota
// problema. El estado va en una píldora pizarra, siempre igual, Cancelado incluido (veredicto §3; Astra #401, Minor 11). El dinero va como
// texto a la derecha de la fila («Falta $480.00» en ocre, «Pagado» en salvia); «Sin anticipo» es la única píldora ocre.
// Nada de píldoras para todo (§2.1).
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { formatMoney } from '../../catalog/format';
import { useTextScale } from '../textScale';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { heights, radii, spacing, type Palette } from './tokens';

export const ORDER_STATES = ['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
export type Tone = 'pizarra' | 'salvia' | 'ocre' | 'terracota' | 'neutro';

/**
 * Pizarra siempre, Cancelado incluido: el estado nunca lleva color (veredicto §3). Lo que distingue a un cancelado es su
 * texto, «Cancelado · Acuerdo: Reembolso», y que no ofrece cobrar ni entregar (E4); el color queda para dinero y problemas.
 */
export function statusTone(_state: OrderState): Tone {
  return 'pizarra';
}

export type Money = { kind: 'falta'; cents: number } | { kind: 'sin-anticipo' } | { kind: 'pagado' };

/** Cómo se dice el dinero: texto con color, salvo «Sin anticipo», que es la única píldora. */
export function moneyLook(money: Money): { text: string; tone: Tone; pill: boolean } {
  if (money.kind === 'pagado') return { text: 'Pagado', tone: 'salvia', pill: false };
  if (money.kind === 'sin-anticipo') return { text: 'Sin anticipo', tone: 'ocre', pill: true };
  return { text: `Falta ${formatMoney(money.cents)}`, tone: 'ocre', pill: false };
}

export function toneColors(c: Palette, tone: Tone): { text: string; back: string } {
  switch (tone) {
    case 'pizarra': return { text: c.pizarra, back: c.pizarraSoft };
    case 'salvia': return { text: c.salvia, back: c.salviaSoft };
    case 'ocre': return { text: c.ocre, back: c.ocreSoft };
    case 'terracota': return { text: c.terracota, back: c.terracotaSoft };
    default: return { text: c.meta, back: c.bg };
  }
}

function Pill({ text, tone, spoken }: { text: string; tone: Tone; spoken: string }) {
  const { c, t } = useSystem();
  const look = toneColors(c, tone);
  return (
    <View accessible accessibilityLabel={spoken} style={[styles.pill, { backgroundColor: look.back }]}>
      <Text style={[t.metaStrong, { color: look.text }]} numberOfLines={1}>{text}</Text>
    </View>
  );
}

export function StatusPill({ state }: { state: OrderState }) {
  return <Pill text={state} tone={statusTone(state)} spoken={`Estado: ${state}`} />;
}

/** El dinero de una fila: texto 16/600 con cifras tabulares, o la píldora ocre «Sin anticipo». */
export function MoneyLabel({ money }: { money: Money }) {
  const { c, t } = useSystem();
  const look = moneyLook(money);
  if (look.pill) return <Pill text={look.text} tone={look.tone} spoken={look.text} />;
  return <Text accessibilityLabel={look.text} style={[t.rowTitle, t.money, styles.money, { color: toneColors(c, look.tone).text }]}>{look.text}</Text>;
}

/**
 * En lugar del riel de pasos de paquetería (§2.3): una fila «Estado · En camino ›» que abre la hoja con los estados.
 * Fila de 56 con línea inferior, sin caja.
 */
export function StatusRow({ state, onPress }: { state: OrderState; onPress: () => void }) {
  const { c, t } = useSystem();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Estado: ${state}. Cambiar estado`} onPress={onPress}
      style={[styles.row, { borderBottomColor: c.line }]}>
      <Text style={[t.body, { color: c.meta }]}>Estado</Text>
      <View style={styles.rowEnd}>
        <StatusPill state={state} />
        <SystemIcon icon={ChevronRight} color={c.meta} size={20} />
      </View>
    </Pressable>
  );
}

/**
 * Fila de agenda (E8): 72 de alto, línea inferior, siempre dos renglones. Renglón 1: nombre y dinero. Renglón 2: píldora
 * de estado y dato a la izquierda; «Sin anticipo» a la derecha, bajo la cifra. La hora va en su columna.
 * Al 200 % nada se corta: la hora sube a su propio renglón y cada renglón parte donde haga falta (E13).
 */
/**
 * La fila de agenda se apila antes que el resto (Astra R2, I): desde 115 %. Al 140 %, con las dos píldoras en el segundo
 * renglón, a la clienta le quedaban 9 px; al 110 % aún le quedan unos 45 y se corta la última, como pide Fable (R2, 1).
 */
export const AGENDA_STACK_TEXT = 1.15;

/**
 * El tercer renglón de la agenda (decisión de Fable): la persona con su modalidad, «Envío · Clienta», en estilo meta. Si
 * los dos no caben en el renglón, la modalidad vuelve a ceder primero (al 110 %, «Recoge en tienda · Destinataria
 * ficticia» no cabe); solo si el nombre no cabe ni en el renglón entero se corta con «…» al final.
 */
export function AgendaPersonLine({ client, mode }: { client: string; mode?: string }) {
  const { c, t } = useSystem();
  const said = mode ? `${mode} · ${client}` : client;
  const [saidWidth, setSaidWidth] = useState(0);
  const [lineWidth, setLineWidth] = useState(0);
  const withMode = Boolean(mode) && agendaModeFits(saidWidth, lineWidth);
  return (
    <View testID="agenda-quien-abajo" onLayout={(event) => setLineWidth(event.nativeEvent.layout.width)}>
      <Text style={[t.meta, { color: c.meta }]} numberOfLines={1}>
        {withMode ? <Text testID="agenda-modalidad">{`${mode} · `}</Text> : null}
        <Text testID="agenda-clienta">{client}</Text>
      </Text>
      <MeasureText style={t.meta} text={said} onWidth={setSaidWidth} />
    </View>
  );
}

/** ¿Cabe la modalidad con la persona en el tercer renglón? Sin medir todavía, sí: se dice completo y luego se ajusta. */
export function agendaModeFits(saidWidth: number, lineWidth: number): boolean {
  return saidWidth === 0 || lineWidth === 0 || saidWidth <= lineWidth;
}

/** Mide un texto en un solo renglón, sin límite de ancho, sin ocupar lugar y sin leerse. */
function MeasureText({ style, text, onWidth }: { style: object; text: string; onWidth: (width: number) => void }) {
  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.measureRoom}>
      <Text style={style} onLayout={(event) => onWidth(Math.ceil(event.nativeEvent.layout.width))}>{text}</Text>
    </View>
  );
}

/** ¿La primera palabra de la clienta no cabe en el lugar que le deja el renglón? Sin medir todavía, no. */
export function agendaNeedsWrap(wordWidth: number, roomWidth: number): boolean {
  return wordWidth > 0 && roomWidth > 0 && wordWidth > roomWidth;
}

/** Alto del renglón de clienta y modalidad: el renglón de 18 crece con el texto, así no se come la parte de abajo. */
export function agendaLineHeight(scale: number): number {
  return Math.ceil(18 * Math.max(1, scale));
}

/** Lo que la fila de agenda dice en voz alta: todo, también lo que la pantalla quitó por falta de lugar. */
export function agendaSpoken({ hour, name, state, money, client, mode, noDeposit }: AgendaRowProps): string {
  return [hour, name, `Estado: ${state}`, moneyLook(money).text, noDeposit ? 'Sin anticipo' : null, client, mode].filter(Boolean).join('. ');
}

export interface AgendaRowProps {
  hour: string;
  name: string;
  state: OrderState;
  money: Money;
  /** La clienta: lo último que se corta (Fable R2, ajuste 1). */
  client: string;
  /** «Envío», «Recoge en tienda»: si no cabe en el renglón, se quita entera, nunca con «…». */
  mode?: string;
  noDeposit?: boolean;
  onPress?: () => void;
  /** Anchos ya medidos (primera palabra de la clienta y lugar del renglón), para abrir ya acomodada; también en pruebas. */
  measured?: { word: number; room: number };
}

export function AgendaRow(props: AgendaRowProps) {
  const { hour, name, state, money, client, mode, noDeposit, onPress } = props;
  const { c, t } = useSystem();
  const scale = useTextScale();
  const large = scale >= AGENDA_STACK_TEXT;
  // El orden de Fable (VEREDICTO R2, ajuste 1; decisión sobre «Ramo Atardecer») y de Astra (R2, I): la fila tiene dos
  // renglones; si no cabe, primero se quita la modalidad; si aun así no cabe la primera palabra de la clienta, todo el dato
  // de la persona baja a un tercer renglón y recupera su modalidad («Envío · Clienta»), y el segundo queda con las
  // píldoras. Nunca queda en menos de una palabra legible. La decisión se fija por clienta y tamaño de texto, así el
  // cambio de forma no la hace volver y oscilar.
  const firstWord = client.trim().split(/\s+/)[0] ?? client;
  const [wordWidth, setWordWidth] = useState(props.measured?.word ?? 0);
  const [roomWidth, setRoomWidth] = useState(props.measured?.room ?? 0);
  const [wrappedFor, setWrappedFor] = useState('');
  const key = `${client}|${scale}`;
  if (!large && wrappedFor !== key && agendaNeedsWrap(wordWidth, roomWidth)) setWrappedFor(key);
  const dropped = !large && wrappedFor === key;
  const lines = large ? undefined : 1;
  const spoken = agendaSpoken(props);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} disabled={!onPress}
      style={[styles.agenda, large && styles.agendaLarge, { borderBottomColor: c.line }]}>
      <Text style={[t.metaStrong, t.money, styles.hour, large && styles.hourLarge, { color: c.ink }]}>{hour}</Text>
      <View style={[styles.agendaText, large && styles.agendaTextLarge]}>
        <View style={[styles.agendaLine, large && styles.wrapLine]}>
          <Text style={[t.rowTitle, styles.grow, { color: c.ink }]} numberOfLines={lines}>{name}</Text>
          <MoneyLabel money={money} />
        </View>
        <View style={[styles.agendaLine, large && styles.wrapLine]}>
          <View style={[styles.agendaLeft, styles.grow, large && styles.wrapLine]}>
            <StatusPill state={state} />
            {dropped ? null : (<>
            {/* Un renglón de alto con lo que sobra oculto: si clienta y modalidad no caben, la modalidad pasa al segundo
                renglón, que no se ve, y la clienta se queda; si ni la clienta cabe, solo ella se corta con «…». */}
            <View testID="agenda-quien" onLayout={(event) => { if (!large) setRoomWidth(event.nativeEvent.layout.width); }}
              style={[styles.who, { height: agendaLineHeight(scale) }, large && styles.whoLarge]}>
              <Text testID="agenda-clienta" style={[t.meta, styles.grow, { color: c.meta }]} numberOfLines={lines}>{client}</Text>
              {mode ? <Text testID="agenda-modalidad" style={[t.meta, large ? styles.grow : styles.mode, { color: c.meta }]} numberOfLines={lines}>{`· ${mode}`}</Text> : null}
            </View>
            </>)}
          </View>
          {noDeposit ? <MoneyLabel money={{ kind: 'sin-anticipo' }} /> : null}
        </View>
        {dropped ? <AgendaPersonLine client={client} mode={mode} /> : null}
      </View>
      <MeasureText style={t.meta} text={firstWord} onWidth={setWordWidth} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  agenda: { minHeight: heights.orderRow, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, gap: spacing.s12, paddingVertical: spacing.s8 },
  // Columna fija: las filas alinean su nombre aunque una diga «Sin hora».
  hour: { width: 56 },
  hourLarge: { width: 'auto' },
  agendaText: { flex: 1, minWidth: 0, gap: spacing.s4 },
  agendaLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s8 },
  agendaLarge: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.s4 },
  agendaTextLarge: { flex: 0, alignSelf: 'stretch' },
  wrapLine: { flexWrap: 'wrap', rowGap: spacing.s4 },
  agendaLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.s8 },
  who: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s4, overflow: 'hidden' },
  whoLarge: { height: 'auto', overflow: 'visible' },
  mode: { flexShrink: 0 },
  // Lugar sin límite para medir un texto en un renglón, sin ocupar lugar ni verse.
  measureRoom: { position: 'absolute', left: 0, top: 0, width: 9999, alignItems: 'flex-start', opacity: 0 },
  grow: { flexShrink: 1, minWidth: 0 },
  // El dinero nunca se corta: el nombre cede antes.
  money: { flexShrink: 0 },
  // Informativa, no es control: 28 de alto; la fila que la contiene ya mide 48 o más.
  pill: { alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center', paddingHorizontal: spacing.s12 - 2, borderRadius: radii.pill, maxWidth: '100%', flexShrink: 0 },
  row: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, gap: spacing.s12 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.s4 },
});

export const PILL_MIN_HEIGHT = 28;
