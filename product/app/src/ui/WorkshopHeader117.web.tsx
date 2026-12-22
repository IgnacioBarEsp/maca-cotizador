import { useMemo } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Asset } from 'expo-asset';
import { alertSummary117, type WorkshopTarget117 } from './workshopNav117';

type WorkshopHeader117Props = {
  width: number;
  scale: number;
  night: boolean;
  accountName: string | null;
  avatar?: ImageSourcePropType;
  alerts: number;
  late: number;
  onOpen: (target: WorkshopTarget117) => void;
  children?: React.ReactNode;
  cornerOnly118?: boolean;
  current?: 'home' | 'agenda' | 'clients' | 'more';
};

const wordmark = require('../../assets/maca-wordmark-440.webp') as number;

const TABS: readonly { id: 'home' | 'agenda' | 'clients' | 'more'; label: string }[] = [
  { id: 'home', label: 'Cotizar' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'clients', label: 'Clientes' },
  { id: 'more', label: 'Más' },
];

const SEPAL_PATH = 'M1 8.5Q17 8 37 8L42 9.5Q17 10 1 8.5M95 8.5Q79 8 59 8L54 9.5Q79 10 95 8.5M48 11Q43 6 48 1Q53 6 48 11M46.4 11.4Q41.4 12.2 38.6 5.8Q44 5.5 46.4 11.4M49.6 11.4Q54.6 12.2 57.4 5.8Q52 5.5 49.6 11.4';

