import { useCallback, useEffect } from 'react';
import type { ComponentProps } from 'react';

import { More117 } from '../../src/ui/More117';

type MoreProps = ComponentProps<typeof More117>;
type MoreTarget = Parameters<MoreProps['onOpen']>[0];

export function More117Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;

  const params = new URLSearchParams(window.location.search);

  const night = params.get('night') === '1';
  const textScale = params.get('scale') === '2' ? 2 : 1;
  const flower: MoreProps['flower'] =
    params.get('media') === '1' ? { uri: '/flower.svg' } : undefined;

  const pendingParam = params.get('pending');
  const parsedPending =
    pendingParam === null || pendingParam.trim() === '' ? 0 : Number(pendingParam);
  const pending = Number.isFinite(parsedPending) ? parsedPending : 0;

  const access: MoreProps['access'] = {
    admin: params.get('admin') === '1',
    hasBin: params.get('bin') !== '0',
    canEditCatalog: params.get('limited') !== '1',
    pending,
    accountName: params.get('account') === '1' ? 'Ana Prueba' : null,
  };

  useEffect(() => {
    document.body.dataset.actions = '';
  }, []);

  const handleOpen = useCallback((target: MoreTarget): void => {
    const current = document.body.dataset.actions ?? '';
    const next = String(target);
    document.body.dataset.actions = current === '' ? next : `${current},${next}`;
  }, []);

  return (
    <More117
      access={access}
      night={night}
      installed="0.6.2"
      textScale={textScale}
      flower={flower}
      onOpen={handleOpen}
    />
  );
}
