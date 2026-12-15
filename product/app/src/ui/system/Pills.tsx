// Estado y dinero (E4, E8; veredicto §3, regla 1), con la forma «sin slop» de P-53 (elegida por Ignacio el 15 dic).
// - Estado (E1): sin píldora; un círculo de 16 que se llena por cuartos (`StateGlyph`) y la palabra en tinta 600, los seis
//   en tinta, Cancelado con trazo punteado. El glifo es decorativo: la palabra lleva el significado.
// - Dinero (ronda 9, 1A): el color va en la palabra, nunca en la cifra. «Falta» en ocre 600 y la cifra en `figure`, en
//   Caslon tabular («un dato, una letra»); «Pagado» en salvia. «Sin anticipo» es texto ocre 500, sin caja ni glifo.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { formatMoney } from '../../catalog/format';
import { useTextScale } from '../textScale';
import { SystemIcon } from './Icon';
import { StateGlyph, stateGlyphSize } from './StateGlyph';
import { useSystem } from './SystemProvider';
import { heights, spacing, type Palette } from './tokens';

/** Alto mínimo del estado: 28, como la píldora que reemplaza, para que la fila no cambie de alto. */
export const PILL_MIN_HEIGHT = 28;

export const ORDER_STATES = ['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
export type Tone = 'tinta' | 'pizarra' | 'salvia' | 'ocre' | 'terracota' | 'neutro';

/**
 * Tinta siempre, Cancelado incluido: el estado nunca lleva color (veredicto §3; P-53, E1). Lo que distingue a un cancelado
 * es su glifo punteado, su texto «Acuerdo: …» y que no ofrece cobrar ni entregar (E4); el color queda para dinero y problemas.
 */
export function statusTone(_state: OrderState): Tone {
  return 'tinta';
}

export type Money = { kind: 'falta'; cents: number } | { kind: 'sin-anticipo' } | { kind: 'pagado' };

/**
 * Cómo se dice el dinero (P-53): la palabra lleva el color y la cifra va aparte, en `figure`. Ninguno es píldora.
 * `word` y `figure` separan lo que se dibuja en dos letras; `text` es lo que se oye, igual que antes.
 */
export function moneyLook(money: Money): { text: string; tone: Tone; word: string; figure: string | null } {
  if (money.kind === 'pagado') return { text: 'Pagado', tone: 'salvia', word: 'Pagado', figure: null };
  if (money.kind === 'sin-anticipo') return { text: 'Sin anticipo', tone: 'ocre', word: 'Sin anticipo', figure: null };
  const figure = formatMoney(money.cents);
  return { text: `Falta ${figure}`, tone: 'ocre', word: 'Falta', figure };
}

export function toneColors(c: Palette, tone: Tone): { text: string; back: string } {
  switch (tone) {
    case 'tinta': return { text: c.ink, back: 'transparent' };
    case 'pizarra': return { text: c.pizarra, back: c.pizarraSoft };
    case 'salvia': return { text: c.salvia, back: c.salviaSoft };
    case 'ocre': return { text: c.ocre, back: c.ocreSoft };
    case 'terracota': return { text: c.terracota, back: c.terracotaSoft };
    default: return { text: c.meta, back: c.bg };
  }
}

/**
 * El estado del pedido (P-53, E1): glifo de 16 y la palabra en tinta 600 de 13, separados 6 (26 y 8 a `× 2`). Sin caja. El
 * nombre se conserva por compatibilidad con quien ya la usa (lote 4).
 */
export function StatusPill({ state }: { state: OrderState }) {
  const { c, t } = useSystem();
  const glyph = stateGlyphSize(useTextScale());
  const color = toneColors(c, statusTone(state)).text;
  return (
    <View accessible accessibilityLabel={`Estado: ${state}`} style={[styles.state, { gap: glyph.gap }]}>
      <StateGlyph state={state} color={color} size={glyph.size} />
      <Text style={[t.state, styles.stateWord, { color }]} numberOfLines={1}>{state}</Text>
    </View>
  );
}

/**
 * El dinero de una fila (P-53, 1A): «Falta» en ocre 600 y la cifra en Caslon tabular de 16, en `figure`; «Pagado» en
 * salvia 600; «Sin anticipo» en ocre 500 de 13, sin caja. Se oye como antes: «Falta $480.00».
 */
export function MoneyLabel({ money }: { money: Money }) {
  const { c, t } = useSystem();
  const look = moneyLook(money);
  const word = toneColors(c, look.tone).text;
  if (money.kind === 'sin-anticipo') {
    return <Text accessibilityLabel={look.text} style={[t.label, styles.money, { color: word }]} numberOfLines={1}>{look.word}</Text>;
  }
  return (
    <Text accessibilityLabel={look.text} style={[t.rowTitle, styles.money, { color: word }]}>
      {look.word}
      {look.figure ? <Text style={[t.rowFigure, { color: c.figure }]}>{` ${look.figure}`}</Text> : null}
    </Text>
  );
}

/**
 * La hora de la agenda (ronda 9, ajuste 1 de Fable): sus cifras van en Caslon tabular, para que la columna alinee, y
 * «a. m.» o «Sin hora» siguen en la sans. Devuelve los tramos [texto, ¿cifras?].
 */
export function hourParts(hour: string): Array<[string, boolean]> {
  const parts: Array<[string, boolean]> = [];
  for (const match of hour.matchAll(/([\d:.,]+)|([^\d]+)/g)) {
    const [text, digits] = [match[0], match[1]];
    // Un punto suelto («a. m.») no es cifra.
    parts.push([text, Boolean(digits) && /\d/.test(text)]);
  }
  return parts;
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

/**
 * ¿El nombre completo de la clienta no cabe en el lugar que le deja el renglón, ya sin modalidad? Sin medir todavía, no.
 * P-53 (ESPECIFICACION §2.2, Fable por delegación, 15 dic): se mide el nombre entero, no su primera palabra; el nombre
 * nunca se corta con «…» en el segundo renglón.
 */
export function agendaNeedsWrap(nameWidth: number, roomWidth: number): boolean {
  return nameWidth > 0 && roomWidth > 0 && nameWidth > roomWidth;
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
  /** Anchos ya medidos (nombre completo de la clienta y lugar del renglón), para abrir ya acomodada; también en pruebas. */
  measured?: { name: number; room: number; said?: number };
}

export function AgendaRow(props: AgendaRowProps) {
  const { hour, name, state, money, client, mode, noDeposit, onPress } = props;
  const { c, t } = useSystem();
  const scale = useTextScale();
  const large = scale >= AGENDA_STACK_TEXT;
  // El orden de ESPECIFICACION §2.2 (P-53, Fable por delegación de Ignacio, 15 dic): la fila tiene dos renglones; si no
  // cabe, primero se quita la modalidad; si aun así no cabe el nombre completo de la clienta, todo el dato de la persona
  // baja a un tercer renglón y recupera su modalidad («Envío · Clienta»), y el segundo queda con el estado y «Sin
  // anticipo». La fila pasa de 72 a 92. El nombre no se corta con «…» en el segundo renglón. La decisión se fija por
  // clienta y tamaño de texto, así el cambio de forma no la hace volver y oscilar.
  const [nameWidth, setNameWidth] = useState(props.measured?.name ?? 0);
  const [roomWidth, setRoomWidth] = useState(props.measured?.room ?? 0);
  const [saidWidth, setSaidWidth] = useState(props.measured?.said ?? 0);
  const [wrappedFor, setWrappedFor] = useState('');
  // Fable por delegación (15 dic, noche): «modalidad · nombre», como la especificación y el prototipo, en el segundo
  // renglón y en el tercero. Si los dos no caben, la modalidad cede primero y el nombre se queda.
  const said = mode ? `${mode} · ${client}` : client;
  const modeShown = Boolean(mode) && (large || agendaModeFits(saidWidth, roomWidth));
  const key = `${client}|${scale}`;
  if (!large && wrappedFor !== key && agendaNeedsWrap(nameWidth, roomWidth)) setWrappedFor(key);
  const dropped = !large && wrappedFor === key;
  const lines = large ? undefined : 1;
  const spoken = agendaSpoken(props);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} disabled={!onPress}
      style={[styles.agenda, large && styles.agendaLarge, { borderBottomColor: c.line }]}>
      <Text style={[t.metaStrong, styles.hour, large && styles.hourLarge, { color: c.ink }]}>
        {hourParts(hour).map(([text, digits], index) => (digits
          ? <Text key={index} style={[styles.hourDigits, { fontFamily: t.rowFigure.fontFamily }]}>{text}</Text>
          : <Text key={index} style={{ fontFamily: t.meta.fontFamily }}>{text}</Text>))}
      </Text>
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
                renglón, que no se ve, y la clienta se queda; si ni la clienta cabe, baja entera al tercer renglón. */}
            <View testID="agenda-quien" onLayout={(event) => { if (!large) setRoomWidth(event.nativeEvent.layout.width); }}
              style={[styles.who, { height: agendaLineHeight(scale) }, large && styles.whoLarge]}>
              <Text style={[t.meta, styles.grow, { color: c.meta }]} numberOfLines={lines}>
                {modeShown ? <Text testID="agenda-modalidad">{`${mode} · `}</Text> : null}
                <Text testID="agenda-clienta">{client}</Text>
              </Text>
            </View>
            </>)}
          </View>
          {noDeposit ? <MoneyLabel money={{ kind: 'sin-anticipo' }} /> : null}
        </View>
        {dropped ? <AgendaPersonLine client={client} mode={mode} /> : null}
      </View>
      <MeasureText style={t.meta} text={client} onWidth={setNameWidth} />
      {mode ? <MeasureText style={t.meta} text={said} onWidth={setSaidWidth} /> : null}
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
  // Lugar sin límite para medir un texto en un renglón, sin ocupar lugar ni verse.
  measureRoom: { position: 'absolute', left: 0, top: 0, width: 9999, alignItems: 'flex-start', opacity: 0 },
  grow: { flexShrink: 1, minWidth: 0 },
  // El dinero nunca se corta: el nombre cede antes.
  money: { flexShrink: 0 },
  // Informativa, no es control; sin caja (P-53). La fila que la contiene ya mide 48 o más.
  state: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: PILL_MIN_HEIGHT, maxWidth: '100%', flexShrink: 0 },
  stateWord: { flexShrink: 1 },
  hourDigits: { fontVariant: ['tabular-nums'] },
  row: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, gap: spacing.s12 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.s4 },
});


