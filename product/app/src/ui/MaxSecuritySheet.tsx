// P-30 «Máxima seguridad» (variant A): a short sheet over Preferencias. Turning it on captures the new key twice;
// turning it off asks for the current one. Nothing is deleted either way: the same data key stays in use.
import { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { passphraseProblem } from '../storage/web-crypto';
import { Button, Notice, scalableSize, TextAction } from './kit';
import { SheetField } from './NewClientSheet';
import { KeyboardRoom, Modal, useSheetState } from './sheet';
import { cappedSize, LARGE_TEXT } from './textScale';
import { color, fontAssets, radius, space, type } from './theme';

export function MaxSecuritySheet({ turningOn, onSubmit, onClose }: {
  turningOn: boolean;
  /** Resolves when the option changed; throws a florist's message. */
  onSubmit: (passphrase: string) => Promise<void>;
  onClose: () => void;
}) {
  const [secret, setSecret] = useSheetState('max-security-secret', '');
  const [repeat, setRepeat] = useSheetState('max-security-repeat', '');
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const first = useRef<TextInput>(null);
  const second = useRef<TextInput>(null);
  const title = turningOn ? 'Activar máxima seguridad' : 'MACA abrirá sin clave';
  const weakness = turningOn && secret !== '' ? passphraseProblem(secret) : null;
  const mismatch = turningOn && repeat !== '' && repeat !== secret ? 'Las dos no son iguales.' : null;
  const ready = secret !== '' && (!turningOn || (weakness === null && repeat === secret));

  async function submit() {
    if (!ready || saving) return;
    setSaving(true);
    setProblem(null);
    try {
      await onSubmit(secret);
      onClose();
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'No se pudo cambiar. Inténtalo otra vez.');
      setSaving(false);
    }
  }

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} aria-label={Platform.OS === 'web' ? title : undefined}>
      <KeyboardRoom style={styles.veil}>
        <SafeAreaView testID="max-security-sheet" edges={['bottom']} style={styles.sheet} accessibilityViewIsModal={Platform.OS !== 'web'}>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={LARGE_TEXT} style={styles.title}>{title}</Text>
              <TextAction label="Cancelar" disabled={saving} onPress={onClose} />
            </View>
            <Text style={styles.body}>{turningOn
              ? 'MACA pedirá esta clave al abrir y tras 5 minutos sin uso. Si la olvidas, se borra lo de este navegador.'
              : 'Quien abra MACA aquí ve todo lo que guardas.'}</Text>
            <SheetField label={turningOn ? 'Tu clave nueva' : 'Tu clave actual'} inputRef={first} textStyle={styles.written} value={secret}
              secureTextEntry autoCapitalize="none" autoFocus editable={!saving} enterKeyHint={turningOn ? 'next' : 'done'}
              onSubmitEditing={() => (turningOn ? second.current?.focus() : void submit())}
              onChangeText={(text) => { setSecret(text); setProblem(null); }} />
            {weakness && <Notice tone="error">{weakness}</Notice>}
            {turningOn && (
              <SheetField label="Escríbela otra vez" inputRef={second} textStyle={styles.written} value={repeat}
                secureTextEntry autoCapitalize="none" editable={!saving} enterKeyHint="done" onSubmitEditing={() => void submit()}
                onChangeText={(text) => { setRepeat(text); setProblem(null); }} />
            )}
            {mismatch && <Notice tone="error">{mismatch}</Notice>}
            <View accessibilityLiveRegion="polite">{problem && <Notice tone="error">{problem}</Notice>}</View>
          </ScrollView>
          <View style={styles.action}>
            <Button variant="filled" label={saving ? 'Guardando…' : turningOn ? 'Activar' : 'Quitar la clave'} disabled={!ready || saving} onPress={() => void submit()}
              reason={ready || saving ? undefined : !turningOn ? 'Escribe tu clave.' : weakness ?? mismatch ?? 'Escribe tu clave las dos veces.'} />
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
  // Review of #337: «Cancelar» stays beside the title at 360 px; the long title wraps instead.
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  title: { flexShrink: 1, minWidth: 0, ...type.title, fontSize: cappedSize(type.title.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.title.lineHeight, LARGE_TEXT) },
  body: { ...type.body, fontSize: scalableSize(type.body.fontSize), lineHeight: scalableSize(type.body.lineHeight) },
  written: { fontFamily: fontAssets.sans, fontSize: scalableSize(type.body.fontSize), color: color.text },
  action: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.lg, gap: space.xs },
});
