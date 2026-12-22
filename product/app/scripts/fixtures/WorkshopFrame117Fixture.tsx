import * as React from 'react';
import { View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { More117 } from '../../src/ui/More117';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import { WORKSHOP_TABS117 } from '../../src/ui/workshopNav117';
import type { WorkshopTab117, WorkshopTarget117 } from '../../src/ui/workshopNav117';
import type { MoreTarget117 } from '../../src/ui/moreMenu117';

function readNumber117(params: URLSearchParams, key: string): number {
  const raw = params.get(key);
  if (raw === null) {
    return 0;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isWorkshopTab117(target: WorkshopTarget117): target is WorkshopTab117 {
  return WORKSHOP_TABS117.some((tab) => tab.id === target);
}

function appendAction117(target: WorkshopTarget117 | MoreTarget117): void {
  const body = document.body;
  const previous = body.dataset.actions ?? '';
  body.dataset.actions = previous.length === 0 ? target : `${previous},${target}`;
}

export function WorkshopFrame117Fixture({ Gate: _Gate }: { Gate: unknown }): React.ReactElement {
  void _Gate;

  const [current, setCurrent] = React.useState<WorkshopTab117>('more');
  const params = new URLSearchParams(window.location.search);

  const hold = params.get('hold') === '1';
  const night = params.get('night') === '1';
  const reducedMotion = params.get('still') === '1';
  const textScale = params.get('scale') === '2' ? 2 : 1;
  const accountName = params.get('account') === '1' ? 'Ana Prueba' : null;
  const alerts = readNumber117(params, 'alerts');
  const late = readNumber117(params, 'late');
  const hasMedia = params.get('media') === '1';
  const variant118 = params.get('variant') === '118';

  const avatar: ImageSourcePropType | undefined =
    params.get('avatar') === '1'
      ? { uri: 'https://example.invalid/avatar.png' }
      : undefined;

  React.useEffect(() => {
    document.body.dataset.actions = '';
  }, []);

  const handleFrameOpen = React.useCallback(
    (target: WorkshopTarget117) => {
      appendAction117(target);
      if (!hold && isWorkshopTab117(target)) {
        setCurrent(target);
      }
    },
    [hold],
  );

  const handleMoreOpen = React.useCallback((target: MoreTarget117) => {
    appendAction117(target);
  }, []);

  return (
    <WorkshopFrame117
      current={current}
      onOpen={handleFrameOpen}
      night={night}
      reducedMotion={reducedMotion}
      textScale={textScale}
      accountName={accountName}
      avatar={avatar}
      alerts={alerts}
      late={late}
      variant118={variant118}
    >
      {current === 'more' ? (
        <More117
          transparentHost
          access={{
            admin: false,
            canEditCatalog: false,
            hasBin: true,
            pending: 0,
            accountName,
          }}
          night={night}
          textScale={textScale}
          installed="0.6.2"
          flower={hasMedia ? { uri: '/flower.svg' } : undefined}
          onOpen={handleMoreOpen}
        />
      ) : (
        <View testID={'lab-' + current} />
      )}
    </WorkshopFrame117>
  );
}
