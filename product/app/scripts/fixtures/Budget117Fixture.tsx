import { useCallback, useEffect, useRef, useState } from 'react';
import type { Sale117 } from '../../../shared/src/domain/budget117';
import { BudgetScreen117 } from '../../src/ui/BudgetScreen117';
import type { BudgetAction117, BudgetData117, BudgetOpen117 } from '../../src/ui/budgetPanel117';
import { QuoteHome117 as QuoteHomeScreen117 } from '../../src/ui/QuoteHomeScreen117';
import type { HomeOpen117 } from '../../src/ui/quoteHome117';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import { createHomeData117 } from './QuoteHome117Fixture';

function param117(name: string): string | null {
  if (typeof window === 'undefined') return null;
  const location = window.location;
  if (!location) return null;
  return new URLSearchParams(location.search).get(name);
}

function scale117(): number {
  const raw = param117('scale');
  if (raw === null) return 1;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 1;
  return Math.min(2, Math.max(1, value));
}

function factors117(): BudgetData117['factors'] {
  return [
    { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, isPromo: false },
    { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, isPromo: false },
  ];
}

function sales117(workshop: string): readonly Sale117[] {
  return [
    {
      workshop,
      acceptedAtMs: 1_700_000_000_000,
      cancelled: false,
      gift: false,
      options: [
        { accepted: true, modelId: 'b1', sizeId: 'g', priceCents: 2800 },
        { accepted: false, modelId: 'b1', sizeId: 'g', priceCents: 9900 },
      ],
    },
  ];
}

function budgetData117(state: 'filled' | 'empty', workshop: string, history: boolean): BudgetData117 {
  const home = createHomeData117({
    sessionKey: `lab:${workshop}`,
    dateLabel: 'Hoy',
    save: 'local',
    state,
  });
  return {
    ...home,
    workshop,
    factors: factors117(),
    sales: history ? sales117(workshop) : [],
  };
}

function writeActions117(actions: readonly BudgetAction117[]): void {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.dataset['actions'] = JSON.stringify(actions);
}

function noop117(): void {}

export function Budget117Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;

  const [night] = useState<boolean>(() => param117('night') === '1');
  const [scale] = useState<number>(scale117);
  const [history] = useState<boolean>(() => param117('history') === '1');
  const [data, setData] = useState<BudgetData117>(() =>
    budgetData117(
      param117('empty') === '1' ? 'empty' : 'filled',
      'W',
      param117('history') === '1',
    ),
  );
  const [mode, setMode] = useState<'home' | 'budget'>(() =>
    param117('direct') === '1' ? 'budget' : 'home',
  );
  const actionsRef = useRef<BudgetAction117[]>([]);

  const onHomeOpen = useCallback<HomeOpen117>((action) => {
    if (action.kind === 'budget') setMode('budget');
  }, []);

  const onBudgetOpen = useCallback<BudgetOpen117>((action) => {
    if (action.kind === 'back') {
      setMode('home');
      return;
    }
    const next = [...actionsRef.current, action];
    actionsRef.current = next;
    writeActions117(next);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLabSession = (): void => {
      actionsRef.current = [];
      writeActions117([]);
      setData(budgetData117('empty', 'Z', history));
    };
    window.addEventListener('lab-session', onLabSession);
    return () => window.removeEventListener('lab-session', onLabSession);
  }, [history]);

  return (
    <WorkshopFrame117
      current="home"
      night={night}
      textScale={scale}
      reducedMotion={true}
      accountName={null}
      alerts={0}
      late={0}
      onOpen={noop117}
    >
      {mode === 'budget' ? (
        <BudgetScreen117
          data={data}
          night={night}
          textScale={scale}
          onOpen={onBudgetOpen}
        />
      ) : (
        <QuoteHomeScreen117
          key={data.sessionKey}
          data={data}
          night={night}
          textScale={scale}
          onOpen={onHomeOpen}
        />
      )}
    </WorkshopFrame117>
  );
}
