import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { selectionTick } from '../platform/haptics';
import { Tap } from './kit';
import { cappedSize, useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';

const MIN = 100;
const MAX = 500;
const STEP = 5;
const SPACING = 8;
const STEPS = (MAX - MIN) / STEP;
// React Native Web accepts these CSS values on its View.
const dragStyle = { touchAction: 'none', cursor: 'ew-resize', userSelect: 'none' } as unknown as ViewStyle;
const marks = Array.from({ length: STEPS + 1 }, (_, index) => index);
const position = (value: string) => Math.max(0, Math.min(STEPS, (Number(value) * 100 - MIN) / STEP));
const easing = Easing.bezier(0.2, 0.7, 0.2, 1);
// P-39 round 2 (INFORME-GEMINI-380-real, Major 4): the figures under the marks grow with the text up to 200 %, and the
// ruler grows with them so they never reach the marks. At 100 % it measures 48 px, as before.
const LABEL_SCALE = 2;
const LABEL = 11;
const LABEL_LINE = 13;

export function PriceRuler({ priceId, name, value, reduced, vibration, onTouch, onChange, onRelease, onRemove }: {
  priceId: string;
  name: string;
  value: string;
  reduced: boolean;
  vibration: boolean;
  onTouch: () => void;
  onChange: (value: string) => void;
  /** #352: she let go (a drag ends, or one step from the keyboard or the screen reader). */
  onRelease?: () => void;
  onRemove?: () => void;
}) {
  const [width, setWidth] = useState(0);
  const step = position(value);
  const offset = useSharedValue(step);
  const entrance = useSharedValue(0);
  const lastId = useRef(priceId);
  const current = useRef({ reduced, vibration, onTouch, onChange, onRelease, step });
  current.current = { reduced, vibration, onTouch, onChange, onRelease, step };
  const drag = useRef({ start: 0, last: 0 });
  useEffect(() => {
    entrance.value = withTiming(1, { duration: reduced ? 150 : 260, easing, reduceMotion: ReduceMotion.Never });
  }, [entrance, reduced]);
  useEffect(() => {
    if (lastId.current !== priceId && !reduced) {
      offset.value = withTiming(step, { duration: 280, easing, reduceMotion: ReduceMotion.Never });
    } else {
      offset.value = step;
    }
    lastId.current = priceId;
  }, [offset, priceId, reduced, step]);
  const grow = Math.round(LABEL_LINE * (Math.min(Math.max(useTextScale(), 1), LABEL_SCALE) - 1));
  const rulerHeight = TARGET + grow;
  // «Quitar» keeps 48 px and 8 px of air below the ruler, so its tap never lands on the slider.
  const height = onRemove ? rulerHeight + space.sm + TARGET : rulerHeight;
  const panel = useAnimatedStyle(() => ({
    height: reduced ? height : height * entrance.value,
    opacity: entrance.value,
    transform: [{ translateY: reduced ? 0 : 6 * (1 - entrance.value) }],
  }));
  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: width / 2 - offset.value * SPACING }],
  }));

  function change(next: number, previous: number) {
    const bounded = Math.max(0, Math.min(STEPS, next));
    if (bounded === previous) return bounded;
    if (current.current.vibration) {
      for (let count = 0; count < Math.abs(bounded - Math.round(previous)); count += 1) selectionTick();
    }
    offset.value = bounded;
    current.current.onChange(((MIN + bounded * STEP) / 100).toFixed(2));
    return bounded;
  }

  function adjust(delta: number) {
    current.current.onTouch();
    const previous = current.current.step;
    const next = delta > 0 ? Math.floor(previous) + 1 : Math.ceil(previous) - 1;
    change(next, previous);
    current.current.onRelease?.();
  }

  const gesture = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      current.current.onTouch();
      const start = current.current.step;
      offset.value = start;
      drag.current = { start, last: start };
    },
    onPanResponderMove: (_, state) => {
      if (Math.abs(state.dx) < SPACING / 2 && drag.current.last === drag.current.start) return;
      drag.current.last = change(Math.round(drag.current.start - state.dx / SPACING), drag.current.last);
    },
    onPanResponderRelease: () => current.current.onRelease?.(),
    onPanResponderTerminate: () => current.current.onRelease?.(),
    onPanResponderTerminationRequest: () => false,
  }), [offset]);

  const webInput = Platform.OS === 'web' ? {
    tabIndex: 0 as const, 'aria-valuemin': MIN / 100, 'aria-valuemax': MAX / 100,
    'aria-valuenow': (MIN + step * STEP) / 100, 'aria-valuetext': 'costo × ' + value,
    onKeyDown: (event: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) {
        event.preventDefault();
        adjust(event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1);
      }
    },
  } : {};

  return (
    <Animated.View style={[styles.panel, panel]}>
      <View>
        <View {...gesture.panHandlers} {...webInput}
          role="slider" accessibilityRole="adjustable" accessible
          accessibilityLabel={'Ajustar precio de ' + (name || 'precio nuevo')}
          accessibilityValue={{ min: MIN / 100, max: MAX / 100, now: (MIN + step * STEP) / 100, text: 'costo × ' + value }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment') adjust(1);
            if (nativeEvent.actionName === 'decrement') adjust(-1);
          }}
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          style={[styles.ruler, { height: rulerHeight }, Platform.OS === 'web' ? dragStyle : undefined]}>
          <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
            pointerEvents="none" style={[styles.track, { height: rulerHeight }, track]}>
            {marks.map((mark) => <View key={mark} style={[styles.markSlot, { left: mark * SPACING, height: rulerHeight }]}>
              <View style={[styles.mark, { bottom: 21 + grow }, mark % 5 === 0 && styles.major]} />
              {mark % 10 === 0 && <Text maxFontSizeMultiplier={LABEL_SCALE} style={styles.markLabel}>{((MIN + mark * STEP) / 100).toFixed(1)}</Text>}
            </View>)}
          </Animated.View>
          <View pointerEvents="none" style={[styles.needle, { bottom: 20 + grow }]} />
        </View>
        {onRemove && <View style={styles.removeAir}><Tap instant style={styles.remove} onPress={onRemove} accessibilityLabel={'Quitar ' + (name || 'precio nuevo')}>
          <Text style={styles.removeLabel}>Quitar</Text>
        </Tap></View>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { overflow: 'hidden' },
  ruler: { height: TARGET, overflow: 'hidden', position: 'relative' },
  track: { position: 'absolute', left: 0, top: 0, height: TARGET, width: SPACING * STEPS + 32 },
  markSlot: { position: 'absolute', bottom: 0, width: 48, marginLeft: -24, height: TARGET, alignItems: 'center' },
  mark: { position: 'absolute', bottom: 21, width: 1, height: 8, backgroundColor: color.lineStrong },
  major: { height: 14, backgroundColor: color.priceEditable },
  // The ruler grows with its figures (up to 200 %), so they never reach the marks; the row says the value.
  markLabel: { ...type.small, fontSize: cappedSize(LABEL, LABEL_SCALE), lineHeight: cappedSize(LABEL_LINE, LABEL_SCALE), position: 'absolute', bottom: 4 },
  needle: { position: 'absolute', left: '50%', marginLeft: -1, bottom: 20, width: 2, height: 28, backgroundColor: color.ink },
  // P-39 round 2 (rule 6): the underline is only for what she renames; «Quitar» is a plain text action, like the others.
  removeAir: { paddingTop: space.sm, alignItems: 'flex-end' },
  remove: { minHeight: TARGET, minWidth: TARGET, alignItems: 'center', justifyContent: 'center' },
  // Ink, not blue: on priceSelected blue gives 4.34:1 and ink 7.35:1 (INFORME-GEMINI-387, Major 3).
  removeLabel: { ...type.button, fontSize: 15, color: color.ink },
});
