// MACA components, direction B (D-046): one light theme, targets of 48 px, buttons of 56 px, visible labels,
// icons always with text, accessible names on every control, and motion that respects «reducir movimiento».
import { guardedMeasure } from './measureGuard';
import { Children, createContext, forwardRef, useContext, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, useWindowDimensions, type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { cubicBezier, Easing, LayoutAnimationConfig, ReduceMotion, useAnimatedStyle, useReducedMotion as useInitialReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { stepQuantity } from '../catalog/format';
import { selectionTick } from '../platform/haptics';
import { phonePreferences } from '../platform/preferences';
import { Bouquet, BrandFlowers, Icon, MaterialArt, type BouquetKind, type IconName } from './art';
import { canAnimatePress, noticeAppearance, noticeEntrance, noticeExit, prefersReducedMotion } from './motion';
import type { SaveStatus } from './saveStatus';
import { Modal } from './sheet';
import { underlineLines, type UnderlineLine } from './underline';
import { SkeletonBlock, useSkeletonDelay } from './Skeleton';
import { stepperLabel, stepperUnitText, stepperUnreadable } from './stepperState';
import { photoView, SKELETON_PULSE_AFTER_MS } from './skeletonState';
import { fieldLineLook } from './fieldLine';
import { BUTTON_HEIGHT, TARGET, color, fontAssets, motion, radius, shadow, space, textInputTarget, type } from './theme';
export { SIDE_NAV_FROM, sideNavWidth, wideColumn } from './wide';
import { RAIL_GUTTER } from './wide';
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE, pixelsOf, TITLE_MAX_SCALE, useTextScale } from './textScale';

export const MIN_TARGET = TARGET;
const WORDMARK = require('../../assets/brand/maca-wordmark.png') as number;
export { useBack } from './back';

export function useReducedMotion(): boolean {
  const preferences = useSyncExternalStore(phonePreferences.subscribe, phonePreferences.getSnapshot, phonePreferences.getSnapshot);
  const initial = useInitialReducedMotion();
  const [reduced, setReduced] = useState(initial);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReduced(media.matches);
      update();
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    let readInitialPreference = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      readInitialPreference = false;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (readInitialPreference) setReduced(value);
    }).catch(() => undefined);
    return () => {
      readInitialPreference = false;
      subscription.remove();
    };
  }, []);
  return prefersReducedMotion(reduced, preferences.motion);
}

/** On the web, Space must also toggle switches and select radios (WAI-ARIA); Enter already presses any control. */
function spaceKey(action: () => void, onKeyDown?: (event: KeyboardEvent) => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        action();
      } else {
        onKeyDown?.(event);
      }
    },
  };
}

interface TapProps {
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab' | 'link' | 'radio' | 'checkbox';
  disabled?: boolean;
  selected?: boolean;
  expanded?: boolean;
  checked?: boolean;
  /** Wide surfaces change their background instead of shrinking (motion rules). */
  wide?: boolean;
  /** Frequent actions answer at once, without any animation (motion rule 1). */
  instant?: boolean;
  onKeyDown?: (event: KeyboardEvent) => void;
  tabIndex?: 0 | -1;
  /** The control draws its own disabled colors, readable on cream, instead of fading (P-21, Orquestador). */
  solidDisabled?: boolean;
}

const pressTransition = {
  transitionProperty: 'transform',
  transitionTimingFunction: cubicBezier(...motion.pressCurve),
} as const;
const restScale = { transform: [{ scale: 1 }], transitionDuration: motion.release };
const pressedScale = { transform: [{ scale: motion.pressScale }], transitionDuration: motion.press };
const touchRetention = { top: 12, bottom: 12, left: 12, right: 12 };
const immediatePress = Platform.OS === 'web' ? { delayPressIn: 0 } : { unstable_pressDelay: 0 };

