import { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { SessionApi } from '../shell/useSession';
import { formatSpecialDate, mexicanDate, readSpecialDay, type SpecialDate } from '../specialDates/dates';
import { Button, Notice, scalableSize, TextAction } from './kit';
import { SheetField } from './NewClientSheet';
import { KeyboardRoom, Modal } from './sheet';
import { cappedSize, LARGE_TEXT } from './textScale';
import { color, fontAssets, radius, space, type } from './theme';

/**
 * A special date in a short sheet of two facts (P-07, #256). Nothing is written until «Guardar fecha». A Mexican date that
 * was moved offers its own day back; only a date the florist added offers «Quitar fecha».
 */
export function SpecialDateSheet({ api, date, newId, onClose, onSaved, onRemove }: {
  api: SessionApi; date: SpecialDate | null; newId: () => string;
  onClose: () => void; onSaved: (date: SpecialDate) => void; onRemove: (date: SpecialDate) => void;
}) {
  const [name, setName] = useState(date?.name ?? '');
  const [day, setDay] = useState(date ? formatSpecialDate(date.month, date.day) : '');
  const [problem, setProblem] = useState<{ at: 'name' | 'day'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const nameInput = useRef<TextInput>(null);
  const dayInput = useRef<TextInput>(null);
  const scroll = useRef<ScrollView>(null);
  const title = date ? 'Cambiar fecha' : 'Fecha nueva';
  const base = date && mexicanDate(date.id);
  const baseDay = base && formatSpecialDate(base.month, base.day);
  const moved = base && (name.trim() !== base.name || day.trim() !== baseDay);

  function close() {
    if (!writing.current) onClose();
  }

  async function save() {
    if (writing.current) return;
    const written = readSpecialDay(day);
    const wrong = !name.trim() ? { at: 'name' as const, text: 'Escribe un nombre para la fecha.' }
      : 'problem' in written ? { at: 'day' as const, text: written.problem } : null;
    setProblem(wrong);
    if (wrong || 'problem' in written) return;
    const next: SpecialDate = { ...(date ?? { id: newId(), custom: true }), name: name.trim(), month: written.month, day: written.day };
    writing.current = true;
    setSaving(true);
    try {
      await api.saveSpecialDate(next);
      onSaved(next);
    } catch {
      setProblem({ at: 'day', text: 'No pude guardar la fecha. Vuelve a intentarlo.' });
      setSaving(false);
    } finally {
      writing.current = false;
    }
  }

  const told = (at: 'name' | 'day') => (
    <View accessibilityLiveRegion="polite">{problem?.at === at && <View style={styles.told}><Notice tone="error">{problem.text}</Notice></View>}</View>
  );
  return (
    <Modal transparent visible animationType="none" onRequestClose={close}
      onShow={() => { if (!date && Platform.OS !== 'web') nameInput.current?.focus(); }}
      aria-label={Platform.OS === 'web' ? title : undefined}>
      <KeyboardRoom style={styles.veil}>
        <SafeAreaView testID="special-date-sheet" edges={['bottom']} style={styles.sheet} accessibilityViewIsModal={Platform.OS !== 'web'}>
          <ScrollView ref={scroll} style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}
            onContentSizeChange={() => { if (problem?.at === 'day') scroll.current?.scrollToEnd({ animated: false }); }}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={LARGE_TEXT} style={styles.title}>{title}</Text>
              <TextAction label="Cancelar" disabled={saving} onPress={close} />
            </View>
            <View>
              <SheetField label="Nombre" inputRef={nameInput} textStyle={styles.written} value={name} autoFocus={!date} editable={!saving}
                maxLength={SHORT_TEXT_MAX} enterKeyHint="next" submitBehavior="submit" onSubmitEditing={() => dayInput.current?.focus()}
                onChangeText={(text) => { setName(text); setProblem(null); }} />
              {told('name')}
            </View>
            <View>
              <SheetField label="Día" inputRef={dayInput} textStyle={styles.written} value={day} editable={!saving} autoCapitalize="none"
                placeholder="15 de mayo" placeholderTextColor={color.muted} enterKeyHint="done" onSubmitEditing={() => void save()}
                onChangeText={(text) => { setDay(text); setProblem(null); }} />
              {told('day')}
            </View>
            {moved && <TextAction disabled={saving} label={name.trim() === base.name ? `Volver al ${baseDay}` : `Volver a ${base.name}, ${baseDay}`}
              onPress={() => { setName(base.name); setDay(baseDay!); setProblem(null); }} />}
          </ScrollView>
          {/* Outside the scroll: with the keyboard open, also at 200 %, the only button stays in reach. */}
          <View style={styles.action}>
            <Button variant="outline" label={saving ? 'Guardando…' : 'Guardar fecha'} disabled={saving} onPress={() => void save()} />
            {date && !base && <TextAction label="Quitar fecha" disabled={saving} onPress={() => onRemove(date)} />}
          </View>
        </SafeAreaView>
      </KeyboardRoom>
    </Modal>
  );
}

const styles = StyleSheet.create({
  veil: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.ink + '99' },
  sheet: { backgroundColor: color.cream, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, maxHeight: '90%' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fields: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  title: { ...type.title, fontSize: cappedSize(type.title.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.title.lineHeight, LARGE_TEXT) },
  written: { fontFamily: fontAssets.sans, fontSize: scalableSize(type.body.fontSize), color: color.text },
  told: { paddingTop: space.sm },
  action: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.lg, gap: space.xs },
});
