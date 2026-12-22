import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ImageSourcePropType, type ViewProps, type ViewStyle } from 'react-native';
import { AndroidDownload } from './AndroidDownload';
import { WelcomeAction117 } from './WelcomeAction117';
import { WelcomeArt117 } from './WelcomeArt117';
import { WelcomeBackground117 } from './WelcomeBackground117';

export type WelcomePrimaryAction117 = {
  label: string;
  onPress: () => void | Promise<unknown>;
  busy?: boolean;
  busyLabel?: string;
  error?: string;
  focusOnMount?: boolean;
};

type Welcome117Props = {
  night: boolean;
  installed: string;
  allowGuest: boolean;
  photo?: ImageSourcePropType;
  accountNote?: string;
  form?: {title:string; render:(style:{night:boolean;scale:number;centered:boolean;fontsReady:boolean})=>ReactNode};
  primaryAction?: WelcomePrimaryAction117;
  flower?: ImageSourcePropType;
  textScale?: number;
  onLogin: () => void;
  onCreate: () => void;
  onGuest: () => void;
  returnFocus?: 'login' | 'create';
  onBack?: () => void;
};

const FONT_SOURCES = {
  Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
  Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
  Caslon400: require('../../assets/fonts/Caslon400.ttf'),
};

const NOTE_GUEST = 'Sin cuenta, todo queda en este teléfono.';
const NOTE_REQUIRED = 'El taller requiere iniciar sesión.';

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 26 },
  group: { width: '100%', alignItems: 'center' },
  columnMobile: { width: '100%' },
  columnDesktop: { flex: 1, minWidth: 0 },
  body: { width: '100%' },
  foot: { width: '100%', alignItems: 'flex-start', gap: 12, marginTop: 10 },
});