/** Move the visual surface while its target remains fixed. */
export const Tap = forwardRef<View, TapProps>(function Tap(
  { onPress, children, style, accessibilityLabel, accessibilityRole = 'button', disabled, selected, expanded, checked, wide, instant, onKeyDown, tabIndex, solidDisabled }: TapProps,
  ref,
) {
  const reduced = useReducedMotion();
  const keyboardPress = useRef(false);
  const animatePress = canAnimatePress({ reduced, wide, instant, disabled, tab: accessibilityRole === 'tab' });
  return (
    <Pressable
      ref={ref}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      aria-disabled={!!disabled}
      aria-selected={accessibilityRole === 'tab' ? !!selected : undefined}
      aria-expanded={expanded}
      aria-checked={checked}
      tabIndex={Platform.OS === 'web' ? tabIndex : undefined}
      disabled={disabled}
      onPress={onPress}
      onPressIn={(event) => { keyboardPress.current = Platform.OS === 'web' && event.type === 'keydown'; }}
      {...(Platform.OS === 'web' && onKeyDown ? { onKeyDown } : {})}
      hitSlop={4}
      pressRetentionOffset={touchRetention}
      {...immediatePress}
      {...(accessibilityRole === 'radio' && !disabled ? spaceKey(onPress, onKeyDown) : {})}
    >
      {({ pressed }) => (
        <Animated.View style={[
          style, animatePress && pressTransition, animatePress && (pressed && !keyboardPress.current ? pressedScale : restScale),
          wide && pressed && styles.pressedWide, !wide && !animatePress && pressed && styles.pressedInstant, disabled && !solidDisabled && styles.disabled,
        ]}>
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
});

export function Screen({ children, footer, scrollKey, scrollRef, contentStyle, onScrollY, onViewportHeight }: {
  children: ReactNode; footer?: ReactNode; scrollKey?: string | number; scrollRef?: React.RefObject<ScrollView | null>; contentStyle?: StyleProp<ViewStyle>;
  /** For a screen that scrolls a line into view itself: where the list is and how tall its window is (P-11). */
  onScrollY?: (y: number) => void; onViewportHeight?: (height: number) => void;
}) {
  const internalScroll = useRef<ScrollView>(null);
  const scroll = scrollRef ?? internalScroll;
  useEffect(() => {
    if (scrollKey !== undefined) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, scrollKey]);
  return (
    <LayoutAnimationConfig skipExiting>
      <View style={styles.flex} collapsable={false}>
        <ScrollView ref={scroll} style={styles.screen} contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled"
          onScroll={onScrollY && ((event) => onScrollY(event.nativeEvent.contentOffset.y))} scrollEventThrottle={onScrollY ? 16 : undefined}
          onLayout={onViewportHeight && ((event) => onViewportHeight(event.nativeEvent.layout.height))}>
          {children}
        </ScrollView>
        {footer}
      </View>
    </LayoutAnimationConfig>
  );
}

export function ChevronRow({ label, onPress, expanded, note }: { label: string; onPress: () => void; expanded?: boolean; note?: string }) {
  return (
    <Tap wide instant style={styles.chevronRow} accessibilityLabel={note ? `${label}, ${note}` : label} expanded={expanded} onPress={onPress}>
      {note ? (
        <View style={{ flexShrink: 1 }}><Text style={type.heading}>{label}</Text><Text style={[type.small, { color: color.muted }]}>{note}</Text></View>
      ) : <Text style={type.heading}>{label}</Text>}
      <Icon name="chevron" size={15} tint={color.muted} />
    </Tap>
  );
}

/** The brand bar of the main tabs: the logo on its own blue, the deck flowers and the saving state in plain words. */
export function BrandBar({ status, onPress }: { status: SaveStatus; onPress: () => void }) {
  const tint = status.tone === 'warn' ? color.goldText : status.tone === 'ok' ? color.sageText : color.muted;
  const pill = (
    <>
      <Icon name={status.tone === 'ok' ? 'check' : status.tone === 'warn' ? 'lock' : 'cloud'} size={14} tint={tint} weight={2.4} />
      <Text style={[styles.savedText, { color: tint }]}>{status.label}</Text>
      <Icon name="chevron" size={13} tint={tint} weight={2.4} />
    </>
  );
  // The pill hangs over the bar's edge. The wrapper reaches below it, so on Android the whole 48 px target sits inside
  // its parent and receives touches (review re-check).
  return (
    <View style={styles.brandWrap} pointerEvents="box-none">
      <View style={styles.brandBar}>
        <View style={styles.brandClip} pointerEvents="none">
          <View style={styles.brandFlowers}>
            <BrandFlowers />
          </View>
        </View>
        <Image source={WORDMARK} style={styles.wordmark} resizeMode="contain" accessibilityRole="image" accessibilityLabel="MACA D'tallitos florales" />
      </View>
      <Pressable accessibilityRole="button" accessibilityLiveRegion="polite" accessibilityLabel={`${status.label}. Abrir «Guardado y avisos»`} onPress={onPress} style={({ pressed }) => [styles.savedTarget, pressed && styles.pressedInstant]} {...immediatePress}>
        <View style={[styles.savedPill, status.needsAction && styles.savedPillWarn]}>{pill}</View>
      </Pressable>
    </View>
  );
}

export function BackBar({ label, onPress, right, controlRef }: { label: string; onPress: () => void; right?: ReactNode; controlRef?: Ref<View> }) {
  return (
    <View style={styles.backBar}>
      {/* The pressable itself takes no style, so this box lets the way back shrink and wrap with the text at 200 %. */}
      <View style={styles.backShrink}>
        <Tap ref={controlRef} onPress={onPress} accessibilityLabel={`Regresar a ${label}`} style={styles.backTap}>
          <Icon name="back" size={22} />
          <Text style={[type.strong, styles.backText]}>{label}</Text>
        </Tap>
      </View>
      {right}
    </View>
  );
}

/** The raised copy of «‹ label» that the house window keeps above its veil when it grows from the way back (#204). */
export function BackCopy({ label }: { label: string }) {
  return <View style={styles.backTap}><Icon name="back" size={22} /><Text style={[type.strong, styles.backText]}>{label}</Text></View>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={type.eyebrow}>{children}</Text>;
}

export function Title({ children, size = 'display', focusRef }: { children: ReactNode; size?: 'display' | 'title'; focusRef?: Ref<Text> }) {
  // With `focusRef` the title can take focus when its view opens (tabIndex -1 on web: focusable by code, not by Tab).
  return (
    <Text ref={focusRef} {...(focusRef && Platform.OS === 'web' ? ({ tabIndex: -1 } as object) : {})}
      style={size === 'display' ? styles.displayTitle : type.title} maxFontSizeMultiplier={size === 'display' ? TITLE_MAX_SCALE : undefined} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text style={type.heading} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, muted, center }: { children: ReactNode; muted?: boolean; center?: boolean }) {
  return <Text style={[muted ? type.small : type.body, center && styles.center]}>{children}</Text>;
}

export function AmountPanel({ label, amount, children, stacked = false, plain = false }: {
  label: string; amount: string; children?: ReactNode; stacked?: boolean; plain?: boolean;
}) {
  return (
    <View
      testID={stacked ? 'order-amount-stack' : undefined}
      style={[plain ? styles.amountPlain : styles.amountPanel, !plain && stacked && styles.amountStacked]}
    >
      {plain ? <>
        <View style={styles.amountPlainRow}>
          <Text style={type.small}>{label}</Text>
          <Text style={type.bigPrice}>{amount}</Text>
        </View>
        {children}
      </> : stacked ? <>
        <Text style={type.eyebrow}>{label}</Text>
        <Text style={[type.bigPrice, amount.length > 10 && styles.longPrice]}>{amount}</Text>
        {children}
      </> : <>
        <View style={styles.amountCaption}><Text style={type.eyebrow}>{label}</Text>{children}</View>
        <Text style={type.bigPrice}>{amount}</Text>
      </>}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

// Every notice is a written note: a semibold line with no background or border, only its colour changes
// (warn in #201; info, ok and error in #204, alternative A chosen by Ignacio on 8 Dec 2026).
const NOTICE_TONES = {
  info: { text: color.ink },
  ok: { text: color.sageText },
  warn: { text: color.goldText },
  error: { text: color.danger },
} as const;

// Keep the same shared value when the text or tone changes. The wrapper stays in the layout flow.
const noticeEasing = Easing.bezier(...motion.enter);
const noticeExitEasing = Easing.bezier(...motion.exit);

function NoticeMotion({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0);
  useEffect(() => {
    const { target, duration } = noticeEntrance(reduced);
    opacity.value = withTiming(target, { duration, easing: noticeEasing, reduceMotion: ReduceMotion.Never });
  }, [opacity, reduced]);
  const style = useAnimatedStyle(() => noticeAppearance(opacity.value, reduced), [reduced]);
  const fadeOut = () => {
    'worklet';
    const exit = noticeExit(opacity.value, reduced);
    return {
      initialValues: exit.initialValues,
      animations: { opacity: withTiming(exit.target, { duration: exit.duration, easing: noticeExitEasing, reduceMotion: ReduceMotion.Never }) },
    };
  };
  return (
    <Animated.View collapsable={false} style={style} exiting={Platform.OS === 'web' ? undefined : fadeOut}>
      {children}
    </Animated.View>
  );
}

export function Notice({ tone = 'info', children, animated = false }: { tone?: keyof typeof NOTICE_TONES; children: ReactNode; animated?: boolean }) {
  const palette = NOTICE_TONES[tone];
  const content = (
    <View accessibilityLiveRegion="polite" accessibilityRole={tone === 'error' ? 'alert' : undefined}>
      <Text style={[styles.noticeLine, { color: palette.text }]}>{children}</Text>
    </View>
  );
  return animated ? <NoticeMotion>{content}</NoticeMotion> : content;
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.splash} accessibilityLabel={label}>
      <Image source={WORDMARK} style={styles.loadingMark} resizeMode="contain" accessibilityElementsHidden />
      <ActivityIndicator color={color.paper} />
      <Text style={styles.splashText}>{label}</Text>
    </View>
  );
}

export function Empty({ title, children, art = 'blush' }: { title: string; children?: ReactNode; art?: BouquetKind | null }) {
  return (
    <View style={styles.empty}>
      {art && (
        <View style={styles.emptyArt}>
          <Bouquet kind={art} seed={11} width={120} height={100} />
        </View>
      )}
      <Text style={[type.heading, styles.center]}>{title}</Text>
      {children}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'quiet' | 'outline';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Spoken name when the visible label is not enough, e.g. "Quitar la rosa de la receta". */
  accessibilityLabel?: string;
  compact?: boolean;
  wrapLabel?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  /** Working («Guardando…»): it takes no press, but keeps its solid colors instead of fading to gray (NUBE-174D). */
  busy?: boolean;
}

const BUTTON_COLORS: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: color.ink, fg: color.paper },
  secondary: { bg: color.paper, fg: color.ink, border: color.lineStrong },
  gold: { bg: color.gold, fg: color.goldInk },
  quiet: { bg: 'transparent', fg: color.blue },
  // P3: the single action of a screen is an ink outline without fill, like «Compartir» in the quote preview (#201).
  outline: { bg: 'transparent', fg: color.ink, border: color.ink },
};
// P-21 (Orquestador): a faded ink outline read too light on cream; disabled, it turns gray at full strength (muted text
// is 5.0:1 on cream) with a light line, so it still reads as «not yet» and its words stay legible.
const OUTLINE_DISABLED = { bg: 'transparent', fg: color.muted, border: color.lineStrong };

export function Button({ label, onPress, variant = 'primary', disabled, accessibilityLabel, compact, wrapLabel, icon, style, busy }: ButtonProps) {
  const palette = disabled && !busy && variant === 'outline' ? OUTLINE_DISABLED : BUTTON_COLORS[variant];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled || busy}
      solidDisabled={busy || (disabled && variant === 'outline')}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.button,
        compact && styles.compact,
        { backgroundColor: palette.bg, borderColor: palette.border ?? palette.bg, borderWidth: palette.border ? (variant === 'outline' ? 1.5 : 1) : 0 },
        variant !== 'quiet' && variant !== 'secondary' && variant !== 'outline' && shadow,
        style,
      ]}
    >
      {icon && <Icon name={icon} size={20} tint={palette.fg} />}
      <Text style={[type.button, styles.buttonText, { color: palette.fg }, compact && styles.compactText, wrapLabel && styles.wrappedButtonText]}>{label}</Text>
    </Tap>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  inputMode?: TextInputProps['inputMode'];
  enterKeyHint?: TextInputProps['enterKeyHint'];
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  multiline?: boolean;
  onSubmitEditing?: () => void;
  prefix?: string;
  plain?: boolean;
  editable?: boolean;
  autoFocus?: boolean;
  /** #174 (B-R2): a password field with its own «Mostrar» / «Ocultar», so she can check what she typed. */
  reveal?: boolean;
  inputRef?: Ref<TextInput>;
  autoComplete?: TextInputProps['autoComplete'];
  /** B-R2 (NUBE-174D): a line under the text on flat cream instead of a white box; the line turns ink with the focus. */
  line?: boolean;
}

const fieldInputModes: Partial<Record<NonNullable<TextInputProps['keyboardType']>, TextInputProps['inputMode']>> = {
  'decimal-pad': 'decimal',
  'number-pad': 'numeric',
  'phone-pad': 'tel',
};

