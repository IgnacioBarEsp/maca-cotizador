import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Modal, KeyboardRoom } from './sheet';
import { useFonts } from 'expo-font';
import {Svg,Defs,LinearGradient,Stop,Rect} from 'react-native-svg';
import { ui117, EText } from './EditorControls117';
import { HomeGlyph117 } from './HomeGlyph117';
import { SupplyResults117 } from './SupplyResults117';
import type { HomeLook117 } from './quoteHome117';
import type { Binding117, Catalog117 } from '../quote/openEditor117';
import { findSupplies117 } from '../quote/pickSupply117';
import type { Choice117 } from '../quote/pickSupply117';
import { secondChoices117, type BouquetChoice117 } from '../quote/secondBouquet117';
import { SecondBouquet117 } from './SecondBouquet117';

const FONTS = {
  Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
  Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
  Caslon400: require('../../assets/fonts/Caslon400.ttf'),
};

const IS_WEB = Platform.OS === 'web';

type KeyLike = {
  key?: string;
  preventDefault?: () => void;
  stopPropagation?: () => void;
};

type DocLike = {
  activeElement?: unknown;
  contains?: (node: unknown) => boolean;
  addEventListener?: (type: string, listener: (event: KeyLike) => void) => void;
  removeEventListener?: (type: string, listener: (event: KeyLike) => void) => void;
};

type PanelIdentity = {
  scope: unknown;
  ctx: unknown;
  session: unknown;
};

function getDoc(): DocLike | null {
  const g = globalThis as unknown as { document?: DocLike };
  return g.document ?? null;
}

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(2, Math.max(1, value));
}

function focusRingStyle(color: string): ViewStyle {
  return {
    outlineStyle: 'solid',
    outlineWidth: 2,
    outlineColor: color,
    outlineOffset: 2,
  } as unknown as ViewStyle;
}

const WEB_INPUT_RESET: TextStyle | null = IS_WEB
  ? ({ outlineStyle: 'none' } as unknown as TextStyle)
  : null;

const DIALOG_SHADOW: ViewStyle = IS_WEB
  ? ({ boxShadow: '0 18px 48px #112b4236' } as unknown as ViewStyle)
  : {
      shadowColor: '#112b42',
      shadowOpacity: 0.21,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 18 },
      elevation: 16,
    };

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  kav: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    pointerEvents: 'box-none',
  },
  kavSheet: {
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  kavCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    maxHeight: '90%',
    overflow: 'hidden',
  },
  dialogSheet: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  dialogCenter: {
    width: 530,
    maxWidth: '100%',
    borderRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 10,
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
  },
  content: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 49,
    paddingHorizontal: 3,
    gap: 10,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 0,
    textAlignVertical: 'center',
  },
  createButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 6,
    maxWidth: '100%',
  },
  createText: {
    flexShrink: 1,
    minWidth: 0,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.62,
  },
});

type SupplyProps = {
  state: Binding117;
  ctx: Catalog117;
  night: boolean;
  textScale?: number;
  onPick: (choice: Choice117) => boolean;
  onClose: () => void;
  onCreate: () => void;
  seasonLabel?: (id: string) => string | null;
};

type SecondProps = {
  state: Binding117;
  ctx: Catalog117;
  night: boolean;
  textScale?: number;
  onPick: (choice: BouquetChoice117) => boolean;
  onClose: () => void;
};

type RecipePicker117Props =
  | (SupplyProps & { mode?: 'supply' })
  | (SecondProps & { mode: 'second' });

export function SupplyPicker117(props: SupplyProps) {
  return <RecipePicker117 {...props} />;
}

export function SecondPicker117(props: SecondProps) {
  return <RecipePicker117 {...props} mode="second" />;
}

