// Píldoras (E4, E8): el estado del pedido y el dinero van aparte. Estado: Apartado, En preparación, Listo, En camino,
// Entregado, Cancelado. Dinero: «Falta $480.00», «Sin anticipo», «Pagado». Siempre texto de 13 sobre fondo tenue,
// nunca solo color.
import { StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../../catalog/format';
import { useSystem, type Variants } from './SystemProvider';
import { heights, radii, spacing, type Palette } from './tokens';

export const ORDER_STATES = ['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
export type Tone = 'pizarra' | 'salvia' | 'ocre' | 'terracota' | 'neutro';

/** A: cada familia con su color (en curso pizarra, terminado salvia, cancelado terracota). B: todo pizarra salvo Cancelado. */
export function statusTone(state: OrderState, variant: Variants['statusTone']): Tone {
  if (state === 'Cancelado') return 'terracota';
  if (variant === 'B') return 'pizarra';
  if (state === 'Listo' || state === 'Entregado') return 'salvia';
  return 'pizarra';
}

export type Money = { kind: 'falta'; cents: number } | { kind: 'sin-anticipo' } | { kind: 'pagado' };

export function moneyPill(money: Money): { text: string; tone: Tone } {
  if (money.kind === 'pagado') return { text: 'Pagado', tone: 'salvia' };
  if (money.kind === 'sin-anticipo') return { text: 'Sin anticipo', tone: 'ocre' };
  return { text: `Falta ${formatMoney(money.cents)}`, tone: 'ocre' };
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
      <Text style={[t.metaStrong, t.money, { color: look.text }]} numberOfLines={1}>{text}</Text>
    </View>
  );
}

export function StatusPill({ state }: { state: OrderState }) {
  const { variants } = useSystem();
  return <Pill text={state} tone={statusTone(state, variants.statusTone)} spoken={`Estado: ${state}`} />;
}

export function MoneyPill({ money }: { money: Money }) {
  const { text, tone } = moneyPill(money);
  return <Pill text={text} tone={tone} spoken={text} />;
}

const styles = StyleSheet.create({
  // Informativa, no es control: 28 de alto; la fila que la contiene ya mide 48 o más.
  pill: { alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center', paddingHorizontal: spacing.s12 - 2, borderRadius: radii.pill, maxWidth: '100%' },
});

export const PILL_MIN_HEIGHT = 28;
export const ROW_MIN_HEIGHT = heights.touch;
