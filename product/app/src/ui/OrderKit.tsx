import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { parseShopDate, shopDateText } from '../catalog/format';
import { PAYMENT_NAMES } from '../order/payments';
import { Icon } from './art';
import { Body, Eyebrow, Tap, useReducedMotion } from './kit';
import { pathLength } from './pathLength';
import { cappedSize, ONE_LINE_MAX_SCALE } from './textScale';
import { color, fontAssets, motion, radius, space, TARGET, textInputTarget, type } from './theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const easing = Easing.bezier(...motion.pressCurve);

function useTrace(value: number, length: number, drawOnMount = false) {
  const reduced = useReducedMotion();
  const completion = useSharedValue(drawOnMount && !reduced ? 0 : value);
  useEffect(() => {
    completion.set(reduced ? value : withTiming(value, { duration: 220, easing, reduceMotion: ReduceMotion.System }));
    return () => cancelAnimation(completion);
  }, [completion, value, reduced]);
  return useAnimatedProps(() => ({ strokeDashoffset: length * (1 - completion.get()) }));
}

const GOLD_DRAWINGS = {
  calendar: 'M 9,19 H 53 V 45 L 44,55 H 9 Z M 9,29 H 53 M 20,13 V 23 M 42,13 V 23 M 19,39 H 27 M 33,39 H 42 M 19,47 H 27',
  message: 'M 13,15 H 51 Q 57,15 57,21 V 40 Q 57,46 51,46 H 28 L 15,54 V 46 H 13 Q 7,46 7,40 V 21 Q 7,15 13,15 Z M 17,27 H 47 M 17,35 H 39',
  gift: 'M 12,30 H 52 V 55 H 12 Z M 8,23 H 56 V 31 H 8 Z M 32,23 V 55 M 32,23 C 16,24 13,9 22,10 C 27,10 31,17 32,23 C 43,7 52,9 50,16 C 49,22 40,25 32,23 Z',
  // The bow chosen by Ignacio on 9 Dec 2026 (#127): a knot in the centre, loops with their fold and V-cut tails.
  bow: 'M 29.6,24.2 Q 32,22.8 34.4,24.2 Q 35.4,28 34.4,31.8 Q 32,33.2 29.6,31.8 Q 28.6,28 29.6,24.2 Z M 29,25.2 C 22.5,18.5 10.5,13.5 5.8,19.2 C 2.4,23.6 6.4,30.6 14.2,31.2 C 19.4,31.6 24.4,30.8 29,29.6 M 11.5,22.6 C 16.5,23.4 22,25.4 28.6,27.4 M 35,25.2 C 41.5,18.5 53.5,13.5 58.2,19.2 C 61.6,23.6 57.6,30.6 49.8,31.2 C 44.6,31.6 39.6,30.8 35,29.6 M 52.5,22.6 C 47.5,23.4 42,25.4 35.4,27.4 M 30.4,32.6 C 29.2,38.5 26.2,44.5 20.5,50.5 L 24.6,50.2 L 26.2,54.4 C 29.6,47.6 32,40.6 32.6,33.2 M 33.6,32.6 C 34.8,38.5 37.8,44.5 43.5,50.5 L 39.4,50.2 L 37.8,54.4 C 34.4,47.6 32,40.6 31.4,33.2',
  cut: 'M 7,38 C 15,25 20,25 28,28 M 40,31 C 47,33 51,31 56,24 M 31,20 L 35,26 M 35,39 L 39,45',
} as const;

/** Each drawing's real stroke length, so drawing it in ends exactly with the drawing complete (D9). */
const GOLD_LENGTHS = Object.fromEntries(Object.entries(GOLD_DRAWINGS).map(([kind, d]) => [kind, Math.ceil(pathLength(d))])) as Record<keyof typeof GOLD_DRAWINGS, number>;

export function GoldDrawing({ kind, size = 52, draw = false }: { kind: keyof typeof GOLD_DRAWINGS; size?: number; draw?: boolean }) {
  const length = GOLD_LENGTHS[kind];
  const trace = useTrace(1, length, draw);
  return <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {draw ? <AnimatedPath d={GOLD_DRAWINGS[kind]} fill="none" stroke={color.goldText} strokeWidth={1.45}
        strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[length, length]} animatedProps={trace} />
        : <Path d={GOLD_DRAWINGS[kind]} fill="none" stroke={color.goldText} strokeWidth={1.45} strokeLinecap="round" strokeLinejoin="round" />}
    </Svg>
  </View>;
}