function RecipePicker117(props: RecipePicker117Props) {
  const mode = props.mode ?? 'supply';
  const { state, ctx, night, textScale, onClose } = props;
  const onPick = props.mode === 'second' ? null : props.onPick;
  const onCreate = props.mode === 'second' ? null : props.onCreate;
  const seasonLabel = props.mode === 'second' ? undefined : props.seasonLabel;
  const secondOnPick = props.mode === 'second' ? props.onPick : null;

  const [fontsLoaded] = useFonts(FONTS);
  const dimensions = useWindowDimensions();
  const rawScale = IS_WEB ? (textScale ?? 1) : dimensions.fontScale;
  const scale = clampScale(rawScale);
  const look: HomeLook117 = {
    night,
    width: dimensions.width,
    scale,
    fonts: fontsLoaded,
  };
  const ui = ui117(look);

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);
  const guardRef = useRef(false);
  const identityRef = useRef<PanelIdentity | null>(null);
  const triggerRef = useRef<{ value: unknown } | null>(null);

  if (IS_WEB && triggerRef.current === null) {
    triggerRef.current = { value: getDoc()?.activeElement ?? null };
  }

  const dialogRef = useRef<View | null>(null);
  const closeRef = useRef<View | null>(null);
  const closeFocusFrame = useRef<number | null>(null);
  const setCloseRef = useCallback((node: View | null) => {
    closeRef.current = node;
    if (closeFocusFrame.current !== null) {
      cancelAnimationFrame(closeFocusFrame.current);
      closeFocusFrame.current = null;
    }
    if (!IS_WEB || !node) return;
    setSearchFocused(false);
    closeFocusFrame.current = requestAnimationFrame(() => {
      closeFocusFrame.current = null;
      const target = closeRef.current as unknown as { focus?: () => void } | null;
      target?.focus?.();
    });
  }, []);

  const session = state.pair.scope.session;
  const scope = state.pair.scope;
  let identity = identityRef.current;
  if (identity === null) {
    identity = { scope, ctx, session };
    identityRef.current = identity;
  }

  const bindingSame =
    identity.scope === scope &&
    identity.ctx === ctx &&
    Object.is(identity.session, session);

  const listed =
    mode === 'second'
      ? []
      : bindingSame
        ? findSupplies117(state, ctx, scope, query)
        : null;
  const secondListed =
    mode === 'second' && bindingSame
      ? secondChoices117(state, ctx, scope)
      : null;
  const invalid =
    !bindingSame ||
    (mode === 'second' ? secondListed === null : listed === null);

  const closeOnce = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    onClose();
  }, [onClose]);

  const commitChoice = useCallback(
    (choice: Choice117) => {
      if (guardRef.current) return;
      guardRef.current = true;
      if (onPick !== null && onPick(choice)) {
        onClose();
        return;
      }
      guardRef.current = false;
      const overLimit = state.pair.parts.some(
        (part) =>
          part.id === choice.scope.option &&
          part.recipe.rows
            .filter((row) => row.line.materialId === choice.id)
            .reduce(
              (total, row) =>
                total +
                Number.parseFloat(String(row.line.qty).replace(',', '.')),
              0,
            ) > 9998,
      );
      setRejected(
        overLimit
          ? 'Escribe una cantidad menor que 10,000.'
          : 'Revisa los insumos',
      );
    },
    [onPick, onClose, state],
  );

  const commitSecond = useCallback(
    (choice: BouquetChoice117) => {
      if (guardRef.current) return;
      guardRef.current = true;
      if (secondOnPick !== null && secondOnPick(choice)) {
        onClose();
        return;
      }
      guardRef.current = false;
      setRejected('Revisa los insumos');
    },
    [secondOnPick, onClose],
  );

  const commitCreate = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    onCreate?.();
    onClose();
  }, [onCreate, onClose]);

  useEffect(() => {
    if (!invalid) return;
    closeOnce();
  }, [invalid, closeOnce]);

  useEffect(() => {
    if (!IS_WEB) return;
    const doc = getDoc() as unknown as Document | null;
    if (!doc || typeof doc.addEventListener !== 'function') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        if (!dialogRef.current) return;
        event.preventDefault?.();
        event.stopPropagation?.();
        closeOnce();
        return;
      }
      if (event.key !== 'Tab') return;

      const root = dialogRef.current as unknown as HTMLElement | null;
      if (!root) return;
      const active = doc.activeElement as HTMLElement | null;
      if (!active || !root.contains(active)) return;

      const candidates = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button, [role="button"], input, select, textarea, a[href], [tabindex]',
        ),
      ).filter((el) => {
        if (el.tabIndex < 0) return false;
        if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
        if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
        const style = doc.defaultView?.getComputedStyle(el);
        if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
        return el.getClientRects().length > 0;
      });
      if (candidates.length === 0) return;

      event.preventDefault();
      event.stopPropagation?.();
      const current = candidates.indexOf(active);
      const next = event.shiftKey
        ? candidates[(current <= 0 ? candidates.length : current) - 1]
        : candidates[(current + 1) % candidates.length];
      next?.focus();
    };

    doc.addEventListener('keydown', onKeyDown, true);
    return () => {
      doc.removeEventListener('keydown', onKeyDown, true);
    };
  }, [closeOnce]);

  useEffect(() => {
    if (!IS_WEB) return;

    return () => {
      const doc = getDoc();
      const previous = triggerRef.current?.value;
      const target = previous as { focus?: () => void } | null | undefined;
      if (!doc || !target || typeof target.focus !== 'function') return;
      if (typeof doc.contains === 'function' && !doc.contains(target)) return;
      try {
        target.focus();
      } catch {}
    };
  }, []);


  if (invalid || listed === null) return null;

  const narrow = dimensions.width <= 670;

  const overlayStyle: ViewStyle = IS_WEB
    ? ({
        backgroundColor: night
          ? 'rgba(13,20,27,0.72)'
          : 'rgba(17,40,60,0.41)',
        backdropFilter: 'blur(3px)',
      } as unknown as ViewStyle)
    : {
        backgroundColor: night
          ? 'rgba(13,20,27,0.72)'
          : 'rgba(17,40,60,0.41)',
      };

  const headerStyle: ViewStyle = IS_WEB
    ? ({
        backgroundImage: night
          ? 'linear-gradient(115deg,#263946,#202e39 66%,#302f31)'
          : 'linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7)',
        backgroundColor: night ? '#263946' : '#fff9ec',
        borderBottomColor: night ? ui.border : '#d6cbb7',
      } as unknown as ViewStyle)
    : {
        backgroundColor: night ? '#263946' : '#fff9ec',
        borderBottomColor: night ? ui.border : '#d6cbb7',
      };

  const searchBorder = night ? ui.edge : '#687b89';
  const focusStyle = searchFocused
    ? IS_WEB
      ? ({
          ...focusRingStyle(night ? '#efc17b' : '#204766'),
          outlineWidth: night ? 3 : 2,
          borderRadius: 4,
        } as ViewStyle)
      : ({ borderBottomColor: ui.accent } as ViewStyle)
    : null;

  const webSearchInputReset = IS_WEB
    ? ({ colorScheme: night ? 'dark' : 'light' } as unknown as TextStyle)
    : null;
  const webSearchInputFocus =
    IS_WEB && night && searchFocused
      ? ({
          outlineStyle: 'solid',
          outlineWidth: 3,
          outlineColor: '#efc17b',
          outlineOffset: 2,
          borderRadius: 4,
        } as unknown as TextStyle)
      : null;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={closeOnce}
      statusBarTranslucent
      accessibilityLabel={mode === 'second' ? 'Elige otra opción' : 'Flores e insumos'}
    >
      {IS_WEB && mode === 'supply'
        ? React.createElement(
            'style',
            null,
            'input[data-testid="supply-search"]::-webkit-search-cancel-button{display:revert;-webkit-appearance:searchfield-cancel-button;}'
          )
        : null}
      <View style={[styles.root, overlayStyle]}>
        <View
          style={styles.backdrop}
          accessible={false}
          importantForAccessibility="no"
          focusable={false}
          {...(IS_WEB ? { onClick: closeOnce } : { onTouchEnd: closeOnce })}
        />
        <KeyboardRoom
          style={[styles.kav, narrow ? styles.kavSheet : styles.kavCenter]}
        >
          <View
            ref={dialogRef}
            testID={mode === 'second' ? 'second-dialog' : 'supply-dialog'}
            accessibilityViewIsModal
            style={[
              styles.dialog,
              narrow ? styles.dialogSheet : styles.dialogCenter,
              DIALOG_SHADOW,
              { backgroundColor: ui.paper },
            ]}
          >
            <View style={[styles.header, headerStyle]}>
              {!IS_WEB && (
                <Svg
                  pointerEvents="none"
                  style={StyleSheet.absoluteFill}
                  width="100%"
                  height="100%"
                  viewBox="0 0 1 1"
                  preserveAspectRatio="none"
                >
                  <Defs>
                    <LinearGradient
                      id="headerGrad"
                      x1="0"
                      y1="0"
                      x2={night ? "1.07" : "1.05"}
                      y2={night ? "0.08" : "0.05"}
                    >
                  {night
                    ? [
                        <Stop key="night-0" offset="0" stopColor="#263946" />,
                        <Stop key="night-1" offset="0.66" stopColor="#202e39" />,
                        <Stop key="night-2" offset="1" stopColor="#302f31" />,
                      ]
                    : [
                        <Stop key="day-0" offset="0" stopColor="#fff5df" />,
                        <Stop key="day-1" offset="0.38" stopColor="#fffdf8" />,
                        <Stop key="day-2" offset="0.65" stopColor="#fffefa" />,
                        <Stop key="day-3" offset="1" stopColor="#edf4f7" />,
                      ]}
                    </LinearGradient>
                  </Defs>
                  <Rect x="0" y="0" width="1" height="1" fill="url(#headerGrad)" />
                </Svg>
              )}
              <EText
                look={look}
                size={22.72}
                line={27.72}
                face="serif"
                color={ui.ink}
                title
                style={styles.title}
              >
                {mode === 'second' ? 'Elige otra opción' : 'Flores e insumos'}
              </EText>
              <Pressable
                ref={setCloseRef}
                testID={mode === 'second' ? 'second-close' : 'supply-close'}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={closeOnce}
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed && styles.pressed,
                ]}
              >
                <HomeGlyph117 icon="x" color={ui.link} size={22} />
              </Pressable>
            </View>

            {mode === 'second' && rejected !== null ? (
              <View
                testID="second-rejected"
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                style={{
                  marginHorizontal: 20,
                  marginTop: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: ui.accent,
                  borderRadius: 8,
                }}
              >
                <Text
                  allowFontScaling={ui.allow}
                  style={{
                    color: ui.ink,
                    fontFamily: ui.body,
                    fontSize: ui.sz(14),
                  }}
                >
                  {rejected}
                </Text>
              </View>
            ) : null}
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.content, !narrow ? { gap: 18 } : null]}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
            >
              {mode === 'second' ? (
                <>
                  <SecondBouquet117
                    look={look}
                    choices={secondListed ?? []}
                    onPick={commitSecond}
                  />
                </>
              ) : (
                <>
              <View
                style={[
                  styles.searchRow,
                  { borderBottomColor: searchBorder },
                  focusStyle,
                ]}
              >
                <HomeGlyph117
                  icon="search"
                  color={ui.muted}
                  size={ui.sz(20)}
                />
                <TextInput
                  testID="supply-search"
                  accessibilityLabel="Buscar"
                  value={query}
                  onChangeText={(next) => {
                    setQuery(next);
                    setRejected(null);
                  }}
                  placeholder="Buscar…"
                  placeholderTextColor={ui.muted}
                  inputMode="search"
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  selectionColor={ui.accent}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  allowFontScaling={ui.allow}
                  style={[
                    styles.input,
                    {
                      color: ui.ink,
                      fontFamily: ui.body,
                      fontSize: ui.sz(15.04),
                      lineHeight: ui.sz(22.56),
                    },
                    WEB_INPUT_RESET,
                    webSearchInputReset,
                    webSearchInputFocus,
                  ]}
                />
              </View>

              {rejected !== null ? (
                <View
                  testID="supply-rejected"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="assertive"
                  style={{
                    marginHorizontal: 20,
                    marginTop: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: ui.accent,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    allowFontScaling={ui.allow}
                    style={{
                      color: ui.ink,
                      fontFamily: ui.body,
                      fontSize: ui.sz(14),
                    }}
                  >
                    {rejected}
                  </Text>
                </View>
              ) : null}

              <Pressable
                testID="supply-create"
                accessibilityRole="button"
                accessibilityLabel="Nueva flor o insumo"
                onPress={commitCreate}
                style={({ pressed }) => [
                  styles.createButton,
                  pressed && styles.pressed,
                ]}
              >
                <HomeGlyph117
                  icon="plus"
                  color={ui.link}
                  size={ui.sz(18)}
                />
                <EText
                  look={look}
                  size={14.72}
                  line={19.14}
                  face="semi"
                  color={ui.link}
                  style={styles.createText}
                >
                  Nueva flor o insumo
                </EText>
              </Pressable>

              <SupplyResults117
                look={look}
                choices={listed}
                onPick={commitChoice}
                onCreate={commitCreate}
                seasonLabel={seasonLabel}
              />
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardRoom>
      </View>
    </Modal>
  );
}