export function Field({ label, value, onChangeText, error, hint, placeholder, keyboardType, inputMode, enterKeyHint, secureTextEntry, autoCapitalize, multiline, onSubmitEditing, prefix, plain, editable, autoFocus, reveal, inputRef, autoComplete, line }: FieldProps) {
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  const hidden = secureTextEntry && !(reveal && shown);
  return (
    <View style={styles.field}>
      <Text style={plain ? type.strong : type.small}>{label}</Text>
      <View
        // With `line`, the ink line itself is the focus mark, so the web outline around the box stays off (public/index.html).
        {...(Platform.OS === 'web' ? { dataSet: line ? { macaField: 'true', macaLine: 'true' } : { macaField: 'true' } } : {})}
        style={[styles.inputBox, plain && styles.plainInputBox, multiline && styles.multiline, reveal && styles.inputBoxWrap, error ? styles.inputError : null,
          line && styles.lineInputBox, line && fieldLineLook(focused, Boolean(error))]}
      >
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          ref={inputRef}
          autoComplete={autoComplete}
          // The error goes in the spoken name, so TalkBack and web screen readers read it with the field (review m8).
          accessibilityLabel={error ? `${label}. ${error}` : label}
          accessibilityHint={hint}
          style={[styles.input, multiline && styles.inputMultiline, reveal && styles.inputRevealable]}
          value={value}
          editable={editable}
          autoFocus={autoFocus}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={color.muted}
          keyboardType={keyboardType}
          inputMode={inputMode ?? (keyboardType ? fieldInputModes[keyboardType] : undefined)}
          enterKeyHint={enterKeyHint ?? (onSubmitEditing ? 'done' : undefined)}
          secureTextEntry={hidden}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          multiline={multiline}
          onSubmitEditing={onSubmitEditing}
          // Only the `line` variant paints the focus, so only it keeps that state; the others do not re-render on focus (NUBE-174E).
          onFocus={line ? () => setFocused(true) : undefined}
          onBlur={line ? () => setFocused(false) : undefined}
        />
        {reveal && secureTextEntry ? (
          // Its word says the state: «Mostrar» or «Ocultar». No checked or pressed state besides, or a screen reader says
          // «Ocultar, activado» (NUBE-174C: one mechanism, the changing word, which also keeps the visible word in the name).
          <Pressable accessibilityRole="button" accessibilityLabel={`${shown ? 'Ocultar' : 'Mostrar'} (${label})`} onPress={() => setShown((now) => !now)}
            style={styles.reveal} hitSlop={4}>
            <Text style={styles.revealText}>{shown ? 'Ocultar' : 'Mostrar'}</Text>
          </Pressable>
        ) : null}
      </View>
      {hint && !error ? <Text style={type.small}>{hint}</Text> : null}
      {/* The live region exists before the error appears, so screen readers announce the change (review N4). */}
      <View accessibilityLiveRegion="polite" aria-live="polite">
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      </View>
    </View>
  );
}

interface ChipsProps<T extends string> {
  label?: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  names?: Partial<Record<T, string>>;
}