export function BowRule() {
  return <View style={styles.bowRule} aria-hidden pointerEvents="none">
    <View style={styles.bowLine} />
    <GoldDrawing kind="bow" size={28} />
    <View style={styles.bowLine} />
  </View>;
}

export function GoldRibbon({ progress, ending }: { progress: number; ending?: 'bow' | 'cut' }) {
  const path = 'M 2,17 C 45,1 66,36 111,19 S 180,6 213,17 S 260,27 296,11';
  const length = 320;
  const trace = useTrace(Math.max(0.025, Math.min(progress, 1)), length);
  return <View style={styles.ribbon} aria-hidden pointerEvents="none">
    <Svg style={styles.flex} width="100%" height={30} viewBox="0 0 300 32" preserveAspectRatio="none">
      <Path d={path} fill="none" stroke={color.line} strokeWidth={1.3} />
      <AnimatedPath d={path} fill="none" stroke={color.gold} strokeWidth={2.4} strokeLinecap="round" strokeDasharray={[length, length]} animatedProps={trace} />
    </Svg>
    {ending && <GoldDrawing kind={ending} size={51} />}
  </View>;
}

export function RibbonStitch({ stitched, mark, tying }: { stitched: boolean; mark?: 'bow' | 'cut'; tying?: boolean }) {
  const path = 'M 12,0 C 5,19 21,28 12,43 S 7,60 12,67';
  const trace = useTrace(stitched ? 1 : 0, 85);
  return <View style={styles.stitch} aria-hidden pointerEvents="none">
    {mark ? <GoldDrawing kind={mark} size={36} draw={tying && mark === 'bow'} /> : <Svg width={27} height="100%" viewBox="0 0 24 67" preserveAspectRatio="none">
      <Path d={path} fill="none" stroke={color.lineStrong} strokeWidth={1.2} />
      <AnimatedPath d={path} fill="none" stroke={color.gold} strokeWidth={2.2} strokeLinecap="round" strokeDasharray={[85, 85]} animatedProps={trace} />
    </Svg>}
  </View>;
}

export function PaymentRing({ paid, total }: { paid: bigint; total: number }) {
  const denominator = BigInt(total);
  const positivePaid = paid > 0n ? paid : 0n;
  const percent = total > 0 ? ((positivePaid * 100n + denominator / 2n) / denominator).toString() : '0';
  const fraction = total > 0 ? Number(positivePaid > denominator ? denominator : positivePaid) / total : 0;
  const trace = useTrace(fraction, 239);
  const arc = 'M 44,6 A 38,38 0 1 1 43.999,6';
  return <View style={styles.ring} accessibilityLabel={percent + ' por ciento pagado'} accessible>
    <View style={StyleSheet.absoluteFill} aria-hidden pointerEvents="none">
      <Svg width={88} height={88} viewBox="0 0 88 88">
        <Path d={arc} fill="none" stroke={color.lineStrong} strokeWidth={1.6} strokeDasharray={[2, 5]} />
        <AnimatedPath d={arc} fill="none" stroke={color.goldText} strokeWidth={2.1} strokeLinecap="round" strokeDasharray={[239, 239]} animatedProps={trace} />
      </Svg>
    </View>
    <Text style={styles.ringValue} aria-hidden>{percent} %</Text>
  </View>;
}

export function EditorialFolio({ value }: { value: string }) {
  // The folio stays on one line: it grows at most to 1.2× with the text, like a price (#190, #281).
  const size = value.length > 14 ? 30 : value.length > 10 ? 39 : 55;
  return <Text accessibilityRole="header" maxFontSizeMultiplier={ONE_LINE_MAX_SCALE}
    style={[styles.folio, { fontSize: cappedSize(size, ONE_LINE_MAX_SCALE), lineHeight: cappedSize(Math.round(size * 1.13), ONE_LINE_MAX_SCALE) }]}>{value}</Text>;
}

export function PaperSegments<T extends string>({ options, value, names, onChange }: {
  options: readonly T[]; value: T | ''; names: Record<T, string>; onChange: (value: T) => void;
}) {
  return <View style={styles.segments} accessibilityRole="tablist">
    {options.map((item) => <View key={item} style={styles.segmentColumn}>
      <Tap instant accessibilityRole="tab" selected={value === item} accessibilityLabel={names[item]}
        style={[styles.segment, value === item && styles.segmentSelected]} onPress={() => onChange(item)}>
        <Text style={[styles.segmentText, value === item && styles.segmentTextSelected]}>{names[item]}</Text>
      </Tap>
    </View>)}
  </View>;
}

