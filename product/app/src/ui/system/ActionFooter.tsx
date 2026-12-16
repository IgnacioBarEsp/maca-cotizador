// Pie de acción de las pantallas hijas (E5): franja fija de 72 más el área segura, superficie con línea superior.
// Izquierda, la etiqueta de 13 y la cifra serif de 22; desde P-53 (ronda 9, 1A) el color va en la palabra («Falta» en
// ocre 600, «Pagado» en salvia) y la cifra en `figure`; derecha, el único botón lleno. Si la etiqueta del botón no cabe en un renglón junto a la cifra, o al 200 %
// (texto ≥ 1.5×), el pie se apila: la cifra arriba y el botón a todo el ancho, para que nada se parta ni se corte (E13).
// Flota (P-53, 5B): en Día, la sombra media teñida de tinta hacia arriba; en Noche, su superficie y el filete superior.
import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { SystemButton, type ButtonProps } from './Button';
import { toneColors } from './Pills';
import { useReserveToastSpace } from './Toast';
import { useSystem } from './SystemProvider';
import { floatShadow, heights, spacing, type Palette } from './tokens';

/** Qué dice la cifra: lo que falta (ocre), lo pagado (salvia) o un total sin juicio (tinta). */
export type FooterMoney = 'falta' | 'pagado' | 'total';

export interface ActionFooterProps {
  /** «Falta», «Pagado», «Total». */
  label?: string;
  /** La cifra ya formateada: «$480.00». */
  figure?: string;
  /** El color de la cifra; por omisión se deduce de la etiqueta. */
  money?: FooterMoney;
  /**
   * Un renglón de 13 bajo la cifra (lote 4, P-50): «Ganas $640.00» en el editor, «Anticipo $520.00» en la tarjeta. Se
   * oye junto con la cifra.
   */
  detail?: string;
  detailTone?: FooterDetailTone;
  /** La cifra se toca y abre su hoja (#416, paso 3): debajo lleva su palabra en azul, «Cambiar precio». */
  figureAction?: { label: string; onPress: () => void; controlRef?: Ref<View>; disabled?: boolean };
  /** Lo que oye el lector mientras la cifra cuenta: siempre la final. */
  figureLabel?: string;
  action: ButtonProps;
  /** Muestra dibujada en línea (vitrina): no es el pie fijo de la pantalla y no reserva lugar al aviso. */
  inline?: boolean;
}

/** El color de la palabra del detalle: la ganancia en salvia, la pérdida en terracota y lo demás en meta. */
export type FooterDetailTone = 'salvia' | 'terracota' | 'meta';

export function footerDetailColor(c: Palette, tone: FooterDetailTone): string {
  if (tone === 'salvia') return toneColors(c, 'salvia').text;
  if (tone === 'terracota') return toneColors(c, 'terracota').text;
  return c.meta;
}

export function footerMoney(label: string | undefined, money?: FooterMoney): FooterMoney {
  if (money) return money;
  if (label === 'Falta') return 'falta';
  if (label === 'Pagado') return 'pagado';
  return 'total';
}

/** La cifra siempre en `figure` (P-53, 1A): el color va en la palabra, nunca en la cifra. */
export function footerFigureColor(c: Palette, _money: FooterMoney): string {
  return c.figure;
}

/** La palabra del pie lleva el color del dinero: «Falta» en ocre, «Pagado» en salvia y «Total» en meta. */
export function footerWordColor(c: Palette, money: FooterMoney): string {
  if (money === 'falta') return toneColors(c, 'ocre').text;
  if (money === 'pagado') return toneColors(c, 'salvia').text;
  return c.meta;
}

/**
 * P-53 (ronda 9, 1A) en el detalle: la palabra («Ganas», «Pierdes», «Anticipo») lleva el tono y la cifra va en Caslon
 * tabular y en `figure` (Libre Franklin no trae cifras tabulares). El texto no cambia: palabra + separador + cifra.
 */
export function detailParts(detail: string): { word: string; figure: string } {
  const match = /^(.*?)(\s*-?\$[\d.,]+)$/.exec(detail);
  return match ? { word: match[1] ?? detail, figure: match[2] ?? '' } : { word: detail, figure: '' };
}

/** Anchos naturales medidos: el pie, la etiqueta del botón en un renglón y el resumen. */
export interface FooterWidths { bar: number; button: number; summary: number; }

/**
 * Se apila al 200 % o cuando la etiqueta del botón, con su relleno de 20 por lado, no cabe en un renglón junto al
 * resumen. Todo se mide en anchos naturales, que no cambian al apilar: así no oscila.
 */
