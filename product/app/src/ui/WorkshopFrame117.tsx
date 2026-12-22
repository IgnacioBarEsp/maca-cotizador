import * as React from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { WelcomeBackground117 } from './WelcomeBackground117';
import { WorkshopDock117 } from './WorkshopDock117';
import { WorkshopHeader117 } from './WorkshopHeader117';
import type { WorkshopTab117, WorkshopTarget117 } from './workshopNav117';

const clampScale = (value: number): number =>
  Number.isFinite(value) ? Math.min(2, Math.max(1, value)) : 1;
const TAB_IDS = ['tab-home', 'tab-more', 'tab-clients', 'tab-agenda'] as const;
type TabId = (typeof TAB_IDS)[number];
const isTabId = (id: string | null): id is TabId =>
  id !== null && (TAB_IDS as readonly string[]).includes(id);
export function WorkshopFrame117({
  current,
  onOpen,
  night,
  reducedMotion,
  textScale,
  accountName,
  avatar,
  alerts,
  late,
  children,
  variant118 = false,
}: {
  current: WorkshopTab117;
  onOpen: (target: WorkshopTarget117) => void;
  night: boolean;
  reducedMotion: boolean;
  textScale?: number;
  accountName: string | null;
  avatar?: ImageSourcePropType;
  alerts: number;
  late: number;
  children: React.ReactNode;
  variant118?: boolean;
}): React.ReactElement {
  const { width, fontScale } = useWindowDimensions();
  const scale = clampScale(Platform.OS === 'web' ? (textScale ?? 1) : fontScale);
  const desktop = width >= 851;
  const frameRef = React.useRef<View>(null);
  const lastTabRef = React.useRef<TabId | null>(null);
  const seenResizeRef = React.useRef(false);
  React.useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const frame = frameRef.current as unknown as HTMLElement | null;
    if (!frame) return;
    const onFocus = (event: FocusEvent): void => {
      const target = event.target as unknown as HTMLElement | null;
      const tab = target?.closest('[data-testid^="tab-"]') ?? null;
      const id = tab && frame.contains(tab) ? tab.getAttribute('data-testid') : null;
      lastTabRef.current = isTabId(id) ? id : null;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  React.useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    if (!seenResizeRef.current) { seenResizeRef.current = true; return; }
    const id = lastTabRef.current;
    const frame = frameRef.current as unknown as HTMLElement | null;
    if (!id || !frame || document.activeElement !== document.body) return;
    const tab = frame.querySelector(`[data-testid="${id}"]`) as unknown as HTMLElement | null;
    tab?.focus({ preventScroll: true });
  }, [width, scale]);
  return (
    <View
      testID="workshop-frame"
      style={[styles.frame, { backgroundColor: night ? '#16232d' : '#fffcf6' }]}
      ref={frameRef}
    >
      <WelcomeBackground117 night={night} />
      {variant118 && !desktop ? (
        <View testID="workshop-mobile-corner-host" style={styles.mobileCornerHost118}>
          <WorkshopHeader117
            width={width}
            scale={scale}
            night={night}
            accountName={accountName}
            avatar={avatar}
            alerts={alerts}
            late={late}
            onOpen={onOpen}
            cornerOnly118
          />
        </View>
      ) : (
        <WorkshopHeader117
          width={width}
          scale={scale}
          night={night}
          accountName={accountName}
          avatar={avatar}
          alerts={alerts}
          late={late}
          onOpen={onOpen}
        >
          {desktop ? (
            <WorkshopDock117 key={`${width}:${scale}`}
              current={current}
              onOpen={onOpen}
              night={night}
              reducedMotion={reducedMotion}
              scale={scale}
              width={width}
            />
          ) : undefined}
        </WorkshopHeader117>
      )}
      <View
        testID="workshop-content"
        {...(Platform.OS === 'web' ? { dataSet: { workshopScreen: 'Workshop' } } : {})}
        style={[styles.content, variant118 && !desktop ? styles.contentBelowCorner118 : undefined]}
      >
        {children}
      </View>
      {desktop ? null : (
        <WorkshopDock117 key={`${width}:${scale}`}
          current={current}
          onOpen={onOpen}
          night={night}
          reducedMotion={reducedMotion}
          scale={scale}
          width={width}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, position: 'relative' },
  content: { flex: 1, minHeight: 0 },
  contentBelowCorner118: { paddingTop: 56 },
  mobileCornerHost118: {
    position: 'absolute', top: 8, right: 14, zIndex: 5,
    ...(Platform.OS === 'web' ? ({ pointerEvents: 'box-none' } as object) : {}),
  },
});
