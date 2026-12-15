// Estado y dinero (E4, E8; veredicto §3, regla 1). El color es dinero o excepción: ocre falta, salvia pagado, terracota
// problema. El estado va en una píldora pizarra, siempre igual; Cancelado es la excepción en terracota. El dinero va como
// texto a la derecha de la fila («Falta $480.00» en ocre, «Pagado» en salvia); «Sin anticipo» es la única píldora ocre.
// Nada de píldoras para todo (§2.1).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { formatMoney } from '../../catalog/format';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { heights, radii, spacing, type Palette } from './tokens';

export const ORDER_STATES = ['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
export type Tone = 'pizarra' | 'salvia' | 'ocre' | 'terracota' | 'neutro';

/** Pizarra siempre; terracota solo para Cancelado, que es excepción. */
export function statusTone(state: OrderState): Tone {
  return state === 'Cancelado' ? 'terracota' : 'pizarra';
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
  return <Text accessibilityLabel={look.text} style={[t.rowTitle, t.money, { color: toneColors(c, look.tone).text }]} numberOfLines={1}>{look.text}</Text>;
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

const styles = StyleSheet.create({
  // Informativa, no es control: 28 de alto; la fila que la contiene ya mide 48 o más.
  pill: { alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center', paddingHorizontal: spacing.s12 - 2, borderRadius: radii.pill, maxWidth: '100%' },
  row: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, gap: spacing.s12 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.s4 },
});

export const PILL_MIN_HEIGHT = 28;