export function Welcome117({
  night, installed, allowGuest, photo, flower, textScale = 1, accountNote,
  form, primaryAction,
  onLogin, onCreate, onGuest, onBack, returnFocus,
}: Welcome117Props) {
  const { width } = useWindowDimensions();
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const rootRef = useRef<View>(null);
  const primaryLock = useRef<Promise<unknown> | null>(null);
  const primaryFocus = primaryAction ? primaryAction.focusOnMount !== false : false;
  const pressPrimary = () => {
    if (!primaryAction || primaryAction.busy) return;
    const inFlight = primaryLock.current;
    if (inFlight !== null) return inFlight;
    const pending = Promise.resolve().then(() => primaryAction.onPress());
    const locked = pending.finally(() => {
      primaryLock.current = null;
    });
    primaryLock.current = locked;
    return locked;
  };
  const outlineX = Math.max(20, (width - 1240) / 2) - 6;
  const mobile = width <= 800;
  const scale = Number.isFinite(textScale) ? Math.min(Math.max(textScale, 1), 2) : 1;
  const big = mobile && width / (16 * scale) < 18.6;
  const [loaded, error] = useFonts(FONT_SOURCES);
  const fontsReady = loaded && !error;
  const main = night ? '#f2e6d2' : '#183551';
  const muted = night ? '#c1cfce' : '#516173';
  const textAlign = mobile ? 'center' : 'left';
  const columnStyle = mobile ? styles.columnMobile : styles.columnDesktop;
  const action = { night, scale, centered: mobile, fontsReady };
  useEffect(() => {
    if (Platform.OS !== 'web' || returnFocus || primaryFocus) return;
    const doc = (globalThis as unknown as { document?: { activeElement?: unknown; body?: unknown } }).document;
    if (!doc || doc.activeElement !== doc.body) return;
    const node = rootRef.current as unknown as { focus?: () => void } | null;
    node?.focus?.();
  }, [returnFocus, primaryFocus]);
  const webRootReset = { outlineStyle: 'none', outlineWidth: 0 } as unknown as ViewStyle;
  const webRootProps = Platform.OS === 'web' ? ({
    tabIndex: -1,
    role: 'main',
    ref: rootRef,
    onFocus: (event: { currentTarget?: { matches?: (selector: string) => boolean } | null; target?: unknown }) => {
      const current = event.currentTarget;
      setKeyboardFocus(Boolean(current && current === event.target && typeof current.matches === 'function' && current.matches(':focus-visible')));
    },
    onBlur: () => setKeyboardFocus(false),
  } as unknown as ViewProps) : {};
  return (
    <View style={[styles.root, { width }, Platform.OS === 'web' ? webRootReset : null]} {...webRootProps}>
      <WelcomeBackground117 night={night} />
      {Platform.OS === 'web' && night && keyboardFocus ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: outlineX, right: outlineX, borderLeftWidth: 3, borderRightWidth: 3, borderColor: '#efc17b', pointerEvents: 'none' }} />
      ) : null}
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, width >= 851 && { paddingTop: 38, paddingBottom: 26 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View testID="welcome-group" style={[styles.group, { maxWidth: mobile ? 430 : 950, flexDirection: mobile ? 'column' : 'row', gap: mobile ? 24 : 64 }]}>
          <View style={columnStyle}>
            <WelcomeArt117 mobile={mobile} night={night} scale={scale} photo={form && mobile ? undefined : photo} flower={flower} fontsReady={fontsReady} />
          </View>
          <View style={[columnStyle, styles.body, { gap: mobile ? 8 : 12 }]}>
            <Text testID="welcome-heading" accessibilityRole="header" allowFontScaling style={{ fontFamily: fontsReady ? 'Caslon400' : undefined, fontSize: (big ? 26.88 : mobile ? 30.4 : 41.6) * scale, lineHeight: (big ? 32.7936 : mobile ? 37.088 : 50.752) * scale, color: main, textAlign }}>{form ? form.title : 'Tu taller'}</Text>
            {form ? form.render(action) : (
              <>
                <Text testID="welcome-body" allowFontScaling style={{ fontFamily: fontsReady ? 'Jakarta400' : undefined, fontSize: 15.36 * scale, lineHeight: 23.04 * scale, marginBottom: 14, color: main, textAlign }}>Prepara una cotización, aparta un ramo y sigue cada entrega.</Text>
                {primaryAction ? (
                  <>
                    <WelcomeAction117
                      label={primaryAction.busy ? primaryAction.busyLabel ?? primaryAction.label : primaryAction.label}
                      onPress={pressPrimary}
                      primary
                      focusOnMount={primaryFocus}
                      busy={primaryAction.busy}
                      {...action}
                    />
                    {primaryAction.error ? (
                      <Text testID="welcome-primary-error" accessibilityRole="alert" allowFontScaling style={{ fontFamily: fontsReady ? 'Jakarta400' : undefined, fontSize: 14 * scale, lineHeight: 20.3 * scale, color: night ? '#f3b79f' : '#9a3412', textAlign }}>{primaryAction.error}</Text>
                    ) : null}
                    <View style={styles.foot} testID="welcome-foot">
                      <Text testID="welcome-note" allowFontScaling style={{ fontFamily: fontsReady ? 'Jakarta400' : undefined, fontSize: 14 * scale, lineHeight: 20.3 * scale, color: muted, textAlign }}>{accountNote ?? (allowGuest ? NOTE_GUEST : NOTE_REQUIRED)}</Text>
                      <AndroidDownload placement="welcome" night={night} installed={installed} textScale={scale} />
                    </View>
                  </>
                ) : (
                  <>
                    <WelcomeAction117 label="Iniciar sesión" onPress={onLogin} primary focusOnMount={returnFocus === 'login'} {...action} />
                    <WelcomeAction117 label="Crear cuenta" onPress={onCreate} focusOnMount={returnFocus === 'create'} {...action} />
                    <View style={styles.foot} testID="welcome-foot">
                      {allowGuest ? <WelcomeAction117 label="Seguir sin cuenta" onPress={onGuest} {...action} /> : null}
                      <Text testID="welcome-note" allowFontScaling style={{ fontFamily: fontsReady ? 'Jakarta400' : undefined, fontSize: 14 * scale, lineHeight: 20.3 * scale, color: muted, textAlign }}>{accountNote ?? (allowGuest ? NOTE_GUEST : NOTE_REQUIRED)}</Text>
                      <AndroidDownload placement="welcome" night={night} installed={installed} textScale={scale} />
                    </View>
                    {onBack ? <WelcomeAction117 label="Volver al taller" onPress={onBack} {...action} /> : null}
                  </>
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
