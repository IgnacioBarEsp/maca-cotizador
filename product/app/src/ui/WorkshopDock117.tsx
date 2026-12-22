import React, { useCallback, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useFonts } from 'expo-font';
import { WorkshopGlyph117, WorkshopSprig117 } from './WorkshopGlyph117';
import { WorkshopPaint117 } from './WorkshopPaint117';
import {
  WORKSHOP_TABS117,
  dockLayout118,
  type DockRect117,
  type WorkshopTab117,
  type WorkshopTarget117,
} from './workshopNav117';
import { useWorkshopDrag117 } from './useWorkshopDrag117';
import { useTextScale } from './textScale';

type WorkshopDock117Props = {
  current: WorkshopTab117;
  onOpen: (target: WorkshopTarget117) => void;
  night: boolean;
  reducedMotion: boolean;
  scale: number;
  width: number;
};

const styles = StyleSheet.create({
  indicator117: {
    position: 'absolute',
    zIndex: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusRing117: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderWidth: 2,
    borderRadius: 4,
    zIndex: 3,
  },
});

export function WorkshopDock117({
  current,
  onOpen,
  night,
  reducedMotion,
  scale,
  width,
}: WorkshopDock117Props) {
  const [fontsLoaded, fontError] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
  });
  const { handlers, layout, press, aim, offset } = useWorkshopDrag117(
    current,
    reducedMotion,
    onOpen,
  );
  const [rects, setRects] = useState<
    Partial<Record<WorkshopTab117, DockRect117>>
  >({});
  const rootTextScale = useTextScale();

  const handleLayout = useCallback(
    (id: WorkshopTab117, event: LayoutChangeEvent) => {
      layout(id, event);
      const { x, y, width: buttonWidth, height } = event.nativeEvent.layout;
      setRects((previous) => {
        const old = previous[id];
        if (
          old &&
          old.x === x &&
          old.y === y &&
          old.width === buttonWidth &&
          old.height === height
        ) {
          return previous;
        }
        const next: Partial<Record<WorkshopTab117, DockRect117>> = {
          ...previous,
        };
        next[id] = { id, x, y, width: buttonWidth, height };
        return next;
      });
    },
    [layout],
  );

  if (!fontsLoaded && !fontError) return null;

  const safeScale = Math.min(2, Math.max(1, scale));
  const webRootScale =
    Platform.OS === 'web' && Number.isFinite(rootTextScale) && rootTextScale > 0
      ? Math.min(2.5, rootTextScale)
      : 1;
  const layoutScale = Math.min(2.8, Math.max(1, safeScale * webRootScale));
  const effectiveWidth = width / layoutScale;
  const isMobile = width < 851;
  const longestLabel = WORKSHOP_TABS117.reduce(
    (max, tab) => Math.max(max, tab.label.length),
    1,
  );
  const dock118 = dockLayout118(width, layoutScale, longestLabel, Platform.OS === 'web');
  const twoRows = dock118.twoRows;

  const isCompactDesktop = !isMobile && effectiveWidth < 912;
  const desktopGap =
    width <= 1050 ? 10 : Math.min(42, Math.max(12, width * 0.024));
  const desktopButtonGap = width <= 1050 ? 6 : 9;

  const webScale = Platform.OS === 'web' ? safeScale : 1;
  // En web, `scaleEveryText` multiplica por CSS las tallas en px según la escala raíz;
  // por eso el reflujo usa `layoutScale` pero la talla escrita evita duplicarla.
  const displayedFontSize = dock118.fontSize / webRootScale;
  const displayedLineHeight = displayedFontSize * (isMobile ? 1.25 : 1.35);

  const metal = night ? '#efc17b' : '#966829';
  const inactiveColor = night ? '#c1cfce' : '#45586a';
  const activeColor = night ? '#efc17b' : '#153854';
  const hoverColor = night ? '#efc17b' : '#80581e';
  const aimColor = night ? '#efc17b' : '#74450e';

  const resolveColor = (
    tabId: WorkshopTab117,
    active: boolean,
    hovered: boolean,
  ): string => {
    if (aim === tabId) return aimColor;
    if (active) return activeColor;
    if (hovered) return hoverColor;
    return inactiveColor;
  };

  const safeBottom =
    Platform.OS === 'web'
      ? ({ paddingBottom: 'env(safe-area-inset-bottom, 0px)' } as unknown as ViewStyle)
      : undefined;
  const rootStyle: ViewStyle = isMobile
    ? {
        width: '100%',
        position: 'relative',
        paddingHorizontal: 2,
        paddingTop: twoRows ? 3 : 0,
        borderTopWidth: 1,
        borderTopColor: night ? '#556976' : '#d6c7ac',
        flexDirection: 'row',
        flexWrap: twoRows ? 'wrap' : 'nowrap',
        justifyContent: 'center',
        alignItems: twoRows ? 'stretch' : 'stretch',
        columnGap: 0,
        ...safeBottom,
      }
    : twoRows
      ? {
          width: '100%',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: 8,
          rowGap: 4,
          ...safeBottom,
        }
      : isCompactDesktop
        ? {
            width: '100%',
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: 10,
            rowGap: 6,
            ...safeBottom,
          }
        : {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            columnGap: desktopGap,
            alignSelf: 'center',
            ...safeBottom,
          };

  let buttonBase: ViewStyle;
  if (isMobile) {
    buttonBase = twoRows
      ? {
          width: '50%',
          minHeight: 82,
          paddingTop: 8,
          paddingBottom: 6,
          paddingHorizontal: 4,
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          rowGap: 2,
          minWidth: 0,
          position: 'relative',
        }
      : {
          flex: 1,
          flexBasis: 0,
          minWidth: 0,
          minHeight: 71,
          paddingTop: 12,
          paddingBottom: 5,
          paddingHorizontal: 0,
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          rowGap: 4,
          position: 'relative',
        };
  } else if (twoRows) {
    buttonBase = {
      width: '48%',
      minHeight: 72,
      minWidth: 48,
      paddingTop: 8,
      paddingBottom: 10,
      paddingHorizontal: 6,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      rowGap: 3,
      position: 'relative',
    };
  } else if (isCompactDesktop) {
    buttonBase = {
      minHeight: 64,
      minWidth: 48,
      paddingTop: 10,
      paddingBottom: 16,
      paddingHorizontal: 4,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      columnGap: desktopButtonGap,
      position: 'relative',
    };
  } else {
    buttonBase = {
      height: 84,
      paddingHorizontal: 3,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      columnGap: desktopButtonGap,
      position: 'relative',
    };
  }

  const nowrapWeb: TextStyle =
    Platform.OS === 'web'
      ? ({ whiteSpace: 'nowrap', wordBreak: 'keep-all', overflowWrap: 'normal' } as unknown as TextStyle)
      : {};
  const textBase: TextStyle = {
    fontSize: displayedFontSize,
    lineHeight: displayedLineHeight,
    textAlign: 'center',
    flexShrink: 0,
    maxWidth: '100%',
    ...nowrapWeb,
  };

  const touchStyle =
    Platform.OS === 'web'
      ? ({ touchAction: 'pan-y pinch-zoom' } as unknown as ViewStyle)
      : null;
  const webButtonReset =
    Platform.OS === 'web'
      ? ({ outlineStyle: 'none' } as unknown as ViewStyle)
      : null;

  const activeRect = rects[current];
  let indicator: React.ReactNode = null;
  if (activeRect && activeRect.width > 0) {
    const sprigHeight = isMobile ? 13 : 15;
    const sprigWidth = isMobile
      ? Math.min(activeRect.width * 0.93, 84)
      : Math.min(activeRect.width, 102);
    const sprigLeft = activeRect.x + (activeRect.width - sprigWidth) / 2;
    let sprigTop: number;
    if (isMobile) {
      sprigTop = activeRect.y - (Platform.OS === 'web' ? 1 : 0);
    } else if (isCompactDesktop) {
      sprigTop = activeRect.y + activeRect.height - sprigHeight;
    } else {
      sprigTop = activeRect.y + activeRect.height - 6 - sprigHeight;
    }
    indicator = (
      <Animated.View
        testID="workshop-sprig"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.indicator117,
          {
            left: sprigLeft,
            top: sprigTop,
            width: sprigWidth,
            height: sprigHeight,
          },
          { transform: offset.getTranslateTransform() },
          { pointerEvents: 'none' },
        ]}
      >
        <WorkshopSprig117
          width={sprigWidth}
          height={sprigHeight}
          color={metal}
        />
      </Animated.View>
    );
  }

  return (
    <View
      testID="workshop-nav"
      accessible={Platform.OS === 'web'}
      role={Platform.OS === 'web' ? ('navigation' as never) : undefined}
      {...(Platform.OS === 'web' ? { 'aria-label': 'Principal' } : {})}
      {...handlers}
      style={[rootStyle, touchStyle]}
    >
      {isMobile ? (
        <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
          <WorkshopPaint117 night={night} kind="dock" />
        </View>
      ) : null}
      {WORKSHOP_TABS117.map((tab) => {
        const isActive = current === tab.id;
        return (
          <Pressable
            key={tab.id}
            testID={'tab-' + tab.id}
            accessibilityLabel={tab.label}
            accessibilityRole="button"
            {...(Platform.OS === 'web' && isActive
              ? { 'aria-current': 'page' as const }
              : {})}
            {...(Platform.OS !== 'web'
              ? { accessibilityState: { selected: isActive } }
              : {})}
            onLayout={(event) => handleLayout(tab.id, event)}
            onPress={(event) => { const native = event.nativeEvent as unknown as { detail?: number; key?: string; type?: string }; const keyboard = Platform.OS === 'web' && (native.detail === 0 || 'key' in native || (typeof native.type === 'string' && native.type.startsWith('key'))); press(tab.id, keyboard); }}
            style={[buttonBase, webButtonReset]}
          >
            {(state) => {
              const interactive = state as unknown as {
                hovered?: boolean;
                focused?: boolean;
              };
              const hovered = interactive.hovered === true;
              const focused = interactive.focused === true;
              const color = resolveColor(tab.id, isActive, hovered);
              const webFontWeight: TextStyle =
                Platform.OS === 'web'
                  ? { fontWeight: isActive ? '700' : '500' }
                  : {};
              return (
                <>
                  <WorkshopGlyph117
                    tab={tab.id}
                    active={isActive}
                    color={color}
                    metal={metal}
                  />
                  <Text
                    allowFontScaling={Platform.OS !== 'web'}
                    style={[
                      textBase,
                      {
                        color,
                        fontFamily: fontError
                          ? undefined
                          : isActive
                            ? 'Jakarta600'
                            : 'Jakarta400',
                      },
                      webFontWeight,
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {focused ? (
                    <View
                      style={[
                        styles.focusRing117,
                        { borderColor: metal, pointerEvents: 'none' },
                      ]}
                    />
                  ) : null}
                </>
              );
            }}
          </Pressable>
        );
      })}
      {indicator}
    </View>
  );
}
