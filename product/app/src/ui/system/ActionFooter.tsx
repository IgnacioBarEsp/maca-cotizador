// Pie de acción de las pantallas hijas (E5): franja fija de 72 más el área segura, superficie con línea superior.
// Izquierda, la etiqueta de 13 y la cifra serif de 22 en el color del dinero («Falta» ocre, «Pagado» salvia, como la
// hoja); derecha, el único botón lleno. Si la etiqueta del botón no cabe en un renglón junto a la cifra, o al 200 %
// (texto ≥ 1.5×), el pie se apila: la cifra arriba y el botón a todo el ancho, para que nada se parta ni se corte (E13).
import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { AmountText } from './AmountText';
import { SystemButton, type ButtonProps } from './Button';
import { toneColors } from './Pills';
import { useReserveToastSpace } from './Toast';
import { useSystem } from './SystemProvider';
import { heights, spacing, type Palette } from './tokens';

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
  action: ButtonProps;
  /** Muestra dibujada en línea (vitrina): no es el pie fijo de la pantalla y no reserva lugar al aviso. */
  inline?: boolean;
}

/** El color del detalle: la ganancia en salvia, la pérdida en terracota y lo demás en meta. */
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

export function footerFigureColor(c: Palette, money: FooterMoney): string {
  if (money === 'falta') return toneColors(c, 'ocre').text;
  if (money === 'pagado') return toneColors(c, 'salvia').text;
  return c.ink;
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

export function ActionFooter({ label, figure, money, detail, detailTone = 'meta', action, inline = false }: ActionFooterProps) {
  const { c, t } = useSystem();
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
  const figureColor = footerFigureColor(c, footerMoney(label, money));
  const hasSummary = Boolean(label || figure || detail);
  const summaryBody = (
    <>
      {label ? <Text style={[t.label, { color: c.meta }]}>{label}</Text> : null}
      {figure ? <Text style={[t.footerFigure, { color: figureColor }]} numberOfLines={1}>{figure}</Text> : null}
      {/* P-53 (§2.10): la palabra del detalle lleva el tono; su importe, Caslon y `figure` (QA #410 R2, M1). */}
      {detail ? <Text testID="pie-detalle" style={[t.meta, { color: footerDetailColor(c, detailTone) }]}><AmountText text={detail} /></Text> : null}
    </>
  );
  return (
    <View
      testID="pie-de-accion"
      onLayout={(event) => { measure('bar')(event); reserveToast(event); }}
      style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: spacing.s12 + insets.bottom },
        stacked ? styles.barStacked : styles.barRow]}
    >
      {/* Medidas en un renglón, invisibles y fuera del árbol de accesibilidad. */}
      <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.measure}>
        <Text onLayout={measure('button')} style={[t.button, styles.nowrap]}>{action.label}</Text>
        {hasSummary ? <View onLayout={measure('summary')} style={styles.nowrapBox}>{summaryBody}</View> : null}
      </View>
      {hasSummary ? (
        <View style={stacked ? styles.summaryStacked : styles.summary} accessible accessibilityLabel={[label, figure, detail].filter(Boolean).join(' ')}>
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
  action: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 140 },
  actionWide: { alignSelf: 'stretch', flexGrow: 1 },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, flexDirection: 'row' },
  nowrap: { flexShrink: 0, whiteSpace: 'nowrap' } as object,
  nowrapBox: { flexShrink: 0, alignSelf: 'flex-start' },
});
