import { useFonts } from 'expo-font';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { createApkLookup } from '../platform/productionApk';

const shouldShowFocusRing = (target: unknown): boolean => {
  if (Platform.OS !== 'web') return true;
  const candidate = target as { matches?: (selector: string) => boolean } | null;
  return typeof candidate?.matches === 'function'
    ? candidate.matches(':focus-visible')
    : true;
};

const ACTION_LABEL = 'Descargar APK para Android';
const RETRY_LABEL = 'Descargar de nuevo';
const SEARCHING_TEXT = 'Buscando la última versión estable…';
const NONE_TEXT = 'Todavía no hay una versión estable. Puedes seguir usando MACA aquí.';
const ERROR_TEXT = 'No pudimos comprobar la versión. Revisa tu conexión y vuelve a tocar Descargar.';

const ACTION_MIN_HEIGHT = 48;
const BLANK_LEADING_WIDTH = 25;
const ACTION_FONT_SIZE = 14.72;
const ACTION_LINE_HEIGHT = 19.136;
const STATUS_FONT_SIZE = 14;
const STATUS_LINE_HEIGHT = 20.3;

const ACTION_COLOR_DAY = '#204766';
const ACTION_COLOR_NIGHT = '#c9dfec';
const STATUS_COLOR_DAY = '#516173';
const STATUS_COLOR_NIGHT = '#c1cfce';

type Props = {
  placement: 'welcome' | 'more';
  night: boolean;
  installed: string;
  textScale?: number;
};

type ApkLookup = ReturnType<typeof createApkLookup>;
type LookupResult = Awaited<ReturnType<ApkLookup['lookup']>>;

type WebAnchor = {
  href: string;
  download: string;
  rel: string;
  style: {
    display: string;
  };
  click(): void;
};

type WebDocument = {
  createElement(tagName: 'a'): WebAnchor;
};

async function triggerDownload(url: string, file: string): Promise<void> {
  if (Platform.OS === 'web') {
    const webDocument = (globalThis as unknown as { document?: WebDocument }).document;
    if (!webDocument) {
      throw new Error('Document is unavailable');
    }

    const anchor = webDocument.createElement('a');
    anchor.href = url;
    anchor.download = file;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    anchor.click();
    return;
  }

  await Linking.openURL(url);
}

