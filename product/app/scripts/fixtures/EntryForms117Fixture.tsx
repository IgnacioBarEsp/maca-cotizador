import * as React from 'react';
import { Entry117, type EntryAttempt, type EntryResult } from '../../src/ui/Entry117';

type FixtureConfig = {
  night: boolean;
  allowGuest: boolean;
  scale: number;
  photo: { uri: string } | undefined;
  flower: { uri: string } | undefined;
  replay: boolean;
  delay: boolean;
  shouldThrow: boolean;
};

function appendAction(action: string): void {
  const current = document.body.dataset.actions;
  document.body.dataset.actions =
    current === undefined || current === '' ? action : `${current},${action}`;
}

let cachedConfig: FixtureConfig | null = null;

function root(): FixtureConfig {
  if (cachedConfig !== null) {
    return cachedConfig;
  }

  const params = new URLSearchParams(window.location.search);
  document.body.dataset.actions = '';

  const media = params.get('media') === '1';

  cachedConfig = {
    night: params.get('night') === '1',
    allowGuest: params.get('restricted') !== '1',
    scale: params.get('scale') === '2' ? 2 : 1,
    photo: media ? { uri: '/photo.webp' } : undefined,
    flower: media ? { uri: '/flower.svg' } : undefined,
    replay: params.get('replay') === '1',
    delay: params.get('delay') === '1',
    shouldThrow: params.get('throw') === '1',
  };

  return cachedConfig;
}

const config = root();

const copy = {
  emailPlaceholder: 'nombre@example.test',
  accountNote: config.allowGuest
    ? 'Sin cuenta, tus datos se guardan aparte en este navegador. Las cuentas solo funcionan en este navegador.'
    : 'El taller requiere iniciar sesión. Las cuentas solo funcionan en este navegador.',
  note: 'Simulación local. Usa datos ficticios.',
  requestIntro: 'Nadia o Alejandra revisarán tu solicitud.',
  emailLabel: 'Correo de prueba',
  keyLabel: 'Clave de prueba',
  keyPlaceholder: 'Al menos 4 caracteres',
  minLength: 4,
  recoveryLabel: 'Ver cómo recuperar',
  pendingText:
    'Cuando Nadia o Alejandra te den acceso, inicia sesión. Esta prueba solo funciona en este navegador.',
  failure:
    'No pudimos abrir la cuenta de prueba. Vuelve a intentarlo en Chrome.',
};

function handleGuest(): void {
  appendAction('guest');
}

function handleBack(): void {
  appendAction('back');
}

function recordPreview(): void {
  appendAction('preview');
}

async function submit(attempt: EntryAttempt): Promise<EntryResult> {
  appendAction(attempt.mode);

  if (config.delay) {
    await new Promise<void>((resolve) => {
      window.setTimeout(() => {
        resolve();
      }, 1200);
    });
  }

  if (config.shouldThrow) {
    throw new Error('Fallo genérico de prueba.');
  }

  if (attempt.mode === 'create') {
    return { kind: 'requested' };
  }

  if (attempt.mode === 'forgot') {
    return {
      kind: 'notice',
      message:
        'La recuperación por correo se simula. No se envió ningún mensaje. Para probar con otra cuenta, vuelve a Iniciar sesión y elige una administradora.',
    };
  }

  return {
    kind: 'error',
    message: 'Revisa el correo y la clave de prueba.',
  };
}

function createDemoHint(): React.ReactNode {
  const borderColor = config.night ? '#556976' : '#ded6c7';
  const textColor = config.night ? '#f2e6d2' : '#183551';

  const detailsStyle: React.CSSProperties = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    color: textColor,
    borderBlock: `1px solid ${borderColor}`,
  };

  const summaryStyle: React.CSSProperties = {
    fontFamily: 'Jakarta600',
    fontSize: 15.36 * config.scale,
    lineHeight: `${23.04 * config.scale}px`,
    paddingBlock: 13,
    cursor: 'pointer',
  };

  const buttonStyle: React.CSSProperties = {
    minHeight: 48,
    color: textColor,
    background: 'transparent',
    font: 'inherit',
    cursor: 'pointer',
  };

  return React.createElement(
    'details',
    { className: 'demoHint', style: detailsStyle },
    React.createElement(
      'summary',
      { style: summaryStyle },
      'Ver el catálogo del taller',
    ),
    React.createElement(
      'p',
      null,
      'Vista local de las administradoras. No inicia sesión en Firebase.',
    ),
    React.createElement(
      'button',
      {
        type: 'button',
        style: buttonStyle,
        onClick: recordPreview,
      },
      'Nadia',
    ),
    React.createElement(
      'button',
      {
        type: 'button',
        style: buttonStyle,
        onClick: recordPreview,
      },
      'Alejandra',
    ),
  );
}

const demoHint = createDemoHint();

export function EntryForms117Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;

  return (
    <Entry117
      night={config.night}
      installed="0.6.2"
      allowGuest={config.allowGuest}
      photo={config.photo}
      flower={config.flower}
      textScale={config.scale}
      onGuest={handleGuest}
      onBack={config.replay ? handleBack : undefined}
      submit={submit}
      copy={copy}
      hint={demoHint}
    />
  );
}
