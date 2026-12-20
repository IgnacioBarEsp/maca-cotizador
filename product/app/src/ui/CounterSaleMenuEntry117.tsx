import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import type { CatalogDeps } from '../catalog/repository';
import {
  canSellCounterQuote117,
  counterQuoteSaleInfo117,
  type CounterSale117Info,
} from '../order/counterQuote117';
import { COUNTER_SALE_117_ACTIONS, COUNTER_SALE_117_LABELS, counterSale117EntryEnabled } from './counterSale117Contract';
import { counterSale117EligibilityMessage } from './useCounterSale117';

export type CounterSaleMenuEntry117Props = {
  port: { deps: CatalogDeps };
  quoteId: string;
  permission?: boolean | (() => boolean);
  expectedRevision?: number;
  refreshKey?: string | number;
  disabled?: boolean;
  night?: boolean;
  textScale?: number;
  onOpen: (info: CounterSale117Info) => void;
  /** #624 · Borrador propio aún sin escribir: la fila se ofrece y el escritorio guarda antes de abrir P-129. */
  pending?: boolean;
  onOpenPending?: () => void;
};

export function useCounterSale117Eligibility(props: CounterSaleMenuEntry117Props) {
  const { port, quoteId, refreshKey, expectedRevision } = props;
  const deps = port.deps;
  const permission = typeof props.permission === 'function' ? props.permission() !== false : props.permission !== false;
  const permissionRef = useRef(permission);
  permissionRef.current = permission;
  const [info, setInfo] = useState<CounterSale117Info | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const enabled = counterSale117EntryEnabled();
  const baseRef = useRef<{ deps: CatalogDeps; quoteId: string; expectedRevision: number | undefined } | null>(null);

  useEffect(() => {
    let alive = true;
    if (!enabled) {
      baseRef.current = null;
      setLoading(false);
      setError(null);
      setInfo(null);
      return;
    }
    const sameBase = baseRef.current !== null
      && baseRef.current.deps === deps
      && baseRef.current.quoteId === quoteId
      && baseRef.current.expectedRevision === expectedRevision;
    baseRef.current = { deps, quoteId, expectedRevision };
    if (!sameBase) {
      setLoading(true);
      setError(null);
      setInfo(null);
    } else {
      setError(null);
    }
    void (async () => {
      try {
        const next = await counterQuoteSaleInfo117(deps, quoteId, {
          permission: permissionRef.current,
          ...(expectedRevision !== undefined ? { expectedRevision } : {}),
        });
        if (!alive) return;
        setInfo(canSellCounterQuote117(next) ? next : null);
      } catch (cause) {
        if (!alive) return;
        setInfo(null);
        setError(cause instanceof Error && cause.message.trim() ? cause.message : counterSale117EligibilityMessage(null));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [deps, enabled, expectedRevision, permission, quoteId, refreshKey]);

  return {
    info,
    loading,
    error,
    eligible: info !== null && canSellCounterQuote117(info),
  };
}

/** Entrada real de P-129 en el menú de la cotización: solo se muestra si el borrador v1.17 es elegible. */
export function CounterSaleMenuEntry117(props: CounterSaleMenuEntry117Props) {
  const enabled = counterSale117EntryEnabled();
  const { info, loading, eligible } = useCounterSale117Eligibility(props);
  const permission = typeof props.permission === 'function' ? props.permission() !== false : props.permission !== false;
  const pending = props.pending === true && props.onOpenPending !== undefined && permission;
  if (!enabled || (!pending && (loading || !eligible || info === null))) return null;
  const scale = Math.min(2, Math.max(1, Number.isFinite(props.textScale) ? props.textScale ?? 1 : 1));
  const disabled = props.disabled === true;
  const ink = props.night ? '#FFF9EF' : '#153253';
  return (
    <Pressable
      testID="counter-sale-117-menu-entry"
      accessibilityRole="button"
      accessibilityLabel={COUNTER_SALE_117_LABELS.menuEntry}
      accessibilityHint="Abre la hoja de venta en mostrador con el total del borrador."
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (pending) props.onOpenPending?.();
        else if (info !== null) props.onOpen(info);
      }}
      style={({ pressed }) => [
        styles.entry,
        {
          borderColor: ink,
          backgroundColor: props.night ? '#243447' : '#FFFFFF',
          opacity: disabled ? 0.5 : pressed ? 0.78 : 1,
        },
      ]}
    >
      <Text
        allowFontScaling={Platform.OS !== 'web'}
        style={{
          color: ink,
          fontSize: 15 * scale,
          lineHeight: 20 * scale,
          fontWeight: '600',
          textAlign: 'left',
          flexShrink: 1,
        }}
      >
        {COUNTER_SALE_117_LABELS.menuEntry}
      </Text>
    </Pressable>
  );
}

export const COUNTER_SALE_117_MENU_ENTRY_ACTION = COUNTER_SALE_117_ACTIONS.open;

const styles = StyleSheet.create({
  entry: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
  },
});
