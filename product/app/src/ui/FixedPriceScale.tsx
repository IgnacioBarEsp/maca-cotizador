import { requireOptionalNativeModule } from 'expo';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, PanResponder, Platform, StyleSheet, Text, View, type DimensionValue, type ViewStyle } from 'react-native';
import { selectionTick } from '../platform/haptics';
import { fixedPriceScaleAccessibilityValue, fixedPriceScaleArrowDirection } from './fixedPriceScaleAccessibility';
import { cappedSize, ONE_LINE_MAX_SCALE } from './textScale';
import { color, space, TARGET, type } from './theme';

const webDragStyle = { touchAction: 'none', cursor: 'ew-resize', userSelect: 'none' } as unknown as ViewStyle;

type AndroidScaleKeys = {
  addListener(event: 'onArrow', listener: (event: { tag: number; key: string }) => void): { remove(): void };
  watch(tag: number, focus: boolean): Promise<void>;
  unwatch(tag: number): Promise<void>;
};
const androidKeys = Platform.OS === 'android' ? requireOptionalNativeModule<AndroidScaleKeys>('MacaPriceScaleKeys') : null;

export function FixedPriceScale({ min, max, step, majorEvery, labelEvery, value, label, format, onChange, vibration, autoFocus }: {
  min: number; max: number; step: number; majorEvery: number; labelEvery: number; value: number;
  label: string; format: (value: number) => string; onChange: (value: number) => void; vibration: boolean; autoFocus: boolean;
}) {
  const [width, setWidth] = useState(0);
  const control = useRef<View>(null);
  const count = (max - min) / step;
  const current = useRef({ min, max, step, width, value, onChange, vibration });
  current.current = { min, max, step, width, value, onChange, vibration };
  const origin = useRef(0);
  const last = useRef(value);
  const renderedValue = useRef(value);
  if (renderedValue.current !== value) {
    renderedValue.current = value;
    last.current = value;
  }

  function change(raw: number) {
    const scale = current.current;
    const next = Math.min(scale.max, Math.max(scale.min,
      scale.min + Math.round((raw - scale.min) / scale.step) * scale.step));
    if (next === last.current) return;
    last.current = next;
    if (scale.vibration) selectionTick();
    scale.onChange(next);
  }

  function at(x: number) {
    const scale = current.current;
    if (scale.width > 0) change(scale.min + x * (scale.max - scale.min) / scale.width);
  }

  const gesture = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      last.current = current.current.value;
      origin.current = event.nativeEvent.locationX;
      at(origin.current);
    },
    onPanResponderMove: (_, state) => at(origin.current + state.dx),
    onPanResponderTerminationRequest: () => false,
  }), []);

  function adjust(direction: 1 | -1) {
    const index = (last.current - min) / step;
    change(min + (direction > 0 ? Math.floor(index) + 1 : Math.ceil(index) - 1) * step);
  }

  const onNativeArrow = useEffectEvent((key: string) => {
    const direction = fixedPriceScaleArrowDirection(key);
    if (direction !== null) adjust(direction);
  });
  const laidOut = width > 0;
  useEffect(() => {
    const view = control.current;
    if (!laidOut || !view) return;
    if (Platform.OS === 'web') {
      if (autoFocus) view.focus();
      return;
    }
    const tag = findNodeHandle(view);
    if (tag === null) return;
    if (autoFocus) AccessibilityInfo.setAccessibilityFocus(tag);
    if (!androidKeys) return;
    const listener = androidKeys.addListener('onArrow', (event) => {
      if (event.tag === tag) onNativeArrow(event.key);
    });
    void androidKeys.watch(tag, autoFocus).catch(() => {});
    return () => {
      listener.remove();
      void androidKeys.unwatch(tag).catch(() => {});
    };
  }, [laidOut, autoFocus]);

  const numeric = fixedPriceScaleAccessibilityValue(Platform.OS, min, max, value, format);
  const webInput = Platform.OS === 'web' ? {
    tabIndex: 0 as const, 'aria-valuemin': numeric.min, 'aria-valuemax': numeric.max,
    'aria-valuenow': numeric.now, 'aria-valuetext': numeric.text,
    onKeyDown: (event: KeyboardEvent) => {
      const direction = fixedPriceScaleArrowDirection(event.key);
      if (direction !== null && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        if (!event.repeat) adjust(direction);
      }
    },
  } : {};
  const left = (tick: number) => (Math.max(0, Math.min(100, (tick - min) / (max - min) * 100)) + '%') as DimensionValue;

  return <View style={styles.inset}>
    <View ref={control} {...gesture.panHandlers} {...webInput} role="slider" accessible accessibilityRole="adjustable"
      focusable={Platform.OS === 'android' ? true : undefined}
      accessibilityLabel={label} accessibilityValue={numeric}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'increment') adjust(1);
        if (nativeEvent.actionName === 'decrement') adjust(-1);
      }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[styles.scale, Platform.OS === 'web' && webDragStyle]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: count + 1 }, (_, index) => {
          const tick = min + index * step;
          return <View key={tick} style={[styles.tick, index % majorEvery === 0 && styles.major, { left: left(tick) }]}>
            {index % labelEvery === 0 && Math.abs(tick - value) >= (max - min) * .065 &&
              <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={styles.caption}>{format(tick)}</Text>}
          </View>;
        })}
        <View style={[styles.needle, { left: left(value) }]}>
          <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.caption, styles.current]}>{format(value)}</Text>
        </View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: space.sm },
  scale: { height: TARGET, position: 'relative' },
  tick: { position: 'absolute', bottom: 21, width: 1.5, height: 8, backgroundColor: color.lineStrong },
  major: { height: 14, backgroundColor: color.priceEditable },
  needle: { position: 'absolute', bottom: 21, width: 2, height: 26, marginLeft: -1, backgroundColor: color.ink },
  // The scale keeps its height, so its figures grow a little and never over the marks; the value is large above it.
  caption: { ...type.small, position: 'absolute', bottom: -21, left: -19, width: 40, textAlign: 'center', fontSize: cappedSize(11, ONE_LINE_MAX_SCALE), lineHeight: cappedSize(type.small.lineHeight, ONE_LINE_MAX_SCALE) },
  current: { color: color.ink, fontFamily: type.strong.fontFamily },
});