export function AndroidDownload({
  placement,
  night,
  installed,
  textScale = 1,
}: Props) {
  const [fontsLoaded, fontError] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
  });

  const { width } = useWindowDimensions();
  const centered = placement === 'welcome' && width <= 800;
  const safeTextScale = Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const fontsReady = fontsLoaded && !fontError;
  const actionFont = fontsReady ? 'Jakarta600' : undefined;
  const statusFont = fontsReady ? 'Jakarta400' : undefined;
  const actionColor = night ? ACTION_COLOR_NIGHT : ACTION_COLOR_DAY;
  const statusColor = night ? STATUS_COLOR_NIGHT : STATUS_COLOR_DAY;

  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [successVersion, setSuccessVersion] = useState<string | null>(null);
  const [actionFocused, setActionFocused] = useState(false);
  const [actionHovered, setActionHovered] = useState(false);
  const [retryFocused, setRetryFocused] = useState(false);

  const mainButtonRef = useRef<View>(null);
  const restoreFocusRef = useRef(false);
  const busyRef = useRef(false);
  const generationRef = useRef(0);
  const lookupRef = useRef<ApkLookup | null>(null);

  useLayoutEffect(() => {
    restoreFocusRef.current = false;
    busyRef.current = false;
    setBusy(false);
    setStatusText('');
    setSuccessVersion(null);
    setRetryFocused(false);

    return () => {
      restoreFocusRef.current = false;
      generationRef.current += 1;
      busyRef.current = false;
      const activeLookup = lookupRef.current;
      lookupRef.current = null;
      activeLookup?.cancel();
    };
  }, [installed, placement]);

  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || busy || !restoreFocusRef.current) {
      return;
    }

    restoreFocusRef.current = false;
    const doc = (globalThis as {
      document?: { activeElement?: unknown; body?: unknown };
    }).document;
    const target = mainButtonRef.current as unknown as {
      focus?: () => void;
    } | null;

    if (
      doc !== undefined &&
      doc.body != null &&
      doc.activeElement === doc.body &&
      typeof target?.focus === 'function'
    ) {
      target?.focus?.();
    }
  }, [busy]);

  const runDownload = useCallback(async (): Promise<void> => {
    if (busyRef.current) {
      return;
    }

    if (Platform.OS === 'web') {
      const doc = (globalThis as {
        document?: { activeElement?: unknown };
      }).document;
      const target = mainButtonRef.current as unknown as {
        contains?: (node: unknown) => boolean;
      } | null;

      if (doc?.activeElement != null && target?.contains?.(doc.activeElement) === true) {
        restoreFocusRef.current = true;
      }
    }

    busyRef.current = true;
    setBusy(true);
    setSuccessVersion(null);
    setRetryFocused(false);
    setStatusText(SEARCHING_TEXT);

    const generation = generationRef.current + 1;
    generationRef.current = generation;

    const previousLookup = lookupRef.current;
    lookupRef.current = null;
    previousLookup?.cancel();

    let lookup: ApkLookup | null = null;

    try {
      lookup = createApkLookup(installed);
      lookupRef.current = lookup;

      const result: LookupResult = await lookup.lookup();
      if (generation !== generationRef.current) {
        return;
      }

      if (result.status === 'available') {
        await triggerDownload(result.url, result.file);
        if (generation !== generationRef.current) {
          return;
        }

        setSuccessVersion(result.version);
        setStatusText(
          `Descarga solicitada · Android de 64 bits · v${result.version}`,
        );
      } else if (result.status === 'none') {
        setStatusText(NONE_TEXT);
      } else if (result.status === 'error') {
        setStatusText(ERROR_TEXT);
      } else {
        setStatusText('');
      }
    } catch {
      if (generation === generationRef.current) {
        setStatusText(ERROR_TEXT);
      }
    } finally {
      if (lookup !== null && lookupRef.current === lookup) {
        lookupRef.current = null;
      }

      if (generation === generationRef.current) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }, [installed]);

  return (
    <View style={styles.wrapper}>
      <Pressable
        ref={mainButtonRef}
        accessibilityRole="button"
        accessibilityLabel={ACTION_LABEL}
        accessibilityState={{ disabled: busy, busy }}
        aria-disabled={busy}
        disabled={busy}
        aria-busy={busy}
        tabIndex={Platform.OS === 'web' ? 0 : undefined}
        focusable
        onPress={runDownload}
        onFocus={(event) => setActionFocused(shouldShowFocusRing(event.currentTarget))}
        onBlur={() => setActionFocused(false)}
        onHoverIn={() => setActionHovered(true)}
        onHoverOut={() => setActionHovered(false)}
        style={[
          styles.action,
          centered ? styles.centered : styles.left,
          actionHovered && night ? { backgroundColor: '#304452' } : null,
          Platform.OS === 'web' && actionFocused ? { outlineStyle: 'solid', outlineColor: 'transparent', outlineWidth: 0 } : null,
        ]}
      >
        {actionFocused ? (
          <View
            style={[styles.focusRing, night && Platform.OS === 'web' ? { borderColor: '#efc17b', top: -5, bottom: -5, left: -5, right: -5, borderWidth: 3 } : { borderColor: '#b47713' }]}
          />
        ) : null}
        <View style={styles.leadingBlank} />
        <Text
          allowFontScaling
          style={[
            styles.actionText,
            {
              color: actionHovered && !night ? '#784912' : actionColor,
              fontFamily: actionFont,
              fontSize: ACTION_FONT_SIZE * safeTextScale,
              lineHeight: ACTION_LINE_HEIGHT * safeTextScale,
              textAlign: centered ? 'center' : 'left',
              textDecorationLine: actionHovered ? 'underline' : 'none',
            },
          ]}
        >
          {ACTION_LABEL}
        </Text>
      </Pressable>

      <View
        accessibilityLiveRegion="polite"
        role={Platform.OS === 'web' ? 'status' : undefined}
        aria-live={Platform.OS === 'web' ? 'polite' : undefined}
        style={[
          styles.status,
          successVersion !== null
            ? [
                styles.statusSuccess,
                { justifyContent: centered ? 'center' : 'flex-start' },
              ]
            : null,
        ]}
      >
        {statusText ? (
          <Text
            allowFontScaling
            style={[
              successVersion !== null ? styles.statusTextSuccess : styles.statusText,
              {
                color: statusColor,
                fontFamily: statusFont,
                fontSize: STATUS_FONT_SIZE * safeTextScale,
                lineHeight: STATUS_LINE_HEIGHT * safeTextScale,
                textAlign: centered ? 'center' : 'left',
              },
            ]}
          >
            {statusText}
          </Text>
        ) : null}

        {successVersion !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={RETRY_LABEL}
            accessibilityState={{ disabled: busy, busy }}
            aria-disabled={busy}
            focusable
            onPress={() => {
              if (Platform.OS === 'web') {
                restoreFocusRef.current = true;
              } else {
                mainButtonRef.current?.focus();
              }
              void runDownload();
            }}
            onFocus={(event) => setRetryFocused(shouldShowFocusRing(event.currentTarget))}
            onBlur={() => setRetryFocused(false)}
            style={[
              styles.retryPressable,
              Platform.OS === 'web' && retryFocused ? { outlineStyle: 'solid', outlineColor: 'transparent', outlineWidth: 0 } : null,
            ]}
          >
            {retryFocused ? (
              <View
                style={[styles.focusRing, night && Platform.OS === 'web' ? { borderColor: '#efc17b', top: -5, bottom: -5, left: -5, right: -5, borderWidth: 3 } : { borderColor: '#b47713' }]}
              />
            ) : null}
            <Text
              allowFontScaling
              style={{
                maxWidth: '100%',
                fontFamily: statusFont,
                fontSize: STATUS_FONT_SIZE * safeTextScale,
                lineHeight: STATUS_LINE_HEIGHT * safeTextScale,
              }}
            >
              <Text
                allowFontScaling
                style={{
                  color: night ? statusColor : '#0000ee',
                  textDecorationColor: night ? '#90a2aa' : '#0000ee',
                  fontFamily: statusFont,
                  fontSize: STATUS_FONT_SIZE * safeTextScale,
                  lineHeight: STATUS_LINE_HEIGHT * safeTextScale,
                  textDecorationLine: 'underline',
                }}
              >
                {RETRY_LABEL}
              </Text>
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingVertical: 6,
  },
  action: {
    maxWidth: '100%',
    minHeight: ACTION_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
    borderRadius: 4,
  },
  leadingBlank: {
    width: BLANK_LEADING_WIDTH,
  },
  actionText: {
    flexShrink: 1,
    minWidth: 0,
  },
  status: {
    width: '100%',
  },
  statusSuccess: {
    minHeight: ACTION_MIN_HEIGHT,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    columnGap: 4,
  },
  statusText: {
    width: '100%',
  },
  statusTextSuccess: {
    maxWidth: '100%',
    minWidth: 0,
    flexShrink: 1,
  },
  retryPressable: {
    minWidth: ACTION_MIN_HEIGHT,
    minHeight: ACTION_MIN_HEIGHT,
    alignItems: 'center',
    maxWidth: '100%',
  },
  focusRing: {
    position: 'absolute',
    top: -6,
    right: -6,
    bottom: -6,
    left: -6,
    borderWidth: 3,
    borderRadius: 10,
    pointerEvents: 'none',
  },
  centered: {
    alignSelf: 'center',
  },
  left: {
    alignSelf: 'flex-start',
  },
});
