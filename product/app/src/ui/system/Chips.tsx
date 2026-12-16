// Chips y control segmentado (tokens.css §14 y `.proto-seg`), con las reglas de Fable: sin contorno, relleno tonal,
// 48 de toque, radio de cápsula, texto de 13 seminegrita.
// - Chip: opción elegible. No elegido: tinta sobre tonal. Elegido: pizarra tenue con palomita y texto pizarra.
// - ActionChip: atajo tonal con ícono (Llamar, WhatsApp, Mapa). No es un cuarto nivel de botón: no guarda ni cobra.
// - Segmented: 2 o 3 opciones de 48 sobre tonal; la elegida en superficie con palomita y texto pizarra. Al 200 % (texto
//   ≥ 1.5×) se apila en columna para que nada se salga de 360 px.
// Ningún texto se corta: sin límite de líneas, parte en renglones si no cabe.
import type { Ref } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, type LucideIcon } from 'lucide-react-native';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { AmountText } from './AmountText';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { tonalOf } from './tonal';
import { DISABLED_OPACITY, heights, PRESSED_OVERLAY, radii, spacing, type Palette } from './tokens';

const SMALL_ICON = 18;


/** ¿El texto es un importe solo, «$720.00» o «-$40.00»? Va en Caslon tabular y en `figure` (P-53, §2.10). */
export function isAmount(text: string): boolean {
  return /^\s*-?\$\s?[\d,]+(\.\d+)?\s*$/.test(text);
}
export interface ChoiceLook { background: string; text: string; check: boolean; }

/** Chip elegible: tinta sobre tonal, o pizarra sobre pizarra tenue con palomita. */
export function chipLook(c: Palette, selected: boolean): ChoiceLook {
  return selected ? { background: c.pizarraSoft, text: c.pizarra, check: true } : { background: tonalOf(c), text: c.ink, check: false };
}

/** Segmento: transparente sobre el tonal del grupo, o superficie con palomita y texto pizarra. */
export function segmentLook(c: Palette, selected: boolean): ChoiceLook & { behind: string } {
  return selected
    ? { background: c.surface, text: c.pizarra, check: true, behind: c.surface }
    : { background: 'transparent', text: c.ink, check: false, behind: tonalOf(c) };
}

export function segmentedStacks(textScale: number): boolean {
  return textScale >= LARGE_TEXT;
}

function Overlay({ on }: { on: boolean }) {
  return on ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null;
}

export interface ChipProps {
  label: string; selected: boolean; onPress: () => void;
  // Variantes del lote 4 (P-50), como props para que el aspecto siga saliendo de aquí:
  /** Segunda línea bajo el nombre, en cifras tabulares: el precio de una tarifa. */
  detail?: string;
  /** «button» por omisión; «radio» dentro de un radiogroup; «switch» para un modo que se enciende (Mostrador). */
  role?: 'button' | 'radio' | 'switch';
  /** Ícono propio en lugar de la palomita (Mostrador: el ojo). */
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Solo acomodo (ancho, crecimiento): nunca color, radio ni fuente. */
  style?: StyleProp<ViewStyle>;
  /** Para devolverle el foco al cerrar la hoja que abrió («Otra fecha…» en apartar, QA m3 del #408). */
  controlRef?: Ref<View>;
}

