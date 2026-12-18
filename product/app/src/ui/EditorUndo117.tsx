import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

type WebFocusStyle = ViewStyle & { outlineStyle: 'solid'; outlineWidth: number; outlineColor: string; outlineOffset: number };
const WEB_FOCUS: WebFocusStyle = { outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#ffffff', outlineOffset: 2 };

export function EditorUndo117({ night, label, onUndo, onExpire, textScale = 2 }: { night: boolean; label: string; onUndo: () => void; onExpire: () => void; textScale?: number }) {
  const onUndoRef = useRef(onUndo);
  const onExpireRef = useRef(onExpire);
  onUndoRef.current = onUndo;
  onExpireRef.current = onExpire;
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerRef = useRef(false);
  const focusedRef = useRef(false);
  const [webFocus, setWebFocus] = useState(false);
  const textScaleValue = Platform.OS === 'web' ? textScale : 1;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (doneRef.current || focusedRef.current) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (doneRef.current || focusedRef.current) return;
      doneRef.current = true;
      onExpireRef.current();
    }, 7000);
  }, [clearTimer]);

  useEffect(() => {
    startTimer();
    return clearTimer;
  }, [startTimer, clearTimer]);

  const undo = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearTimer();
    onUndoRef.current();
  }, [clearTimer]);

  return (
    <View style={[styles.banner, night ? styles.night : styles.day]}>
      <Text accessibilityLiveRegion="polite" allowFontScaling style={[styles.label, { fontSize: 14.88 * textScaleValue, lineHeight: 22.32 * textScaleValue }]}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="editor-undo"
        onPress={undo}
        onFocus={() => { focusedRef.current = true; clearTimer(); if (Platform.OS === 'web' && !pointerRef.current) setWebFocus(true); }}
        onBlur={() => { focusedRef.current = false; pointerRef.current = false; setWebFocus(false); startTimer(); }}
        onPressIn={() => { if (Platform.OS === 'web') pointerRef.current = true; }}
        onPressOut={() => { pointerRef.current = false; }}
        style={({ pressed }) => [styles.undo, pressed && styles.undoPressed, webFocus && WEB_FOCUS]}
      >
        <Text allowFontScaling style={[styles.undoText, { fontSize: 14.88 * textScaleValue }, night ? styles.undoTextNight : styles.undoTextDay]}>Deshacer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', bottom: 94, left: '4%', right: '4%', maxWidth: '92%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 8, zIndex: 1 },
  day: { backgroundColor: '#173653', borderWidth: 0 },
  night: { backgroundColor: '#324854', borderWidth: 1, borderColor: '#90a2aa' },
  label: { flexShrink: 1, color: '#ffffff', fontFamily: 'Jakarta400', fontSize: 14.88, lineHeight: 22.32 },
  undo: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  undoPressed: { opacity: 0.7 },
  undoText: { fontFamily: 'Jakarta600', fontSize: 14.88 },
  undoTextDay: { color: '#ffdf9e' },
  undoTextNight: { color: '#ffda9e' },
});
