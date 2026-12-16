// Calendario de un mes (#416, paso 7). Cada día dice cuántos pedidos tiene ya. Un día sin envío se ve apagado pero se
// puede elegir (la clienta puede recoger); un día fuera de rango no se toca. La fecha nunca se escribe.
// `DayChips`: «Hoy · Ayer · Otro día», para el día de un pago; «Otro día» abre este calendario ahí mismo.
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays } from '../../../../shared/src/domain/quote';
import { selectionTick } from '../../platform/haptics';
import { daySpoken, monthOf, monthTitle, monthWeeks, moveMonth, quickDayOf, WEEKDAYS, type QuickDay } from './calendar';
import { Chip } from './Chips';
import { IconButton } from './IconButton';
import { useSystem } from './SystemProvider';
import { heights, radii, spacing, type Palette } from './tokens';

export interface CalendarPickerProps {
  value: string | null;
  onChange: (date: string) => void;
  /** Hoy en el taller, `AAAA-MM-DD`. */
  today: string;
  min?: string;
  max?: string;
  /** Pedidos que ya hay en cada día. */
  counts?: Readonly<Record<string, number>>;
  noDelivery?: (date: string) => boolean;
  disabled?: boolean;
}

export interface DayLook { background: string; text: string; note: string; border: string }

/** Colores de un día; puro, para probar su contraste. */
export function dayLook(c: Palette, { selected, off, dim, today }: { selected: boolean; off: boolean; dim: boolean; today: boolean }): DayLook {
  if (selected) return { background: c.primary, text: c.onPrimary, note: c.onPrimary, border: c.primary };
  return { background: dim && !off ? c.tonal : 'transparent', text: off ? c.fieldBorder : dim ? c.offLabel : c.ink, note: c.meta, border: today ? c.primary : 'transparent' };
}

export function CalendarPicker({ value, onChange, today, min, max, counts = {}, noDelivery, disabled = false }: CalendarPickerProps) {
  const { c, t } = useSystem();
  const [month, setMonth] = useState(monthOf(value ?? today));
  const weeks = monthWeeks(month);
  const dimmed = noDelivery !== undefined && weeks.flat().some((date) => date !== null && noDelivery(date));
  const legend = [weeks.flat().some((date) => date !== null && (counts[date] ?? 0) > 0) ? 'El número chico son los pedidos de ese día.' : null,
    dimmed ? 'En gris, los días sin envío.' : null].filter(Boolean).join(' ');
  const before = min !== undefined && month <= monthOf(min);
  const after = max !== undefined && month >= monthOf(max);
  return (
    <View style={styles.calendar}>
      <View style={styles.head}>
        <IconButton icon={ChevronLeft} label="Mes anterior" disabled={disabled || before} onPress={() => { if (!disabled) setMonth(moveMonth(month, -1)); }} />
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[t.sectionTitle, { color: c.ink }]}>{monthTitle(month)}</Text>
        <IconButton icon={ChevronRight} label="Mes siguiente" disabled={disabled || after} onPress={() => { if (!disabled) setMonth(moveMonth(month, 1)); }} />
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants" aria-hidden>
        {WEEKDAYS.map(([letter, name]) => <Text key={name} style={[t.meta, styles.letter, { color: c.meta }]}>{letter}</Text>)}
      </View>
      {weeks.map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((date, day) => {
            if (!date) return <View key={day} style={styles.day} />;
            const off = (min !== undefined && date < min) || (max !== undefined && date > max);
            const blocked = disabled || off;
            const dim = noDelivery?.(date) ?? false;
            const count = counts[date] ?? 0;
            const selected = date === value;
            const number = Number(date.slice(8));
            const look = dayLook(c, { selected, off, dim, today: date === today });
            return (
              <Pressable key={date} accessibilityRole="button" accessibilityLabel={daySpoken(date, { count, noDelivery: dim, today: date === today })}
                accessibilityState={{ selected, disabled: blocked }} aria-selected={selected} disabled={blocked} onPress={() => { if (!blocked) { selectionTick(); onChange(date); } }}
                style={({ pressed }) => [styles.day, { backgroundColor: pressed && !selected ? c.selected : look.background, borderColor: look.border }]}>
                <Text maxFontSizeMultiplier={1.3} style={[t.value, t.money, { color: look.text }]}>{number}</Text>
                <Text maxFontSizeMultiplier={1} style={[t.meta, styles.count, { color: look.note }]}>{count > 0 ? count : ''}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      {legend ? <Text style={[t.meta, { color: c.meta }]}>{legend}</Text> : null}
    </View>
  );
}

export function DayChips({ value, onChange, today, disabled = false }: { value: string | null; onChange: (date: string) => void; today: string; disabled?: boolean }) {
  const [other, setOther] = useState(value !== null && quickDayOf(value, today) === 'otro');
  const quick = value === null ? null : quickDayOf(value, today);
  const current: QuickDay | null = other ? 'otro' : quick;
  const pick = (day: QuickDay) => {
    if (disabled) return;
    selectionTick();
    setOther(day === 'otro');
    if (day !== 'otro') onChange(day === 'hoy' ? today : addDays(today, -1));
  };
  return (
    <View style={styles.quick}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Qué día">
        <Chip role="radio" label="Hoy" selected={current === 'hoy'} disabled={disabled} onPress={() => pick('hoy')} />
        <Chip role="radio" label="Ayer" selected={current === 'ayer'} disabled={disabled} onPress={() => pick('ayer')} />
        <Chip role="radio" label="Otro día" selected={current === 'otro'} disabled={disabled} onPress={() => pick('otro')} />
      </View>
      {other ? <CalendarPicker value={value} onChange={onChange} today={today} max={today} disabled={disabled} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: spacing.s4, alignSelf: 'stretch' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  letter: { flex: 1, textAlign: 'center' },
  day: { flex: 1, minHeight: heights.touch, borderRadius: radii.control, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  count: { lineHeight: 14 },
  quick: { gap: spacing.s12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
});