export function Chips<T extends string>({ label, options, value, onChange, names }: ChipsProps<T>) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {label ? <Text style={type.small}>{label}</Text> : null}
      <View style={styles.wrap}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={names?.[option] ?? option}
              onPress={() => onChange(option)}
              {...spaceKey(() => onChange(option))}
              style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressedInstant]}
              {...immediatePress}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{names?.[option] ?? option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Two or three big choices side by side, such as «Matutino» and «Vespertino». */
export function Choice<T extends string>({ label, options, value, onChange, names }: ChipsProps<T>) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {label ? <Text style={type.small}>{label}</Text> : null}
      <View style={styles.choice}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={names?.[option] ?? option}
              onPress={() => onChange(option)}
              {...spaceKey(() => onChange(option))}
              style={({ pressed }) => [styles.choiceItem, selected && styles.choiceSelected, pressed && styles.pressedInstant]}
              {...immediatePress}
            >
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{names?.[option] ?? option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Two tabs inside a screen, such as «Ramos» and «Flores e insumos». */
export function Segmented<T extends string>({ options, value, onChange, names }: { options: readonly T[]; value: T; onChange: (value: T) => void; names: Record<T, string> }) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable key={option} accessibilityRole="tab" aria-selected={selected} accessibilityLabel={names[option]} onPress={() => onChange(option)} style={({ pressed }) => [styles.segment, selected && styles.segmentOn, pressed && styles.pressedInstant]} {...immediatePress}>
            <Text style={[styles.segmentText, selected && styles.segmentTextOn]}>{names[option]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The state of a Toggle, drawn by the house instead of the platform Switch (fix/modo-sin-cuenta): on, a full track with
 * a paper thumb to the right; off, an empty track outlined in switchOff with a solid thumb to the left. Fill and side
 * tell the state, not the colour alone, and the outline keeps 3:1 against cream and paper.
 */
export function SwitchMark({ value, tone = color.blue }: { value: boolean; tone?: string }) {
  return (
    <View style={[styles.switchTrack, value ? { backgroundColor: tone, borderColor: tone, alignItems: 'flex-end' } : styles.switchTrackOff]}>
      <View style={value ? styles.switchThumbOn : styles.switchThumbOff} />
    </View>
  );
}

// Native text follows the system scale. On the web, rem honors the browser's text-size preference.
export function scalableSize(size: number): number {
  return Platform.OS === 'web' ? (`${size / 16}rem` as unknown as number) : size;
}

export function Toggle({ label, value, onChange, hint, disabled, unavailable, accessibilityLabel, compact, heading, bare }: {
  label: string; value: boolean; onChange: (value: boolean) => void; hint?: string; disabled?: boolean; accessibilityLabel?: string;
  /** The switch cannot work here (a phone-only option on the web): the row looks off and its hint says why (#358). */
  unavailable?: boolean;
  compact?: boolean;
  /** The switch is a row of the Ajustes board: its name in the serif of the other rows. */
  heading?: boolean;
  /** Only the switch, for a row whose name opens something else; the label is spoken. */
  bare?: boolean;
}) {
  return (
    <Pressable style={({ pressed }) => [styles.toggle, heading && styles.toggleHeading, bare && styles.toggleBare, pressed && styles.pressedInstant]} accessibilityRole="switch" aria-checked={value}
      accessibilityLabel={accessibilityLabel ?? label} accessibilityHint={hint} disabled={disabled}
      onPress={() => onChange(!value)} {...(disabled ? {} : spaceKey(() => onChange(!value)))} {...immediatePress}>
      {!bare && <View style={styles.flexText}>
        <Text style={heading ? styles.toggleTitle : [type.strong, compact && styles.toggleCompact, unavailable && styles.toggleTitleOff]}>{label}</Text>
        {hint ? <Text style={heading ? styles.toggleDatum : type.small}>{hint}</Text> : null}
      </View>}
      {/* The row is the control: the switch only shows the state, so it neither takes taps nor speaks on its own. */}
      <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={unavailable ? styles.toggleUnavailable : undefined}>
        <SwitchMark value={value} tone={compact ? color.ink : color.blue} />
      </View>
    </Pressable>
  );
}

export function ListItem({ title, detail, state, onPress, accessibilityLabel, icon }: {
  title: string; detail?: string; state?: { label: string; tone?: StateTone }; onPress: () => void; accessibilityLabel?: string; icon?: IconName;
}) {
  return (
    <Tap wide onPress={onPress} accessibilityLabel={accessibilityLabel ?? [title, state?.label, detail].filter(Boolean).join(', ')} style={styles.item}>
      {icon ? <View style={styles.itemIcon}><Icon name={icon} size={22} /></View> : null}
      <View style={styles.flexText}>
        <Text style={type.strong}>{title}</Text>
        {state || detail ? (
          <Text style={type.small}>
            {state ? <StateText tone={state.tone}>{state.label}</StateText> : null}
            {state && detail ? ' · ' : ''}
            {detail}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron" size={18} tint={color.muted} />
    </Tap>
  );
}

const STATE_TONES = {
  neutral: color.muted,
  gold: color.goldText,
  sage: color.sageText,
  danger: color.danger,
} as const;
export type StateTone = keyof typeof STATE_TONES;

/**
 * A state is one more word of its line, joined with « · », like «No se ofrece» on the Catálogo B card: no pill and
 * no background, only semibold in its colour (#204, alternative B chosen by Ignacio on 8 Dec 2026).
 */
export function StateText({ tone = 'neutral', children }: { tone?: StateTone; children: ReactNode }) {
  return <Text style={[styles.stateText, { color: STATE_TONES[tone] }]}>{children}</Text>;
}

/**
 * Quantity with − and +: the frequent action answers at once, without animation (motion rule 1). The number can also
 * be typed, for amounts like 0.3 of a package.
 */
export function Stepper({ value, onChange, step, unit, name, invalid, disabled, inputRef, allowZero }: {
  value: string; onChange: (value: string) => void; step: number; unit: string; name: string;
  invalid?: boolean; disabled?: boolean; inputRef?: Ref<TextInput>;
  /** «Ramo especial» (#49): − goes down to 0, which leaves the flower out; a recipe line keeps at least one. */
  allowZero?: boolean;
}) {
  const down = (current: string) => stepQuantity(current, step, -1) ?? (allowZero && Number(current) > 0 ? '0' : null);
  const bump = (direction: 1 | -1) => {
    const next = direction === 1 ? stepQuantity(value, step, 1) : down(value);
    if (next !== null && next !== value) {
      onChange(next);
      selectionTick();
    }
  };
  const canDecrease = down(value) !== null;
  const unreadable = stepperUnreadable(value, invalid === true);
  // From 150 % text the unit leaves its fixed spot under the number: the number would cover it and a long unit
  // («pliego») would be cut. Both then sit in the flow, as wide as they need (Orquestador, Edge review of #49).
  const large = useTextScale() >= LARGE_TEXT;
  // Light circles inside full 48 px targets and the unit under the number, as in direction B (screen 3). The whole
  // control stays 144 px wide so the name of the flower keeps the rest of the row.
  return (
    <View style={styles.stepper}>
      <Tap instant onPress={() => bump(-1)} accessibilityLabel={`Quitar ${step === 1 ? 'uno' : step} de ${name}`} style={styles.stepHit} disabled={disabled || !canDecrease}>
        <View style={styles.stepButton}><Icon name="minus" size={15} weight={2.2} /></View>
      </Tap>
      <View style={[styles.stepMiddle, large && styles.stepMiddleLarge]}>
        <TextInput
          ref={inputRef}
          editable={!disabled}
          tabIndex={disabled ? -1 : undefined}
          accessibilityLabel={stepperLabel(name, unit, unreadable)}
          aria-invalid={unreadable}
          value={value === '0.5' ? '½' : value}
          onChangeText={(text) => onChange(text.replace(',', '.').replace(/^(\d+)\s*½$/, (_, whole: string) => `${whole}.5`).replace('½', '0.5'))}
          keyboardType="decimal-pad"
          inputMode="decimal"
          enterKeyHint="done"
          selectTextOnFocus
          style={[styles.stepValue, large && styles.stepValueLarge, invalid && styles.stepInvalid]}
        />
        <View pointerEvents="none" style={large ? styles.stepUnitFlow : styles.stepUnitWrap}>
          <Text style={[styles.stepUnit, invalid && styles.stepInvalid]} numberOfLines={large ? undefined : 1}>{stepperUnitText(unit, unreadable)}</Text>
        </View>
      </View>
      <Tap instant onPress={() => bump(1)} accessibilityLabel={`Agregar ${step === 1 ? 'uno' : step} de ${name}`} style={styles.stepHit} disabled={disabled}>
        <View style={[styles.stepButton, styles.stepPlus]}><Icon name="plus" size={15} weight={2.2} /></View>
      </Tap>
    </View>
  );
}

/**
 * One line of a recipe, shared by «Ramo» and the quote so both read alike: the flower and its price on the left, the
 * stepper on the right and a hairline between lines (direction B, screen 3). Tapping the name opens its one action.
 */
export function RecipeRow({ name, detail, note, action, remove, stepper, below, first, inline, plain }: {
  name: string; detail?: string; note?: string | null; stepper: ReactNode; below?: ReactNode; first?: boolean; inline?: boolean; plain?: boolean;
  action?: { label: string; accessibilityLabel: string; onPress: () => void; expanded?: boolean; disabled?: boolean; controlRef?: Ref<View> };
  /** P-03: «Quitar» beside the editable name, so removing a line is one tap on the line itself. */
  remove?: { label: string; accessibilityLabel: string; onPress: () => void; disabled?: boolean; controlRef?: Ref<View> };
}) {
  // From 150 % text − amount + goes under the name and its price, so no name or unit is cut or broken
  // (Orquestador, Edge review of #49: «Eucalip/to» at 320 px, «el tal/lo» at 360 px).
  const large = useTextScale() >= LARGE_TEXT;
  const lines = large ? undefined : 2;
  if (inline && remove) {
    const nameText = (
      <View style={styles.recipeEditableName}>
        <Text style={[type.heading, styles.recipeUnderlined]} numberOfLines={large ? undefined : 1}>{name}</Text>
        <Icon name="pencil" size={14} />
      </View>
    );
    return (
      <View style={[styles.recipeLine, styles.recipeInlineLine, !first && styles.recipeLineBorder]}>
        <View style={styles.recipeNameRow}>
          <View style={styles.flex}>
            {action ? <Tap ref={action.controlRef} disabled={action.disabled} instant onPress={action.onPress} accessibilityLabel={action.accessibilityLabel}
              expanded={action.expanded} style={styles.recipeTap}>{nameText}</Tap> : nameText}
          </View>
          <TextAction tone="danger" label={remove.label} accessibilityLabel={remove.accessibilityLabel} disabled={remove.disabled}
            controlRef={remove.controlRef} onPress={remove.onPress} />
        </View>
        <View style={[styles.recipeRow, large && styles.recipeRowStacked]}>
          <View style={[!large && styles.flex, styles.recipeText]}>
            {detail ? <Text style={styles.recipeDetail} numberOfLines={lines}>{detail}</Text> : null}
            {note ? <Text style={styles.recipeNote} numberOfLines={lines}>{note}</Text> : null}
          </View>
          {stepper}
        </View>
        {below}
      </View>
    );
  }
  const text = (
    <View style={styles.recipeText}>
      <View style={inline ? styles.recipeEditableName : undefined}>
        <Text style={inline ? [type.heading, styles.recipeUnderlined] : styles.recipeName} numberOfLines={large ? undefined : inline ? 1 : 2}>{name}</Text>
        {inline && <Icon name="pencil" size={14} />}
      </View>
      {detail || (action && !inline) ? (
        <Text style={styles.recipeDetail} numberOfLines={lines}>
          {detail}
          {detail && action && !inline ? '  ·  ' : ''}
          {action && !inline ? <Text style={styles.recipeAction}>{action.label}</Text> : null}
        </Text>
      ) : null}
      {note ? <Text style={styles.recipeNote} numberOfLines={lines}>{note}</Text> : null}
    </View>
  );
  return (
    <View style={[styles.recipeLine, inline && styles.recipeInlineLine, plain && styles.recipePlainLine, !first && styles.recipeLineBorder]}>
      <View style={[styles.recipeRow, large && styles.recipeRowStacked]}>
        <View style={large ? styles.recipeStackedText : styles.flex}>
          {action ? <Tap ref={action.controlRef} disabled={action.disabled} instant onPress={action.onPress} accessibilityLabel={action.accessibilityLabel} expanded={action.expanded} style={styles.recipeTap}>{text}</Tap> : text}
        </View>
        {stepper}
      </View>
      {below}
    </View>
  );
}

/** The last line of a recipe card: add a flower or a supply, in the same quiet voice as the lines above it. */
export function RecipeAddRow({ label, onPress, disabled, inline, controlRef }: {
  label: string; onPress: () => void; disabled?: boolean; inline?: boolean; controlRef?: Ref<View>;
}) {
  return (
    <Tap ref={controlRef} instant onPress={onPress} disabled={disabled} accessibilityLabel={label} style={[styles.recipeAdd, inline && styles.recipeAddInline]}>
      <Icon name="plus" size={16} weight={2.2} tint={color.blue} />
      <Text style={styles.recipeAddText}>{label}</Text>
    </Tap>
  );
}

const GridWidth = createContext(0);

/** The width each card of a {@link BouquetGrid} gets, so its photo keeps the same proportion at any size. */
export function useGridWidth(): number {
  return useContext(GridWidth);
}

/**
 * Bouquet cards in even columns: two on a phone, three or four on a wide screen. Widths are measured, never guessed,
 * so a card can neither fall alone to the left nor stretch across the row.
 */
export function BouquetGrid({ children, columnsFor }: { children: ReactNode; columnsFor?: (width: number) => number }) {
  const [width, setWidth] = useState(0);
  const columns = columnsFor ? columnsFor(width) : width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const item = width > 0 ? Math.floor((width - space.md * (columns - 1)) / columns) : 0;
  return (
    <View style={styles.grid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {item > 0 && (
        <GridWidth.Provider value={item}>
          {Children.map(children, (child) => <View style={{ width: item }}>{child}</View>)}
        </GridWidth.Provider>
      )}
    </View>
  );
}

/**
 * A catalog picture: the stored photo or, until there is one, a bouquet's illustrated bouquet or a flower or supply
 * drawn loose by its kind (#120, D-06).
 */
/**
 * The photo of a bouquet or supply. While the photo is being read (`pending`) the frame stays plain and, past
 * SKELETON_DELAY_MS, shows the skeleton block instead of the fallback drawing, so the drawing never flashes before the
 * real photo (P-14).
 */
export function Photo({ uri, fallback, height, style, pending = false }: {
  uri?: string | null; fallback: PhotoFallback; height: number; style?: StyleProp<ViewStyle>; pending?: boolean;
}) {
  const reduced = useReducedMotion();
  const waited = useSkeletonDelay(!uri && pending);
  const longWait = useSkeletonDelay(!uri && pending, SKELETON_PULSE_AFTER_MS);
  const view = photoView({ uri, pending, waited });
  const art = 'material' in fallback
    ? <View style={styles.photoArt}><MaterialArt kind={fallback.material} compact={height < 120} /></View>
    : <Bouquet kind={fallback.kind} seed={fallback.seed} width={320} height={Math.round(320 * (height / 300))} />;
  return (
    <View style={[styles.photo, { height }, style]}>
      {view === 'foto' && uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {view === 'esqueleto' ? <SkeletonBlock reduced={reduced} pulse={longWait} style={StyleSheet.absoluteFill} /> : null}
      {view === 'dibujo' ? art : null}
    </View>
  );
}

export interface NavItem<T extends string> {
  id: T;
  label: string;
  icon: IconName;
}

type PhotoFallback = { kind: BouquetKind; seed: number } | { material: string };
type PhotoAnchor = { x: number; y: number; width: number; height: number; measured: boolean };
const PHOTO_MEASURE_WAIT = 300;

const PHOTO_MENU_WIDTH = 264;
const CONFIRM_WIDTH = 360;
const PHOTO_MENU_GAP = 6;
const photoMenuEasing = Easing.bezier(...motion.pressCurve);

/**
 * The photo of a bouquet or supply sheet. The photo is the button and a small camera in its corner says so. Tapping it
 * veils the screen and the house window («Canal de contacto» on the client sheet) grows from the camera, anchored just
 * under it, with «Tomar foto», «Elegir de tus fotos» and «Quitar la foto». Choosing one closes it first; tapping
 * outside or going back closes it too (#120, alternative A of photo round 2, chosen by Ignacio on 8 Dec 2026).
 */
export const PhotoPicker = forwardRef<View, {
  uri?: string | null; fallback: PhotoFallback; height: number; open: boolean; hasPhoto: boolean; rejected: boolean;
  disabled?: boolean; onOpen: () => void; onClose: () => void; onTake: () => void; onPick: () => void; onRemove: () => void;
  pending?: boolean;
}>(function PhotoPicker({ uri, fallback, height, open, hasPhoto, rejected, disabled, onOpen, onClose, onTake, onPick, onRemove, pending = false }, ref) {
  const reduced = useReducedMotion();
  const screen = useWindowDimensions();
  const camera = useRef<View>(null);
  const firstRow = useRef<View>(null);
  const [anchor, setAnchor] = useState<PhotoAnchor | null>(null);
  const grow = useSharedValue(0);

  useEffect(() => {
    if (!open) {
      setAnchor(null);
      grow.value = 0;
      return;
    }
    let settled = false;
    const settle = (next: PhotoAnchor) => {
      if (settled) return;
      settled = true;
      setAnchor(next);
    };
    // Without a measure the window still opens, centred, so the veil never stays empty over the screen.
    const fallback = setTimeout(() => settle({ x: (screen.width - 40) / 2, y: (screen.height - 40) / 2, width: 40, height: 40, measured: false }), PHOTO_MEASURE_WAIT);
    camera.current?.measureInWindow((x, y, width, badgeHeight) => {
      if (width > 0 && badgeHeight > 0) settle({ x, y, width, height: badgeHeight, measured: true });
    });
    return () => {
      settled = true;
      clearTimeout(fallback);
    };
    // Turning the phone moves the camera, so the window measures it again.
  }, [open, grow, screen.width, screen.height]);
  useEffect(() => {
    if (anchor === null) return;
    grow.value = withTiming(1, {
      duration: reduced ? motion.noticeReducedEnter : motion.noticeEnter,
      easing: photoMenuEasing,
      reduceMotion: ReduceMotion.Never,
    });
    if (Platform.OS === 'web') requestAnimationFrame(() => (firstRow.current as unknown as { focus?: () => void } | null)?.focus?.());
  }, [anchor, reduced, grow]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: 0.22 * grow.value }));
  const menuStyle = useAnimatedStyle(() => (reduced
    ? { opacity: grow.value }
    : { opacity: grow.value, transform: [{ scale: 0.6 + 0.4 * grow.value }] }), [reduced]);

  const removable = hasPhoto && !rejected;
  const rows = removable ? 3 : 2;
  const menuWidth = Math.min(PHOTO_MENU_WIDTH, screen.width - 2 * space.xl);
  const menuHeight = rows * TARGET + 2 * space.xs;
  let place: ViewStyle | null = null;
  if (anchor !== null) {
    const right = Math.max(space.lg, screen.width - (anchor.x + anchor.width));
    const below = anchor.y + anchor.height + PHOTO_MENU_GAP;
    // The window opens under the camera; if the camera sits too low for it, it opens above and grows upwards.
    const above = below + menuHeight > screen.height - space.lg;
    const originX = menuWidth - (screen.width - right - anchor.x - anchor.width / 2);
    place = above
      ? { right, top: Math.max(space.lg, anchor.y - PHOTO_MENU_GAP - menuHeight), transformOrigin: `${originX}px ${menuHeight + PHOTO_MENU_GAP + anchor.height / 2}px` }
      : { right, top: Math.max(space.lg, below), transformOrigin: `${originX}px ${-PHOTO_MENU_GAP - anchor.height / 2}px` };
  }

  return (
    <>
      <Tap ref={ref} instant disabled={disabled} expanded={open} accessibilityLabel={hasPhoto ? 'Cambiar la foto' : 'Agregar una foto'}
        onPress={onOpen} style={[styles.photoTap, { height }]}>
        <Photo uri={uri} fallback={fallback} height={height} pending={pending} />
        <View ref={camera} collapsable={false} pointerEvents="none" style={styles.photoCamera}>
          <Icon name="camera" size={22} />
        </View>
      </Tap>
      <Modal visible={open} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
        <View style={styles.photoLayer}>
          <Pressable onPress={onClose} accessible={false} focusable={false} accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
            <Animated.View style={[styles.photoVeil, veilStyle]} />
          </Pressable>
          {anchor !== null && place !== null && (
            <>
              {anchor.measured && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                style={[styles.photoCamera, styles.photoCameraRaised, { left: anchor.x, top: anchor.y }]}>
                <Icon name="camera" size={22} />
              </View>}
              <Animated.View role="dialog" aria-modal accessibilityViewIsModal aria-label="Foto"
                style={[styles.photoMenu, { width: menuWidth }, place, menuStyle]}>
                <Tap ref={firstRow} wide disabled={disabled} accessibilityLabel="Tomar foto" onPress={() => { onClose(); onTake(); }} style={styles.photoMenuRow}>
                  <Icon name="camera" size={22} />
                  <Text style={styles.photoMenuText}>Tomar foto</Text>
                </Tap>
                <Tap wide disabled={disabled} accessibilityLabel="Elegir de tus fotos" onPress={() => { onClose(); onPick(); }} style={[styles.photoMenuRow, styles.photoMenuDivider]}>
                  <Icon name="image" size={22} />
                  <Text style={styles.photoMenuText}>Elegir de tus fotos</Text>
                </Tap>
                {removable && (
                  <Tap wide disabled={disabled} accessibilityLabel="Quitar la foto" onPress={onRemove} style={[styles.photoMenuRow, styles.photoMenuDivider]}>
                    <Icon name="minus" size={22} tint={color.danger} />
                    <Text style={[styles.photoMenuText, styles.photoMenuDanger]}>Quitar la foto</Text>
                  </Tap>
                )}
              </Animated.View>
            </>
          )}
        </View>
      </Modal>
    </>
  );
});

/**
 * The one line under a value edited in place (A-07, #208): 1 px `clientEditable`, 3 px under the text and on every line,
 * the same while reading (`editableLine`) and while writing (`editableInputLine`).
 */
export const editableLine = {
  textDecorationLine: 'underline', textDecorationColor: color.clientEditable,
  ...(Platform.OS === 'web' ? { textUnderlineOffset: '3px', textDecorationThickness: '1px' } : null),
} as TextStyle;
export const editableInputLine: TextStyle = { borderBottomWidth: 1, borderBottomColor: color.clientEditable };

/** A value edited in place, read as text: the house underline and the fine pencil at the end of its last line. */
export function EditableUnderline({ children, style, accessibilityRole, onLayout, maxFontSizeMultiplier }: {
  children: ReactNode; style: StyleProp<TextStyle>; accessibilityRole?: 'header'; maxFontSizeMultiplier?: number;
  onLayout?: (event: { nativeEvent: { layout: { height: number } } }) => void;
}) {
  // On the web a scalable line is written in rem; the pencil needs it in pixels.
  const lineHeight = pixelsOf(StyleSheet.flatten(style)?.lineHeight ?? 19, useTextScale());
  const native = Platform.OS !== 'web';
  const [lines, setLines] = useState<readonly UnderlineLine[]>([]);
  return (
    <View style={styles.editable}>
      <View style={styles.editableText}>
        <Text accessibilityRole={accessibilityRole} onLayout={onLayout} maxFontSizeMultiplier={maxFontSizeMultiplier} style={[style, native ? null : editableLine]}
          onTextLayout={native ? ({ nativeEvent }) => setLines(underlineLines(nativeEvent.lines)) : undefined}>{children}</Text>
        {lines.map((line, index) => (
          <View key={index} pointerEvents="none" style={[styles.editableNativeLine, { left: line.x, top: line.top, width: line.width }]} />
        ))}
      </View>
      <View style={{ marginBottom: Math.max(0, (lineHeight - 14) / 2) }}>
        <Icon name="pencil" size={14} />
      </View>
    </View>
  );
}

/** An action written in plain text, the house's way to act without boxes (#120, shared by both catalog files since #201). */
export function TextAction({ label, tone = 'blue', disabled, onPress, controlRef, accessibilityLabel }: {
  label: string; tone?: 'blue' | 'ink' | 'danger'; disabled?: boolean; onPress: () => void; controlRef?: Ref<View>; accessibilityLabel?: string;
}) {
  return (
    <Tap ref={controlRef} instant disabled={disabled} accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.textAction}>
      <Text style={[styles.textActionText, tone === 'ink' && styles.textActionInk, tone === 'danger' && styles.textActionDanger]}>{label}</Text>
    </Tap>
  );
}

/**
 * A secondary action as a row of the house: at least 48 px, a thin line above, ink text, red for what deletes or cancels
 * and blue for the way back, never a white box (#201, alternative B, chosen by Ignacio on 8 Dec 2026).
 */
export const ActionRow = forwardRef<View, {
  label: string; tone?: 'ink' | 'danger' | 'blue'; icon?: IconName; disabled?: boolean; onPress: () => void; accessibilityLabel?: string;
  /** The row leads to another view, so it ends in «›» (rule 6: only rows that navigate have it; #174). */
  go?: boolean;
}>(function ActionRow({ label, tone = 'ink', icon, disabled, onPress, accessibilityLabel, go }, ref) {
  return (
    <Tap ref={ref} wide disabled={disabled} accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.actionRow}>
      {icon && <Icon name={icon} size={20} />}
      <Text style={[styles.actionRowText, go && styles.actionRowGo, tone === 'danger' && styles.actionRowDanger, tone === 'blue' && styles.actionRowBlue]}>{label}</Text>
      {go && <Icon name="chevron" size={14} tint={color.muted} />}
    </Tap>
  );
});

/** Rows that answer together; the group closes with a thin line below. */
export function ActionRows({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  if (Children.toArray(children).length === 0) return null;
  return <View style={[styles.actionRows, style]}>{children}</View>;
}

export interface ConfirmChoice { label: string; danger?: boolean; onPress: () => void }

/**
 * The house window that answers a question of the moment where it was asked (#201, alternative C, chosen by Ignacio on
 * 8 Dec 2026). It is the photo window's sibling: it veils the screen and grows from the control that opened it, under or
 * above it, with a copy of that control over the veil. Its rows are the answers and it has no title nor «No»: tapping
 * outside, going back or Escape closes it, and the screen gives the focus back to the control.
 */
export function ConfirmWindow({ open, anchor, raised, side = 'below', label, note, choices, disabled, onClose, nearFirst }: {
  open: boolean; anchor: () => View | null | undefined; raised: ReactNode; side?: 'below' | 'above'; label: string;
  /** P-40 ronda 2: one visible line of data above the choices, when the choices alone cannot say what is at stake. */
  note?: string;
  choices: ConfirmChoice[]; disabled?: boolean; onClose: () => void;
  /** P-43 ronda 2: the first choice stays next to its control, also when the window turns and opens the other way. */
  nearFirst?: boolean;
}) {
  const reduced = useReducedMotion();
  const screen = useWindowDimensions();
  // #381: on the web `fontScale` is always 1; the browser's text size is read from 1 rem, as every screen does.
  const textScale = useTextScale();
  const box = useRef<View>(null);
  // The screen may pass a new function on each render; the window measures only when it opens or the phone turns.
  const anchorOf = useRef(anchor);
  anchorOf.current = anchor;
  const [place, setPlace] = useState<PhotoAnchor | null>(null);
  const measureAnchor = (done: (next: PhotoAnchor) => void) => anchorOf.current()?.measureInWindow((x, y, width, height) => {
    if (width > 0 && height > 0) done({ x, y, width, height, measured: true });
  });
  // #381: the real height once the window lays out; until then it is estimated from the text scale.
  const [laidOut, setLaidOut] = useState<number | null>(null);
  // The side is fixed by the first measure, so a re-measure never flips the window (and the order of its answers) in use.
  const sideUp = useRef<boolean | null>(null);
  const grow = useSharedValue(0);

  useEffect(() => {
    if (!open) {
      setPlace(null);
      setLaidOut(null);
      sideUp.current = null;
      grow.value = 0;
      return;
    }
    let settled = false;
    const settle = (next: PhotoAnchor) => {
      if (settled) return;
      settled = true;
      setPlace(next);
    };
    // Without a measure the window still opens, centred, so the veil never stays empty over the screen.
    const fallback = setTimeout(() => settle({ x: (screen.width - 40) / 2, y: (screen.height - 40) / 2, width: 40, height: 40, measured: false }), PHOTO_MEASURE_WAIT);
    measureAnchor(settle);
    return () => {
      settled = true;
      clearTimeout(fallback);
    };
    // Turning the phone moves the control, so the window measures it again.
  }, [open, grow, screen.width, screen.height]);
  useEffect(() => {
    if (place === null) return;
    grow.value = withTiming(1, {
      duration: reduced ? motion.noticeReducedEnter : motion.noticeEnter,
      easing: photoMenuEasing,
      reduceMotion: ReduceMotion.Never,
    });
  }, [place, reduced, grow]);
  // The keyboard enters the window, not its red row; only when it opens, so a later re-measure never takes the focus back.
  const placed = place !== null;
  const measuredPlace = place?.measured === true;
  useEffect(() => {
    if (!placed || Platform.OS !== 'web') return;
    const frame = requestAnimationFrame(() => (box.current as unknown as { focus?: () => void } | null)?.focus?.());
    return () => cancelAnimationFrame(frame);
  }, [placed]);
  // #387: the screen behind the veil can still settle after the first measure (large text re-wraps, the page scrolls),
  // so the copy raised over the veil is placed again where the control really is, and the two never show apart.
  useEffect(() => {
    if (!open || !placed || !measuredPlace) return;
    // One token per opening: a measure that was already asked when the window closes (or reopens) writes nothing.
    const guard = guardedMeasure<PhotoAnchor>(measureAnchor, (next) => setPlace((last) => (last !== null && Math.abs(last.x - next.x) < 1
      && Math.abs(last.y - next.y) < 1 && Math.abs(last.width - next.width) < 1 && Math.abs(last.height - next.height) < 1 ? last : next)));
    const again = guard.run;
    const timers = [60, 200, 500].map((wait) => setTimeout(again, wait));
    // Later scrolls of the screen behind (web): measured once per frame.
    let frame = 0;
    const onScroll = () => { if (frame === 0) frame = requestAnimationFrame(() => { frame = 0; again(); }); };
    if (Platform.OS === 'web') document.addEventListener('scroll', onScroll, true);
    return () => {
      guard.stop();
      timers.forEach(clearTimeout);
      if (frame !== 0) cancelAnimationFrame(frame);
      if (Platform.OS === 'web') document.removeEventListener('scroll', onScroll, true);
    };
  }, [open, placed, measuredPlace, laidOut]);
  const veilStyle = useAnimatedStyle(() => ({ opacity: 0.22 * grow.value }));
  const windowStyle = useAnimatedStyle(() => (reduced
    ? { opacity: grow.value }
    : { opacity: grow.value, transform: [{ scale: 0.6 + 0.4 * grow.value }] }), [reduced]);

  // P-42 ronda 2 (Gemini M4): on a phone the window spans the screen less the 20 px margins, symmetric, so long
  // answers wrap less; on a wide screen it keeps the width of a phone window.
  const width = Math.min(CONFIRM_WIDTH, screen.width - 2 * space.xl);
  // Large text makes each answer taller; the window is placed with that height so it does not cover its control.
  const scale = Math.max(1, textScale);
  // P-40: a note adds its lines (about 8 px a letter at 15 px) so the window still fits on its side.
  const noteHeight = note === undefined ? 0
    : Math.ceil((note.length * 8 * scale) / (width - 2 * space.lg)) * type.body.lineHeight * scale + space.sm + space.xs;
  // #381: the window is never taller than the screen (`maxHeight`); what does not fit scrolls inside it, so no answer
  // is cut. It is placed with its real height once it lays out, because the estimate can fall short at 200 %.
  // [Local] regla 10: when it fits on neither side it may cover its control, so no answer is cut (P-42).
  const room = screen.height - 2 * space.lg;
  const height = laidOut ?? choices.length * TARGET * scale + 2 * space.xs + noteHeight;
  let at: ViewStyle | null = null;
  let opensUp = false;
  if (place !== null) {
    const left = Math.min(Math.max(space.lg, place.x), screen.width - width - space.lg);
    const below = place.y + place.height + PHOTO_MENU_GAP;
    const above = place.y - PHOTO_MENU_GAP - height;
    const fitsBelow = below + height <= screen.height - space.lg;
    const fitsAbove = above >= space.lg;
    // It opens on its side; if it does not fit there, it opens on the other one, and if it fits on neither, on the
    // side with more room, pulled back inside the screen.
    const roomier = screen.height - below >= place.y ? 'below' : 'above';
    const wanted = fitsBelow || fitsAbove
      ? (side === 'above' ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove)
      : roomier === 'above';
    // Once the window has its real height the side is kept, so a later re-measure never flips it while it is used.
    if (sideUp.current === null && laidOut !== null) sideUp.current = wanted;
    const upwards = sideUp.current ?? wanted;
    opensUp = upwards;
    const originX = place.x + place.width / 2 - left;
    const top = Math.max(space.lg, Math.min(upwards ? above : below, screen.height - space.lg - height));
    at = upwards
      ? { left, top, maxHeight: room, transformOrigin: `${originX}px ${height + PHOTO_MENU_GAP + place.height / 2}px` }
      : { left, top, maxHeight: room, transformOrigin: `${originX}px ${-PHOTO_MENU_GAP - place.height / 2}px` };
  }

  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.photoLayer}>
        <Pressable onPress={onClose} accessible={false} focusable={false} accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
          <Animated.View style={[styles.photoVeil, veilStyle]} />
        </Pressable>
        {place !== null && at !== null && (
          <>
            {place.measured && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={[styles.confirmRaised, { left: place.x, top: place.y, width: place.width, height: place.height }]}>
              {raised}
            </View>}
            <Animated.View role="dialog" aria-modal accessibilityViewIsModal aria-label={label}
              onLayout={(event) => {
                const next = event.nativeEvent.layout.height;
                setLaidOut((last) => (last !== null && Math.abs(last - next) < 1 ? last : next));
              }}
              style={[styles.photoMenu, { width }, at, windowStyle]}>
              <ScrollView bounces={false} style={{ maxHeight: room - 2 * space.xs }}>
                <View ref={box} tabIndex={-1}>
                  {note !== undefined && <Text style={[type.body, styles.confirmNote]}>{note}</Text>}
                  {(nearFirst && opensUp ? [...choices].reverse() : choices).map((choice, index) => (
                    <Tap key={choice.label} wide disabled={disabled} accessibilityLabel={choice.label}
                      onPress={() => { onClose(); choice.onPress(); }} style={[styles.photoMenuRow, index > 0 && styles.photoMenuDivider]}>
                      <Text style={[styles.photoMenuText, choice.danger && styles.photoMenuDanger]}>{choice.label}</Text>
                    </Tap>
                  ))}
                </View>
              </ScrollView>
            </Animated.View>
          </>
        )}
      </View>
    </Modal>
  );
}

export function BottomNav<T extends string>({ items, active, onChange }: { items: NavItem<T>[]; active: T; onChange: (id: T) => void }) {
  return (
    <View style={styles.nav} accessibilityRole="tablist">
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <Pressable key={item.id} accessibilityRole="tab" aria-selected={selected} accessibilityLabel={item.label} onPress={() => onChange(item.id)} style={({ pressed }) => [styles.navItem, pressed && styles.pressedInstant]} {...immediatePress}>
            <View style={[styles.navMark, selected && styles.navMarkOn]} />
            <Icon name={item.icon} size={23} tint={selected ? color.ink : color.muted} weight={selected ? 2 : 1.7} />
            <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.navText, selected && styles.navTextOn]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** P-42 (#348): from 1024 px the tabs become a rail in the left margin of the 720 px column; the phone keeps its bar. */
export function SideNav<T extends string>({ items, active, onChange, width }: { items: NavItem<T>[]; active: T; onChange: (id: T) => void; width: number }) {
  return (
    // On the web, public/index.html draws an ink focus ring on each tab of the rail (`data-maca-rail`).
    <View style={[styles.sideNav, { width }]} accessibilityRole="tablist" aria-orientation="vertical"
      {...(Platform.OS === 'web' ? { dataSet: { macaRail: 'true' } } : {})}>
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <Pressable key={item.id} accessibilityRole="tab" aria-selected={selected} accessibilityLabel={item.label} onPress={() => onChange(item.id)}
            style={(state) => [styles.sideNavItem, selected && styles.sideNavItemOn, !selected && (state as { hovered?: boolean }).hovered && styles.sideNavItemHover, state.pressed && styles.pressedInstant]} {...immediatePress}>
            <View style={[styles.sideNavMark, selected && styles.navMarkOn]} />
            <Icon name={item.icon} size={22} tint={selected ? color.ink : color.muted} weight={selected ? 2 : 1.7} />
            <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} numberOfLines={1} style={[styles.sideNavText, selected && styles.navTextOn]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={styles.fabWrap} pointerEvents="box-none">
      <Button label={label} icon="plus" variant="gold" onPress={onPress} style={styles.fab} />
    </View>
  );
}

const searchInputWebFocus = { outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle;

export function SearchBox({ value, onChangeText, placeholder, accessibilityLabel = placeholder, plain, autoFocus, focusFrame, compact }: {
  value: string; onChangeText: (text: string) => void; placeholder: string; accessibilityLabel?: string; plain?: boolean;
  autoFocus?: boolean; focusFrame?: boolean; compact?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const frame = (focusFrame || plain) && Platform.OS === 'web';
  return (
    <View style={[plain ? styles.plainSearch : styles.search, compact && styles.searchCompact, frame && focused && (plain ? styles.plainSearchFocused : styles.searchFocused)]}>
      <Icon name="search" size={18} tint={color.muted} />
      <TextInput autoFocus={autoFocus} accessibilityLabel={accessibilityLabel} value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={color.muted} autoCapitalize="none" autoCorrect={false} inputMode="search" enterKeyHint="search"
        style={[styles.searchInput, compact && styles.searchCompactInput, plain && styles.plainSearchInput, frame && searchInputWebFocus]}
        onFocus={frame ? () => setFocused(true) : undefined} onBlur={frame ? () => setFocused(false) : undefined} />
    </View>
  );
}

export const styles = StyleSheet.create({
  photoTap: { borderRadius: radius.lg },
  photoCamera: {
    position: 'absolute', right: 10, bottom: 10, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(245, 241, 234, 0.92)', borderWidth: 1, borderColor: color.clientEditable,
  },
  photoCameraRaised: { right: undefined, bottom: undefined },
  photoLayer: { flex: 1 },
  photoVeil: { flex: 1, backgroundColor: 'black' },
  photoMenu: { position: 'absolute', backgroundColor: color.paper, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.xs, ...shadow },
  photoMenuRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.md },
  photoMenuDivider: { borderTopWidth: 1, borderTopColor: color.line },
  // flexShrink: at 320 px with text at 200 % a long answer wraps inside the window instead of leaving it (#262, Codex).
  photoMenuText: { fontFamily: fontAssets.serif, fontSize: 16.5, lineHeight: 21, color: color.ink, flexShrink: 1 },
  photoMenuDanger: { color: color.danger },
  confirmNote: { paddingTop: space.sm, paddingBottom: space.xs },
  confirmRaised: { position: 'absolute', justifyContent: 'center', backgroundColor: color.cream, borderRadius: radius.md },
  textAction: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center' },
  textActionText: { ...type.button, fontSize: 15, color: color.blue },
  textActionInk: { color: color.ink },
  textActionDanger: { color: color.danger },
  actionRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: space.xs, borderTopWidth: 1, borderTopColor: color.line },
  actionRowText: { ...type.strong, flexShrink: 1, lineHeight: 22 },
  actionRowGo: { flex: 1 },
  actionRowDanger: { color: color.danger },
  actionRowBlue: { color: color.blue },
  actionRows: { borderBottomWidth: 1, borderBottomColor: color.line },
  flex: { flex: 1 },
  flexText: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  screen: { flex: 1, backgroundColor: color.cream },
  content: { padding: space.xl, gap: space.lg, paddingBottom: 110 },
  chevronRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  brandBar: { backgroundColor: color.logo, paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: 24, zIndex: 2 },
  brandClip: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  brandFlowers: { position: 'absolute', right: -10, bottom: -26, opacity: 0.95 },
  wordmark: { width: 150, height: 65 },
  brandWrap: { zIndex: 2, paddingBottom: 24, marginBottom: -24 },
  savedTarget: { position: 'absolute', left: space.xl, bottom: 1, zIndex: 3, minHeight: TARGET, justifyContent: 'center' },
  savedPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: color.paper, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, ...shadow },
  savedPillWarn: { backgroundColor: color.softGold, minHeight: 32 },
  savedText: { fontFamily: fontAssets.sansSemibold, fontSize: 11.5, color: color.sageText },
  backBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingTop: space.sm, minHeight: TARGET + 8 },
  backTap: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 4, minHeight: TARGET, paddingRight: space.md },
  backText: { flexShrink: 1 },
  backShrink: { flexShrink: 1, minWidth: 0, alignItems: 'flex-start' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  noticeLine: { ...type.small, fontFamily: fontAssets.sansSemibold },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md, padding: space.xxl, backgroundColor: color.cream },
  loadingMark: { width: 200, height: 87 },
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.lg, padding: space.xxl, backgroundColor: color.logo },
  splashText: { fontFamily: fontAssets.sansSemibold, fontSize: 14, color: color.paper },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
  emptyArt: { width: 120, height: 100, borderRadius: radius.md, overflow: 'hidden', marginBottom: space.sm },
  button: { minHeight: BUTTON_HEIGHT, borderRadius: radius.lg, paddingHorizontal: space.xl, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center' },
  compact: { minHeight: TARGET, paddingHorizontal: space.lg, borderRadius: radius.md },
  compactText: { fontSize: 14 },
  buttonText: { textAlign: 'center' },
  wrappedButtonText: { flexShrink: 1 },
  disabled: { opacity: 0.45 },
  pressedInstant: { opacity: 0.8 },
  pressedWide: { backgroundColor: '#F2ECE2' },
  field: { gap: 6 },
  inputBox: { minHeight: TARGET, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  plainInputBox: { borderColor: color.muted },
  input: { ...textInputTarget, flex: 1, fontFamily: fontAssets.sans, fontSize: 16, color: color.ink, paddingVertical: 10 },
  // At 200 % «Mostrar» goes under the typed text instead of squeezing it (#174, B-R2).
  inputBoxWrap: { flexWrap: 'wrap' },
  inputRevealable: { minWidth: 96 },
  reveal: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center', alignItems: 'flex-end', paddingLeft: space.sm },
  revealText: { ...type.strong, color: color.blue },
  prefix: { fontFamily: fontAssets.serif, fontSize: 17, color: color.muted, marginRight: 4 },
  multiline: { minHeight: 92, alignItems: 'flex-start' },
  inputMultiline: { textAlignVertical: 'top' },
  inputError: { borderColor: color.danger },
  // B-R2: no box, no fill, no side padding; only the line from fieldLineLook under the text.
  lineInputBox: { borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent', paddingHorizontal: 0 },
  fieldError: { fontFamily: fontAssets.sansSemibold, fontSize: 13, color: color.danger },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: TARGET, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: color.line, backgroundColor: color.paper, justifyContent: 'center' },
  chipSelected: { backgroundColor: color.ink, borderColor: color.ink },
  chipText: { fontFamily: fontAssets.sansSemibold, fontSize: 13.5, color: color.text },
  chipTextSelected: { color: color.paper },
  choice: { flexDirection: 'row', gap: space.sm },
  choiceItem: { flex: 1, minHeight: TARGET, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  choiceSelected: { backgroundColor: color.ink, borderColor: color.ink },
  choiceText: { fontFamily: fontAssets.sansSemibold, fontSize: 14, color: color.ink, textAlign: 'center' },
  choiceTextSelected: { color: color.paper },
  segmented: { flexDirection: 'row', backgroundColor: color.cream, borderWidth: 1, borderColor: color.lineStrong, borderRadius: radius.md, padding: 3 },
  segment: { flex: 1, minHeight: TARGET, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: color.ink },
  segmentText: { fontFamily: fontAssets.sansSemibold, fontSize: 14, color: color.muted },
  segmentTextOn: { color: color.paper },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TARGET },
  // Approved Catálogo B footer size: 14/20, the same step as «Cargar desde Excel» just above (D-08).
  toggleHeading: { minHeight: 68 },
  // The largest text of a screen grows up to 130 %: at 320 px «cotizamos hoy?» does not fit in one line beyond that (P-07, M2).
  displayTitle: { ...type.display, fontSize: cappedSize(type.display.fontSize, TITLE_MAX_SCALE), lineHeight: cappedSize(type.display.lineHeight, TITLE_MAX_SCALE) },
  toggleTitle: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight) },
  toggleDatum: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  switchTrack: { width: 46, height: 28, borderRadius: 14, borderWidth: 2, padding: 3, justifyContent: 'center' },
  switchTrackOff: { borderColor: color.switchOff, alignItems: 'flex-start' },
  switchThumbOn: { width: 18, height: 18, borderRadius: 9, backgroundColor: color.paper },
  switchThumbOff: { width: 14, height: 14, borderRadius: 7, marginLeft: 2, backgroundColor: color.switchOff },
  // Only the switch fades; the title and the reason keep the muted ink at 4.5:1 or more.
  toggleUnavailable: { opacity: 0.45 },
  toggleTitleOff: { color: color.muted },
  toggleBare: { minWidth: 56, justifyContent: 'flex-end' },
  toggleCompact: { fontSize: scalableSize(14), lineHeight: scalableSize(20) },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingVertical: space.md, paddingHorizontal: space.lg, backgroundColor: color.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line },
  itemIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.softBlue, alignItems: 'center', justifyContent: 'center' },
  stateText: { ...type.small, fontFamily: fontAssets.sansSemibold },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepHit: { width: TARGET, height: TARGET, alignItems: 'center', justifyContent: 'center' },
  stepButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(74,109,140,0.4)', backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
  stepPlus: { backgroundColor: color.softBlue, borderColor: 'transparent' },
  stepMiddle: { width: 48, justifyContent: 'center' },
  stepValue: { ...textInputTarget, width: 48, textAlign: 'center', fontFamily: fontAssets.serif, fontSize: 20, color: color.ink, paddingTop: 0, paddingBottom: 11 },
  stepInvalid: { color: color.danger },
  stepUnitWrap: { position: 'absolute', left: -6, right: -6, bottom: 4, alignItems: 'center' },
  stepUnit: { fontFamily: fontAssets.sans, fontSize: 10.5, lineHeight: 13, color: color.muted },
  stepMiddleLarge: { width: undefined, minWidth: 48, alignItems: 'stretch' },
  stepValueLarge: { width: '100%', paddingBottom: 0 },
  stepUnitFlow: { alignItems: 'center', paddingBottom: 2 },
  // The order recipe sits on the cream (#204): each line keeps its thin line above and the group closes with one below.
  recipeLine: { paddingLeft: space.lg, paddingRight: space.xs, paddingVertical: space.sm },
  recipeLineBorder: { borderTopWidth: 1, borderTopColor: color.line },
  recipeRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56 },
  recipeRowStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space.xs },
  recipeStackedText: { alignSelf: 'stretch' },
  recipeNameRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TARGET },
  recipeInlineLine: { paddingLeft: 0, paddingRight: 0, paddingVertical: 0 },
  recipePlainLine: { paddingLeft: 0, paddingRight: 0 },
  recipeEditableName: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  recipeUnderlined: { flexShrink: 1, ...editableLine },
  editable: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, flexShrink: 1, minWidth: 0 },
  editableText: { flexShrink: 1, minWidth: 0 },
  editableNativeLine: { position: 'absolute', height: 1, backgroundColor: color.clientEditable },
  recipeTap: { minHeight: TARGET, justifyContent: 'center' },
  recipeText: { gap: 2, paddingVertical: 2 },
  recipeName: { fontFamily: fontAssets.sansSemibold, fontSize: 15, lineHeight: 20, color: color.ink },
  amountPanel: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, backgroundColor: color.softGold, borderRadius: radius.md, padding: space.md },
  amountPlain: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line, paddingVertical: space.sm, gap: space.xs },
  amountPlainRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
  amountStacked: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch', minWidth: 0, gap: space.xs },
  longPrice: { fontSize: 18, lineHeight: 24 },
  amountCaption: { flexGrow: 1, flexShrink: 1, gap: space.xs },
  recipeDetail: { fontFamily: fontAssets.sans, fontSize: 12.5, lineHeight: 17, color: color.muted },
  recipeAction: { fontFamily: fontAssets.sansSemibold, color: color.blue },
  recipeNote: { fontFamily: fontAssets.serifItalic, fontSize: 13, lineHeight: 18, color: color.muted },
  recipeAdd: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52, paddingHorizontal: space.lg, borderTopWidth: 1, borderTopColor: color.line },
  recipeAddInline: { paddingHorizontal: 0 },
  recipeAddText: { fontFamily: fontAssets.sansSemibold, fontSize: 15, color: color.blue },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  photo: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.photo },
  photoArt: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  nav: { flexDirection: 'row', backgroundColor: color.paper, borderTopWidth: 1, borderTopColor: color.line, paddingTop: 6, paddingBottom: 8 },
  navItem: { flex: 1, minWidth: 0, alignItems: 'center', gap: 3, minHeight: TARGET + 8, justifyContent: 'center' },
  navMark: { width: 28, height: 3, borderRadius: 3, backgroundColor: 'transparent', marginBottom: 3 },
  navMarkOn: { backgroundColor: color.ink },
  // P-42: the rail lives in the margin to the left of the column, on the cream, without a box (rule 2).
  // Ronda 2 (Gemini M1): the first tab lines up with the title (content padding 20, title line 33, tab 48).
  sideNav: { position: 'absolute', top: 0, bottom: 0, right: '100%', paddingTop: space.md, paddingRight: RAIL_GUTTER, gap: space.xs },
  // Gemini M2 and M3: the whole row is the target; hover and the chosen tab wash it in ink. [Local] regla 2 (P-42).
  sideNavItem: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.sm + 2 },
  sideNavItemHover: { backgroundColor: 'rgba(46, 74, 99, 0.04)' },
  sideNavItemOn: { backgroundColor: 'rgba(46, 74, 99, 0.07)' },
  sideNavMark: { position: 'absolute', left: 0, width: 3, height: 24, borderRadius: 3, backgroundColor: 'transparent' },
  sideNavText: { fontFamily: fontAssets.sansSemibold, fontSize: cappedSize(15, ONE_LINE_MAX_SCALE), color: color.muted, flexShrink: 1 },
  navText: { fontFamily: fontAssets.sansSemibold, fontSize: cappedSize(11, ONE_LINE_MAX_SCALE), color: color.muted },
  navTextOn: { color: color.ink },
  fabWrap: { position: 'absolute', right: space.xl, bottom: space.xl },
  fab: { borderRadius: radius.pill, minHeight: 52, shadowOpacity: 0.18, shadowRadius: 14 },
  search: { minHeight: TARGET, borderRadius: radius.md, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: 14 },
  // The Catálogo B resting frame clears 3:1 against both cream and paper.
  searchCompact: { borderColor: color.clientEditable },
  searchFocused: { borderColor: color.blue, borderWidth: 2 },
  searchInput: { ...textInputTarget, flex: 1, fontFamily: fontAssets.sans, fontSize: 16, color: color.ink },
  searchCompactInput: { minWidth: 0, fontSize: scalableSize(15), lineHeight: scalableSize(20), paddingVertical: 0 },
  plainSearch: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: 1 },
  // P-05 (#250): the line of the search turns to ink while it is written, instead of the browser's black box.
  plainSearchFocused: { borderBottomWidth: 2, borderBottomColor: color.ink, paddingBottom: 0 },
  plainSearchInput: { minWidth: 0, fontSize: scalableSize(13.5) },
});

/**
 * The 28 px title of a screen with its cap (#256, r2-1): every one grows to 1.3× and no further, so at 320 px no word is cut.
 * On the phone the same cap goes on the Text as `maxFontSizeMultiplier={TITLE_MAX_SCALE}`.
 */
export const displayTitle = styles.displayTitle;