export function footerStacks(textScale: number, widths?: FooterWidths | null): boolean {
  if (textScale >= LARGE_TEXT) return true;
  if (!widths || widths.bar === 0) return false;
  const room = widths.bar - 2 * spacing.page;
  const summary = widths.summary > 0 ? widths.summary + spacing.s16 : 0;
  return summary + widths.button + 2 * spacing.page > room;
}

/**
 * The invisible row is only read to decide; from 200 % the footer already stacks unconditionally, so its natural
 * widths are never used and the row is not drawn, where at that size it grew past the screen. Stacking by width at a
 * smaller scale still needs it.
 */
export function footerMeasures(textScale: number): boolean {
  return textScale < LARGE_TEXT;
}

export function ActionFooter({ label, figure, money, detail, detailTone = 'meta', figureAction, figureLabel, action, inline = false }: ActionFooterProps) {
  const { c, t, scheme } = useSystem();
  const insets = useSafeAreaInsets();
  const scale = useTextScale();
  const [widths, setWidths] = useState<FooterWidths>({ bar: 0, button: 0, summary: 0 });
  const measure = (key: keyof FooterWidths) => (event: LayoutChangeEvent) => {
    const width = Math.ceil(event.nativeEvent.layout.width);
    setWidths((prev) => (prev[key] === width ? prev : { ...prev, [key]: width }));
  };
  const reserve = useReserveToastSpace('pie');
  const reserveToast = inline ? () => undefined : reserve;
  const stacked = footerStacks(scale, widths);
  const kind = footerMoney(label, money);
  const figureColor = footerFigureColor(c, kind);
  const wordColor = footerWordColor(c, kind);
  const hasSummary = Boolean(label || figure || detail || figureAction);
  const parts = detail ? detailParts(detail) : null;
  const summaryBody = (
    <>
      {label ? <Text style={[kind === 'total' ? t.label : t.metaStrong, { color: wordColor }]}>{label}</Text> : null}
      {figure ? <Text style={[t.footerFigure, { color: figureColor }]} numberOfLines={1}>{figure}</Text> : null}
      {parts ? (
        <Text testID="pie-detalle" style={[t.meta, { color: footerDetailColor(c, detailTone) }]}>
          {parts.word}
          {parts.figure ? <Text style={[t.meta, t.money, { color: c.figure }]}>{parts.figure}</Text> : null}
        </Text>
      ) : null}
      {figureAction ? <Text style={[t.metaStrong, { color: c.link }]}>{figureAction.label}</Text> : null}
    </>
  );
  const spoken = [label, figureLabel ?? figure, detail].filter(Boolean).join(' ');
  return (
    <View
      testID="pie-de-accion"
      onLayout={(event) => { measure('bar')(event); reserveToast(event); }}
      style={[styles.bar, inline ? null : floatShadow(scheme, 'media'), { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: spacing.s12 + insets.bottom },
        stacked ? styles.barStacked : styles.barRow]}
    >
      {/* Medidas en un renglón, invisibles y fuera del árbol de accesibilidad; no se dibujan al 200 % (E13). */}
      {footerMeasures(scale) ? (
        <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.measure}>
          <Text onLayout={measure('button')} style={[t.button, styles.nowrap]}>{action.label}</Text>
          {hasSummary ? <View onLayout={measure('summary')} style={styles.nowrapBox}>{summaryBody}</View> : null}
        </View>
      ) : null}
      {hasSummary && figureAction ? (
        <Pressable ref={figureAction.controlRef} accessibilityRole="button" accessibilityLabel={[figureAction.label, spoken].filter(Boolean).join(', ')}
          disabled={figureAction.disabled} onPress={figureAction.onPress}
          style={({ pressed }) => [stacked ? styles.summaryStacked : styles.summary, styles.figureAction, pressed && styles.pressed]}>
          {summaryBody}
        </Pressable>
      ) : hasSummary ? (
        <View style={stacked ? styles.summaryStacked : styles.summary} accessible accessibilityLabel={spoken}>
          {summaryBody}
        </View>
      ) : null}
      <View style={stacked || !hasSummary ? styles.actionWide : styles.action}>
        <SystemButton {...action} level="primario" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: heights.footer, borderTopWidth: 1, paddingTop: spacing.s12, paddingHorizontal: spacing.page },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.s16 },
  barStacked: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.s8 },
  summary: { flexShrink: 0 },
  summaryStacked: {},
  figureAction: { minHeight: heights.touch, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  action: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 140 },
  actionWide: { alignSelf: 'stretch', flexGrow: 1 },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, flexDirection: 'row' },
  nowrap: { flexShrink: 0, whiteSpace: 'nowrap' } as object,
  nowrapBox: { flexShrink: 0, alignSelf: 'flex-start' },
});
