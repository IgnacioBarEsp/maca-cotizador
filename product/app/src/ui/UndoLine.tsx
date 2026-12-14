import { useCallback, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View } from 'react-native';
import { TextAction } from './kit';
import { space, TARGET, type } from './theme';

/** What was just taken away and «Deshacer», in the place it had. It has no clock: the screen decides how long it lives (P-07). */
export function UndoLine({ text, spoken, onUndo, controlRef }: { text: string; spoken: string; onUndo: () => void; controlRef?: Ref<View> }) {
  return (
    <View style={styles.line}>
      <Text accessibilityLiveRegion="polite" style={styles.text}>{text}</Text>
      <TextAction label="Deshacer" accessibilityLabel={`Deshacer: ${spoken}`} onPress={onUndo} controlRef={controlRef} />
    </View>
  );
}

/** Moves the focus to a control that appears in place of the one just used, so a keyboard or TalkBack does not lose its place. */
export function useControlFocus() {
  const controls = useRef(new Map<string, View>()).current;
  const [request, setRequest] = useState<{ name: string } | null>(null);
  useLayoutEffect(() => {
    const node = request && controls.get(request.name);
    if (!node) return;
    node.focus();
    const tag = Platform.OS === 'web' ? null : findNodeHandle(node);
    if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
  }, [controls, request]);
  const focus = useCallback((name: string) => setRequest({ name }), []);
  const control = (name: string) => (node: View | null) => {
    if (node) controls.set(name, node);
    else controls.delete(name);
  };
  return { control, focus };
}

const styles = StyleSheet.create({
  line: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  text: { ...type.small, flexShrink: 1 },
});