function NavIcon({ id, active }: { id: 'home' | 'agenda' | 'clients' | 'more'; active: boolean }) {
  const common = {
    'aria-hidden': true,
    viewBox: '0 0 28 28',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (id === 'home') {
    return (
      <svg {...common}>
        <path d="M14.5 24H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5m5 0h3a2 2 0 0 1 2 2v4M8 10h7M8 14h4M10 2v4m6-4v4" />
        <path className="m118-ink" d="m14 20.5 8.5-8.5a1.3 1.3 0 0 1 1.9 0l.85.85a1.3 1.3 0 0 1 0 1.9L16.75 23l-4 1.5Z M21 13.5l2.8 2.8" />
      </svg>
    );
  }
  if (id === 'agenda') {
    return (
      <svg {...common}>
        <rect className="m118-cover" x="3" y="5" width="22" height="20" rx="4" />
        <path className="m118-wire" d="M8.5 2.5v5m11-5v5" />
        <path className="m118-page" d="M3.5 11h21" />
        <path className="m118-petals" strokeWidth="1.45" d="M14 21c-4 .1-6-2-6-5 2.6 0 5 1.5 6 5Zm0 0c4 .1 6-2 6-5-2.6 0-5 1.5-6 5Zm-2.3-4.1A5.9 5.9 0 0 1 14 13a5.9 5.9 0 0 1 2.3 3.9" />
      </svg>
    );
  }
  if (id === 'clients') {
    return (
      <svg {...common}>
        <circle cx="10.5" cy="9" r="4.4" />
        <path d="M2.6 23c0-4.6 3.2-7 7.9-7s7.9 2.4 7.9 7M18.8 5.6a4 4 0 0 1 0 7.8m1.8 3.3c3 .7 4.7 2.9 4.7 6.3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <g fill="currentColor" stroke="none">
        <circle cx="5.5" cy="14" r="2.05" />
        <circle cx="14" cy="14" r="2.05" />
        <circle cx="22.5" cy="14" r="2.05" />
      </g>
    </svg>
  );
}

function localAvatar(avatar: ImageSourcePropType | undefined): string | null {
  if (avatar == null || Array.isArray(avatar) || typeof avatar === 'number') return null;
  const uri = avatar.uri?.trim();
  return uri ? uri : null;
}

export function WorkshopHeader117({
  width,
  scale,
  night,
  accountName,
  avatar,
  alerts,
  late,
  onOpen,
  children,
  cornerOnly118 = false,
  current = 'home',
}: WorkshopHeader117Props) {
  const go = (target: WorkshopTarget117): void => {
    if (target === 'home' && current === 'home') return;
    onOpen(target);
  };
  const summary = useMemo(() => alertSummary117(alerts, late), [alerts, late]);
  const name = accountName?.trim() ?? '';
  const hasName = name.length > 0;
  const initial = hasName ? ([...name][0]?.toUpperCase() ?? '') : '';
  const avatarUri = localAvatar(avatar);
  const accountLabel = hasName ? `Cuenta de ${name}` : 'Mi cuenta · Sin sesión';

  const bellSvg = (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75">
      <path d="M3 17C7 12 3 5 11 4V2h2v2c8 1 4 8 8 13zM9 20q3 4 6 0" />
    </svg>
  );
  const peopleSvg = (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75">
      <path d="M15 20v-2q0-5-6-5t-7 5v2M9 10a3.6 3.6 0 1 1 0-7.2A3.6 3.6 0 0 1 9 10M16 3q6 3 0 7M17 13q5 0 5 7" />
    </svg>
  );

  if (cornerOnly118) {
    return (
      <div className="m118-esq" data-testid="workshop-mobile-corner">
        <button
          type="button"
          className="m118-esq-b"
          data-testid="workshop-alerts"
          aria-label={summary.label}
          onClick={() => onOpen('alerts')}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 4c-3.3 0-5.5 2.4-5.5 5.8V13l-1.8 2.8h14.6L17.5 13V9.8C17.5 6.4 15.3 4 12 4Z" />
            <path d="M10 18.4a2 2 0 0 0 4 0" />
          </svg>
          {summary.badge.length > 0 ? (
            <span className="m118-esq-num" data-testid="workshop-badge" aria-hidden="true">{summary.badge}</span>
          ) : summary.dot ? (
            <span className="m118-esq-dot" data-testid="workshop-dot" aria-hidden="true" />
          ) : null}
        </button>
        <button
          type="button"
          className="m118-esq-b m118-esq-cara"
          data-testid="workshop-account"
          aria-label={accountLabel}
          onClick={() => onOpen('account')}
        >
          <span className="m118-esq-f" data-testid="workshop-face" aria-hidden="true">
            {avatarUri ? (
              <img src={avatarUri} alt="" />
            ) : hasName ? (
              initial
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7">
                <circle cx="12" cy="8.5" r="3.6" />
                <path d="M5 19.5c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6" />
              </svg>
            )}
          </span>
        </button>
      </div>
    );
  }

  const logoUri = Asset.fromModule(wordmark).uri;
  return (
    <header className="m118-top" data-testid="workshop-header">
      <div className="m118-bar">
        <button
          type="button"
          className="m118-brand"
          data-testid="workshop-brand"
          aria-label="MACA · Ir a Cotizar"
          onClick={() => go('home')}
          style={{ ['--m118-logo' as string]: `url("${logoUri}")` }}
        >
          <span className="m118-wordmark" aria-hidden="true" />
        </button>
        <nav className="m118-nav" aria-label="Principal">
          {TABS.map((tab) => {
            const active = tab.id === current;
            return (
              <button
                key={tab.id}
                type="button"
                className={`m118-tab${active ? ' on' : ''}`}
                data-testid={`tab-${tab.id}`}
                data-workshop-tab={tab.id}
                aria-current={active ? 'page' : undefined}
                onClick={() => go(tab.id)}
              >
                <NavIcon id={tab.id} active={active} />
                <span>{tab.label}</span>
                {active ? (
                  <svg className="m118-sepal" aria-hidden="true" viewBox="0 0 96 14" fill="currentColor">
                    <path d={SEPAL_PATH} />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="m118-actions">
          <button
            type="button"
            className="m118-icon"
            data-testid="workshop-alerts"
            aria-label={summary.label}
            title={summary.label}
            onClick={() => onOpen('alerts')}
          >
            {bellSvg}
            {summary.badge.length > 0 ? (
              <span className="m118-overdue" data-testid="workshop-badge" aria-hidden="true">{summary.badge}</span>
            ) : summary.dot ? (
              <span className="m118-dot" data-testid="workshop-dot" aria-hidden="true" />
            ) : null}
          </button>
          <button
            type="button"
            className="m118-person"
            data-testid="workshop-account"
            aria-label={accountLabel}
            onClick={() => onOpen('account')}
          >
            {avatarUri ? (
              <img src={avatarUri} alt="" data-testid="workshop-face" />
            ) : hasName ? (
              <span data-testid="workshop-face">{initial}</span>
            ) : (
              <span data-testid="workshop-face" aria-hidden="true" style={{ display: 'grid', placeItems: 'center' }}>{peopleSvg}</span>
            )}
            <svg className="m118-ring" viewBox="0 0 44 44" aria-hidden="true">
              <path d="M22.4 3.1c10.7.2 18.7 8.7 18.4 19.1-.3 10.3-8.8 18.7-19.2 18.5C11.2 40.5 3 32 3.3 21.6 3.6 11.4 12.1 2.9 22.4 3.1Z" />
            </svg>
          </button>
        </div>
      </div>
      {children}
    </header>
  );
}