export function Chip({ label, selected, onPress, detail, role = 'button', icon, disabled = false, accessibilityLabel, accessibilityHint, style, controlRef }: ChipProps) {
  const { c, t } = useSystem();
  // Un modo apagado se enciende al tocarlo: va en el azul de lo que se toca, igual que el atajo que tiene al lado.
  const base = chipLook(c, selected);
  const look = role === 'switch' && !selected ? { ...base, text: c.link } : base;
  const mark = icon ?? (look.check ? Check : null);
  const state = role === 'button' ? { selected, disabled } : { checked: selected, disabled };
  // react-native-web 0.21 no lee accessibilityState: en la web el estado viaja también en aria-* (Android lee los dos).
  const aria = role === 'button' ? { 'aria-selected': selected } : { 'aria-checked': selected };
  return (
    <Pressable ref={controlRef} accessibilityRole={role} accessibilityLabel={accessibilityLabel ?? (detail ? `${label}, ${detail}` : label)}
      accessibilityState={state} accessibilityHint={accessibilityHint} disabled={disabled} onPress={onPress} {...aria}
      style={[styles.chip, detail ? styles.chipTwoLines : null, { backgroundColor: look.background, opacity: disabled ? DISABLED_OPACITY : 1 }, style]}>
      {({ pressed }) => (
        <>
          <Overlay on={pressed && !disabled} />
          <View style={styles.chipName}>
            {mark ? <SystemIcon icon={mark} color={look.text} size={SMALL_ICON} /> : null}
            {/* §2.10: un importe dentro de la opción («Todo · $488.23») en Caslon y `figure`. */}
            <Text style={[t.metaStrong, styles.text, { color: look.text }]}><AmountText text={label} /></Text>
          </View>
          {/* P-53 (3A y §2.10): el nombre de la tarifa va en Libre Franklin 600; su precio, como todo importe, en Caslon
              tabular y en `figure`. Un detalle que no es importe («9:00 a 13:00») sigue en la letra del chip. */}
          {detail ? <Text style={[t.metaStrong, styles.text, isAmount(detail) ? [t.money, { color: c.figure }] : { color: look.text }]}>{detail}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

export interface ActionChipProps { label: string; icon: LucideIcon; onPress: () => void; }

export function ActionChip({ label, icon, onPress }: ActionChipProps) {
  const { c, t } = useSystem();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={[styles.chip, { backgroundColor: tonalOf(c) }]}>
      {({ pressed }) => (
        <>
          <Overlay on={pressed} />
          <SystemIcon icon={icon} color={c.link} size={SMALL_ICON} />
          <Text style={[t.metaStrong, styles.text, { color: c.link }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export interface SegmentOption<T extends string> { value: T; label: string; }

export interface SegmentedProps<T extends string> {
  /** Dos o tres opciones; más de tres van en chips. */
  options: readonly SegmentOption<T>[];
  /** `null`: todavía no se elige ninguna. */
  value: T | null;
  onChange: (value: T) => void;
  /** Nombre del grupo, escrito arriba y hablado: «Tamaño». */
  label: string;
}

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  const { c, t } = useSystem();
  const stacked = segmentedStacks(useTextScale());
  return (
    <View style={styles.group}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label}
        style={[styles.track, { backgroundColor: tonalOf(c), flexDirection: stacked ? 'column' : 'row' }]}>
        {options.map((option) => {
          const selected = option.value === value;
          const look = segmentLook(c, selected);
          return (
            <Pressable key={option.value} accessibilityRole="radio" accessibilityLabel={option.label}
              accessibilityState={{ checked: selected, selected }} aria-checked={selected}
              onPress={() => { if (!selected) onChange(option.value); }}
              style={[styles.segment, stacked ? styles.segmentStacked : styles.segmentRow, { backgroundColor: look.background }]}>
              {look.check ? <SystemIcon icon={Check} color={look.text} size={SMALL_ICON} /> : null}
              {/* F2: el segmento es una etiqueta, en 500 (QA #410, n4); el chip sigue en 600, como el prototipo. */}
              <Text style={[t.meta, styles.text, { fontFamily: t.label.fontFamily, color: look.text }]}><AmountText text={option.label} /></Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: heights.touch, borderRadius: radii.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: spacing.s16, paddingVertical: spacing.s8, overflow: 'hidden', alignSelf: 'flex-start', maxWidth: '100%',
  },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  chipTwoLines: { minHeight: heights.field, flexDirection: 'column', gap: 0, paddingHorizontal: spacing.s8, borderRadius: radii.field },
  chipName: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, maxWidth: '100%' },
  text: { textAlign: 'center', flexShrink: 1 },
  group: { alignSelf: 'stretch', gap: spacing.s4 },
  // P-53: el grupo y el segmento llevan el mismo radio de control (4 px), como un campo.
  track: { borderRadius: radii.field, padding: spacing.s4, gap: spacing.s4 },
  segment: { minHeight: heights.touch, borderRadius: radii.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: spacing.s8 },
  segmentRow: { flex: 1, flexBasis: 0, minWidth: 0 },
  segmentStacked: { alignSelf: 'stretch' },
});
