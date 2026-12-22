import * as React from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Asset } from 'expo-asset';
import { frame118FontCss, frame118Style } from './frame118Style';
import { WorkshopDock117 } from './WorkshopDock117.web';
import { WorkshopHeader117 } from './WorkshopHeader117.web';
import type { WorkshopTab117, WorkshopTarget117 } from './workshopNav117';

export type FrameAppbar118 = {
  backLabel?: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

export type WorkshopFrame117Props = {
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
  /** Barra de detalle v1.18 (Volver canónico + slot derecho). */
  appbar?: FrameAppbar118 | null;
  /** Esquina móvil campana/cuenta (solo Cotizar/Agenda). */
  corner?: boolean;
  /** main sin padding superior en escritorio y bottom 24 en móvil. */
  detail?: boolean;
  /** Ancho del wrap: wide = 70rem (cotizar), normal = 45rem. */
  wide?: boolean;
};

const caslonFont = require('../../assets/fonts/web/LibreCaslonText_400Regular.woff2') as number;
const franklin400Font = require('../../assets/fonts/web/LibreFranklin-400.woff2') as number;
const franklin600Font = require('../../assets/fonts/web/LibreFranklin-600.woff2') as number;

function readDesktop(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    if (typeof window.matchMedia === 'function') return window.matchMedia('(min-width: 851px)').matches;
  } catch { /* sin matchMedia */ }
  return window.innerWidth >= 851;
}

function BackArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6">
      <path d="M19 12H5m6-6-6 6 6 6" />
    </svg>
  );
}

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
  appbar,
  corner = false,
  detail,
  wide = true,
}: WorkshopFrame117Props): React.ReactElement {
  const [desktop, setDesktop] = React.useState<boolean>(readDesktop);
  const lastTabRef = React.useRef<string | null>(null);
  const seenBreakpointRef = React.useRef(false);
  const fontCss = React.useMemo(() => {
    const url = (mod: number): string => Asset.fromModule(mod).uri;
    return frame118FontCss({
      caslon: url(caslonFont),
      franklin400: url(franklin400Font),
      franklin600: url(franklin600Font),
    });
  }, []);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const update = (): void => setDesktop(readDesktop());
    let mq: MediaQueryList | null = null;
    try { mq = window.matchMedia('(min-width: 851px)'); } catch { /* sin matchMedia */ }
    if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', update);
    else if (mq && typeof (mq as unknown as { addListener?: (cb: () => void) => void }).addListener === 'function') {
      (mq as unknown as { addListener: (cb: () => void) => void }).addListener(update);
    }
    window.addEventListener('resize', update);
    update();
    return () => {
      if (mq && typeof mq.removeEventListener === 'function') mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onFocus = (event: FocusEvent): void => {
      const target = event.target as unknown as HTMLElement | null;
      const tab = target?.closest?.('[data-testid^="tab-"]') ?? null;
      const id = tab?.getAttribute('data-testid') ?? null;
      lastTabRef.current = id;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  React.useEffect(() => {
    if (!seenBreakpointRef.current) { seenBreakpointRef.current = true; return; }
    const id = lastTabRef.current;
    if (!id || typeof document === 'undefined') return;
    if (document.activeElement !== document.body && document.activeElement !== null) return;
    const node = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    node?.focus({ preventScroll: true });
  }, [desktop]);

  const isDetail = detail ?? Boolean(appbar);
  const scale = Number.isFinite(textScale) ? Math.min(2, Math.max(1, textScale ?? 1)) : 1;
  const styleVars = { ['--m118-t' as string]: String(scale), ['--t' as string]: String(scale) } as React.CSSProperties;
  const width = typeof window !== 'undefined' ? window.innerWidth : (desktop ? 1280 : 390);
  return (
    <div
      className={`m118-frame${night ? ' m118-night' : ''}`}
      data-testid="workshop-frame"
      data-night={night ? 'true' : undefined}
      data-detail={isDetail ? 'true' : 'false'}
      data-scale={scale}
      data-breakpoint={desktop ? 'desktop' : 'mobile'}
      style={styleVars}
    >
      <style>{fontCss}</style>
      <style>{frame118Style}</style>
      {desktop ? (
        <WorkshopHeader117
          width={width}
          scale={scale}
          night={night}
          accountName={accountName}
          avatar={avatar}
          alerts={alerts}
          late={late}
          onOpen={onOpen}
          current={current}
        />
      ) : null}
      <div className="m118-viewport">
        {appbar ? (
          <div className="m118-appbar" data-testid="workshop-appbar">
            <div className="m118-in">
              <button
                type="button"
                className="m118-back"
                data-testid="frame-back"
                onClick={appbar.onBack}
              >
                <BackArrow />
                {appbar.backLabel ?? 'Volver'}
              </button>
              {appbar.right ?? null}
            </div>
          </div>
        ) : null}
        <main
          className={`m118-main${isDetail ? '' : ' m118-main-home'}`}
          data-workshop-screen="Workshop"
        >
          <div className={`m118-wrap${wide ? ' m118-wide' : ''}${corner && !desktop ? ' m118-has-corner' : ''}`}>
            {corner && !desktop ? (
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
            ) : null}
            {children}
          </div>
        </main>
      </div>
      {desktop ? null : (
        <WorkshopDock117
          current={current}
          onOpen={onOpen}
          night={night}
          reducedMotion={reducedMotion}
          scale={scale}
          width={width}
        />
      )}
    </div>
  );
}
