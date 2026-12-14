import { requireOptionalNativeModule } from 'expo';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, PanResponder, Platform, StyleSheet, Text, View, type DimensionValue, type ViewStyle } from 'react-native';
import { selectionTick } from '../platform/haptics';
import { fixedPriceScaleAccessibilityValue, fixedPriceScaleArrowDirection } from './fixedPriceScaleAccessibility';
import { cappedSize, useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';

// P-39 round 2 (INFORME-GEMINI-387, Major 1): the figures live inside the slider's own box, 20 px in from each side, so
// its focus ring never crosses «50» or «100»; and they grow with the text up to 200 %, the box growing with them.
const PAD = 20;
const LABEL_SCALE = 2;
const LABEL_LINE = 13;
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
    if (scale.width > 2 * PAD) change(scale.min + (x - PAD) * (scale.max - scale.min) / (scale.width - 2 * PAD));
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
  const grow = Math.min(Math.max(useTextScale(), 1), LABEL_SCALE);
  const band = Math.ceil(LABEL_LINE * grow) + 4;
  const caption = { bottom: -(21 + band - 2) };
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
      style={[styles.scale, { height: TARGET + band }, Platform.OS === 'web' && webDragStyle]}>
      <View style={styles.track} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: count + 1 }, (_, index) => {
          const tick = min + index * step;
          return <View key={tick} style={[styles.tick, { bottom: 21 + band }, index % majorEvery === 0 && styles.major, { left: left(tick) }]}>
            {index % labelEvery === 0 && Math.abs(tick - value) >= (max - min) * .065 * grow &&
              <Text maxFontSizeMultiplier={LABEL_SCALE} style={[styles.caption, caption, tick === min && styles.first, tick === max && styles.last]}>{format(tick)}</Text>}
          </View>;
        })}
        <View style={[styles.needle, { bottom: 21 + band, left: left(value) }]}>
          <Text maxFontSizeMultiplier={LABEL_SCALE} style={[styles.caption, caption, styles.current]}>{format(value)}</Text>
        </View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  // The track keeps its old place: the box reaches 12 px further out on each side and the track starts 20 px inside it.
  inset: { marginHorizontal: space.sm - PAD },
  scale: { height: TARGET, position: 'relative' },
  track: { position: 'absolute', top: 0, bottom: 0, left: PAD, right: PAD },
  tick: { position: 'absolute', bottom: 21, width: 1.5, height: 8, backgroundColor: color.lineStrong },
  major: { height: 14, backgroundColor: color.priceEditable },
  needle: { position: 'absolute', bottom: 21, width: 2, height: 26, marginLeft: -1, backgroundColor: color.ink },
  // The box grows with its figures (up to 200 %), so they never reach the marks; the value is large above it.
  caption: { ...type.small, position: 'absolute', left: -27, width: 56, textAlign: 'center', fontSize: cappedSize(11, LABEL_SCALE), lineHeight: cappedSize(LABEL_LINE, LABEL_SCALE) },
  current: { color: color.ink, fontFamily: type.strong.fontFamily },
  // The end figures lean inward, so at 200 % «100» still ends inside the box and its focus ring.
  first: { left: -1, textAlign: 'left' },
  last: { left: -55, textAlign: 'right' },
});
