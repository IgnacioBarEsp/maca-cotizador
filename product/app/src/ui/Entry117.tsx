import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { EntryForm117 } from './EntryForm117';
import { Welcome117, type WelcomePrimaryAction117 } from './Welcome117';

export type EntryPrimaryAction = WelcomePrimaryAction117;

export type EntryMode = 'login' | 'create' | 'forgot';

export type EntryAttempt = {
  mode: EntryMode;
  email: string;
  name?: string;
  password?: string;
};

export type EntryResult =
  | { kind: 'error' | 'notice'; message: string }
  | { kind: 'requested' };

export type EntryCopy = {
  note: string;
  requestIntro: string;
  emailLabel: string;
  keyLabel: string;
  keyPlaceholder: string;
  minLength: number;
  recoveryLabel: string;
  pendingText: string;
  failure: string;
  accountNote?: string;
  repeatLabel?: string;
  emailPlaceholder?: string;
  createMinLength?: number;
  connected?: boolean;
};

export type Entry117Props = {
  night: boolean;
  installed: string;
  allowGuest: boolean;
  photo?: ImageSourcePropType;
  flower?: ImageSourcePropType;
  textScale?: number;
  onGuest: () => void;
  onBack?: () => void;
  submit?: (attempt: EntryAttempt) => Promise<EntryResult>;
  primaryAction?: EntryPrimaryAction;
  copy: EntryCopy;
  hint?: ReactNode;
};

type EntryView = EntryMode | 'welcome';

type EntryStyle = {
  night: boolean;
  scale: number;
  centered: boolean;
  fontsReady: boolean;
};

const TITLES: Record<EntryMode, string> = {
  login: 'Iniciar sesión',
  create: 'Crear cuenta',
  forgot: 'Recuperar acceso',
};

export function Entry117({
  night,
  installed,
  allowGuest,
  photo,
  flower,
  textScale,
  onGuest,
  onBack,
  submit,
  primaryAction,
  copy,
  hint,
}: Entry117Props) {
  const [mode, setMode] = useState<EntryView>('welcome');
  const [origin, setOrigin] = useState<'login' | 'create' | undefined>(undefined);
  const effectiveMode: EntryView = primaryAction ? 'welcome' : mode;

  useEffect(() => {
    if (primaryAction && mode !== 'welcome') setMode('welcome');
  }, [primaryAction, mode]);

  const form =
    effectiveMode === 'welcome'
      ? undefined
      : {
          title: TITLES[effectiveMode],
          render: (style: EntryStyle) => (
            <EntryForm117
              {...style}
              mode={effectiveMode}
              go={(next) => {
                if (next === 'welcome') setOrigin(effectiveMode === 'create' ? 'create' : 'login');
                setMode(next);
              }}
              allowGuest={allowGuest}
              onGuest={onGuest}
              onBack={onBack}
              copy={copy}
              submit={submit ?? (async () => ({ kind: 'error', message: copy.failure }))}
              hint={hint}
            />
          ),
        };

  return (
    <Welcome117
      key={effectiveMode}
      returnFocus={effectiveMode === 'welcome' ? origin : undefined}
      night={night}
      installed={installed}
      accountNote={copy.accountNote}
      allowGuest={allowGuest}
      photo={photo}
      flower={flower}
      textScale={textScale}
      onGuest={onGuest}
      onBack={onBack}
      onLogin={() => { if (!primaryAction) setMode('login'); }}
      onCreate={() => { if (!primaryAction) setMode('create'); }}
      form={form}
      {...(primaryAction ? { primaryAction } : {})}
    />
  );
}