// React Native Web forwards these CSS properties. They are only applied on web.
export const webWriteStyle = { outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle;
const webMultilineStyle = { fieldSizing: 'content', resize: 'none', overflowY: 'auto' } as TextStyle;

export function OrderWrite({ label, emphasis, suffix, plainLabel, inkControl, onFocus, onBlur, multiline = false, ...props }: TextInputProps & {
  label: string; emphasis?: 'amount' | 'date' | 'name' | 'when'; suffix?: string; plainLabel?: boolean; inkControl?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const longAmount = emphasis === 'amount' && (props.value?.length ?? 0) > 9;
  const web = Platform.OS === 'web';
  const blur: NonNullable<TextInputProps['onBlur']> = (event) => {
    if (web && (multiline || emphasis === 'name')) {
      const input = event.target as unknown as HTMLInputElement | HTMLTextAreaElement;
      if (!multiline) input.setSelectionRange(0, 0);
      input.scrollLeft = 0;
      input.scrollTop = 0;
    }
    setFocused(false);
    onBlur?.(event);
  };
  return <View style={styles.write}>
    {plainLabel ? <Body muted>{label}</Body> : <Eyebrow>{label}</Eyebrow>}
    <View testID="order-write-row" style={[styles.writeRow, multiline && styles.writeTop, inkControl && styles.writeRowInk,
      focused && (inkControl ? styles.writeFocusedInk : styles.writeFocused)]}>
      <TextInput {...props} accessibilityLabel={label} multiline={multiline} placeholderTextColor="rgba(46,74,99,0.78)"
        onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={blur}
        style={[styles.writeInput, web && webWriteStyle, emphasis && styles.editorialInput,
          emphasis === 'amount' && styles.amountInput, emphasis === 'when' && styles.whenInput, longAmount && styles.longAmount,
          multiline && emphasis !== 'when' && styles.writeMultiline,
          multiline && emphasis === 'name' && styles.writeMultilineSerif,
          multiline && web && webMultilineStyle]} />
      {suffix && <Text style={[styles.suffix, inkControl && styles.paperRowInk]}>{suffix}</Text>}
    </View>
  </View>;
}

/**
 * A date the florist reads and writes as «8 de diciembre» (A-04). It hands back the ISO date, or what she wrote while it
 * is not a date yet, so the caller's own check still says the date is missing.
 */
export function ShopDateWrite({ value, onDate, now, future = false, onBlur, ...props }: Omit<ComponentProps<typeof OrderWrite>, 'value' | 'onChangeText'> & {
  /** A field that only takes today onwards: a day and month without a year is the next occurrence. */
  value: string; onDate: (value: string) => void; now: Date; future?: boolean;
}) {
  const display = () => shopDateText(value, now, future);
  const [text, setText] = useState(display);
  useEffect(() => {
    if (parseShopDate(text, now, future) !== value && text !== value) setText(display());
    // Only an outside change of the value rewrites what she is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const formatEnteredDate = () => {
    setText(display());
  };
  return <OrderWrite {...props} accessibilityHint="Día y mes, como 8 de diciembre" inputMode="text" value={text}
    onChangeText={(next) => {
      const dateText = props.multiline ? next.replace(/\s*[\r\n]+\s*/g, ' ') : next;
      setText(dateText);
      onDate(parseShopDate(dateText, now, future) ?? dateText);
    }}
    onSubmitEditing={props.multiline ? formatEnteredDate : props.onSubmitEditing}
    onBlur={(event) => { formatEnteredDate(); onBlur?.(event); }} />;
}

export function PaperRow({ label, detail, selected, onPress, plain, disabled, controlRef, tabIndex, onKeyDown }: {
  label: string; detail?: string; selected?: boolean; onPress: () => void; plain?: boolean; disabled?: boolean;
  controlRef?: (node: View | null) => void; tabIndex?: 0 | -1; onKeyDown?: ComponentProps<typeof Tap>['onKeyDown'];
}) {
  return <Tap ref={controlRef} wide instant accessibilityLabel={detail ? label + ', ' + detail : label}
    accessibilityRole={selected === undefined ? 'button' : 'radio'} checked={selected} onPress={onPress} disabled={disabled}
    tabIndex={tabIndex} onKeyDown={onKeyDown}
    style={[styles.paperRow, plain && styles.paperRowPlain, selected && !plain && styles.paperRowSelected]}>
    <View style={styles.paperRowCopy}>
      <Text style={type.heading}>{label}</Text>
      {detail && <Body muted>{detail}</Body>}
    </View>
    <Text aria-hidden style={[styles.disclosureSign, plain && styles.paperRowInk]}>{selected === undefined ? '›' : selected ? '✓' : ''}</Text>
  </Tap>;
}

function radioArrowOffset(key: string): number {
  return key === 'ArrowDown' || key === 'ArrowRight' ? 1 : key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 0;
}

export function OrderPaymentMethods({ value, onChange, onClose, disabled }: {
  value: PaymentMethod; onChange: (method: PaymentMethod) => void; onClose?: () => void; disabled?: boolean;
}) {
  const rows = useRef<(View | null)[]>([]);
  const initialFocus = useRef(onClose ? PAYMENT_METHODS.indexOf(value) : -1);
  useLayoutEffect(() => {
    if (Platform.OS === 'web') rows.current[initialFocus.current]?.focus();
  }, []);
  return <View accessibilityRole="radiogroup" accessibilityLabel="Forma de pago">
    {PAYMENT_METHODS.map((method, index) => <PaperRow key={method} plain label={PAYMENT_NAMES[method]}
      selected={method === value} disabled={disabled} tabIndex={method === value ? 0 : -1}
      controlRef={(node) => { rows.current[index] = node; }}
      onKeyDown={(event) => {
        const delta = radioArrowOffset(event.key);
        if (delta) {
          event.preventDefault();
          const next = (index + delta + PAYMENT_METHODS.length) % PAYMENT_METHODS.length;
          onChange(PAYMENT_METHODS[next]!);
          rows.current[next]?.focus();
        } else if (onClose && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onPress={() => { onChange(method); onClose?.(); }} />)}
  </View>;
}

export function TitleFilter<T extends string>({ label, accessibilityLabel, groupLabel, open, onToggle, options, value, names, onSelect, titleStyle, titleMaxScale, iconSize = 18 }: {
  label: string; accessibilityLabel: string; groupLabel: string; open: boolean; onToggle: () => void;
  options: readonly T[]; value: T; names: Record<T, string>; onSelect: (option: T) => void;
  titleStyle: TextStyle; titleMaxScale: number; iconSize?: number;
}) {
  const trigger = useRef<View | null>(null);
  const items = useRef<(View | null)[]>([]);
  const [active, setActive] = useState(() => Math.max(0, options.indexOf(value)));
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    const previouslyOpen = wasOpen.current;
    wasOpen.current = open;
    if (open) {
      if (!previouslyOpen) {
        const current = Math.max(0, options.indexOf(value));
        setActive(current);
        if (Platform.OS === 'web') items.current[current]?.focus();
      } else if (Platform.OS === 'web') {
        items.current[active]?.focus();
      }
    } else if (previouslyOpen) {
      const title = trigger.current;
      if (!title) return;
      if (Platform.OS === 'web') title.focus();
      if (Platform.OS === 'android') {
        // Wait for the menu to unmount before restoring the screen reader's focus.
        const frame = requestAnimationFrame(() => {
          if (trigger.current === title) AccessibilityInfo.sendAccessibilityEvent(title, 'focus');
        });
        return () => cancelAnimationFrame(frame);
      }
    }
  }, [open, active, options, value]);
  return <>
    <Tap ref={trigger} wide instant expanded={open} accessibilityLabel={accessibilityLabel} style={styles.filterTrigger} onPress={onToggle}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={titleMaxScale} style={titleStyle}>{label}</Text>
      <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
        <Icon name="chevron" size={iconSize} tint={color.ink} />
      </View>
    </Tap>
    {open && (
      <View accessibilityRole="radiogroup" accessibilityLabel={groupLabel} style={styles.filterMenu}>
        {options.map((option, index) => (
          <PaperRow
            key={option}
            plain
            label={names[option]}
            selected={value === option}
            controlRef={(node) => { items.current[index] = node; }}
            tabIndex={index === active ? 0 : -1}
            onKeyDown={(event) => {
              const delta = radioArrowOffset(event.key);
              if (delta) {
                event.preventDefault();
                setActive((index + delta + options.length) % options.length);
              } else if (event.key === 'Escape') {
                event.preventDefault();
                onToggle();
              }
            }}
            onPress={() => onSelect(option)}
          />
        ))}
      </View>
    )}
  </>;
}

export function OrderDisclosure({ label, children, openByDefault = false, inkSign, expanded, onToggle }: {
  label: string; children: ReactNode; openByDefault?: boolean; inkSign?: boolean; expanded?: boolean; onToggle?: () => void;
}) {
  const [internalOpen, setOpen] = useState(openByDefault);
  const open = expanded ?? internalOpen;
  return <View style={styles.disclosure}>
    <Tap wide instant accessibilityLabel={label} expanded={open} style={styles.disclosureTap} onPress={onToggle ?? (() => setOpen(!open))}>
      <Text style={styles.disclosureLabel}>{label}</Text><Text aria-hidden style={[styles.disclosureSign, inkSign && styles.paperRowInk]}>{open ? '−' : '+'}</Text>
    </Tap>
    {open && <View style={styles.disclosureContent}>{children}</View>}
  </View>;
}

export function OrderEmpty({ title, detail, kind = 'gift' }: { title: string; detail?: string; kind?: keyof typeof GOLD_DRAWINGS }) {
  return <View style={styles.empty}>
    <GoldDrawing kind={kind} size={76} />
    <Text style={type.heading}>{title}</Text>
    {detail && <Body center muted>{detail}</Body>}
  </View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bowRule: { alignItems: 'center', flexDirection: 'row', gap: space.xs },
  bowLine: { flex: 1, height: 1, backgroundColor: color.gold },
  ribbon: { minHeight: 30, flexDirection: 'row', alignItems: 'center' },
  stitch: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 36, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 88, height: 88, justifyContent: 'center', alignItems: 'center' },
  ringValue: { fontFamily: fontAssets.serif, fontSize: 22, color: color.ink },
  folio: { fontFamily: fontAssets.sansSemibold, color: color.ink, letterSpacing: -1.6, fontVariant: ['lining-nums', 'tabular-nums'] },
  segments: { flexDirection: 'row', gap: space.sm },
  segmentColumn: { flex: 1 },
  segment: { minHeight: TARGET, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs, borderBottomWidth: 1, borderBottomColor: color.line },
  segmentSelected: { borderBottomWidth: 2, borderBottomColor: color.goldText },
  segmentText: { ...type.small, fontFamily: fontAssets.sansSemibold, textAlign: 'center', color: color.ink },
  segmentTextSelected: { color: color.goldText },
  write: { gap: 2, minWidth: 0 },
  writeRow: { minWidth: 0, flexDirection: 'row', gap: space.sm, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', borderBottomColor: color.lineStrong, borderRadius: radius.sm },
  writeRowInk: { borderBottomColor: color.clientEditable },
  writeFocused: { borderColor: color.goldText, borderBottomColor: color.goldText },
  writeFocusedInk: { borderColor: color.ink, borderBottomColor: color.ink },
  writeTop: { alignItems: 'flex-start' },
  writeInput: { ...textInputTarget, flex: 1, minWidth: 0, paddingVertical: space.sm, paddingHorizontal: space.xs, fontFamily: fontAssets.sans, fontSize: 16, color: color.ink },
  editorialInput: { fontFamily: fontAssets.serif, fontSize: 27 },
  whenInput: { fontSize: 22 },
  amountInput: { fontFamily: fontAssets.serif, fontSize: 37, lineHeight: 46 },
  longAmount: { fontSize: 21 },
  writeMultiline: { minHeight: 72, maxHeight: 4 * 22 + 2 * space.sm, lineHeight: 22, textAlignVertical: 'top' },
  writeMultilineSerif: { maxHeight: 4 * 34 + 2 * space.sm, lineHeight: 34 },
  suffix: { ...type.heading, flexShrink: 0, color: color.goldText },
  paperRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm,
    paddingHorizontal: space.sm, borderBottomWidth: 1, borderBottomColor: color.line, backgroundColor: color.paper },
  paperRowSelected: { borderBottomColor: color.goldText, borderBottomWidth: 2 },
  paperRowPlain: { backgroundColor: 'transparent', paddingHorizontal: 0 },
  paperRowInk: { color: color.ink },
  paperRowCopy: { flex: 1, minWidth: 0, gap: space.xs },
  filterTrigger: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start' },
  filterMenu: { borderTopWidth: 1, borderColor: color.line },
  disclosure: { borderTopWidth: 1, borderTopColor: color.line },
  disclosureTap: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: TARGET, gap: space.sm },
  disclosureLabel: { ...type.strong, flexShrink: 1, fontFamily: fontAssets.sansSemibold },
  disclosureSign: { ...type.heading, color: color.goldText },
  disclosureContent: { gap: space.md, paddingBottom: space.md },
  empty: { gap: space.sm, alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.md, borderRadius: radius.lg },
});
