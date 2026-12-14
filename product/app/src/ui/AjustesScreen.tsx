import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DeviceScreen } from './DeviceScreen';
import { failedGroups } from './deviceNotices';
import { HelpScreen } from './HelpScreen';
import { ActionRow, ActionRows, Notice, scalableSize, Screen, Tap, Title } from './kit';
import { BowRule } from './OrderKit';
import { PreferencesScreen } from './PreferencesScreen';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import type { SaveStatus } from './saveStatus';
import { accountLine, pendingBadge, settingsRows, type SettingsPage } from './settingsRows';
import { SettingsScreen } from './SettingsScreen';
import { LARGE_TEXT, useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';

export function AjustesScreen({
  api,
  status,
  initialOpen = null,
  preparedPromo = null,
  onConsumePreparedPromo,
  onOpenQuote,
  onOpenPage,
  onOpenOrders,
  active = true,
}: {
  api: SessionApi;
  status: SaveStatus;
  initialOpen?: SettingsPage | null;
  preparedPromo?: { key: string; name: string } | null;
  onConsumePreparedPromo?: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenPage?: (page: SettingsPage | null) => void;
  /** «Ver pedidos» after a delivery rule changed with orders waiting (P-11). */
  onOpenOrders?: () => void;
  active?: boolean;
}) {
  const [open, setOpen] = useState<SettingsPage | null>(initialOpen ?? (preparedPromo ? 'precios' : null));
  const [pricesDirty, setPricesDirty] = useState(false);
  const large = useTextScale() >= LARGE_TEXT;
  const selectPage = (page: SettingsPage | null) => {
    setOpen(page);
    onOpenPage?.(page === 'precios' || pricesDirty ? 'precios' : page);
  };
  const close = () => { api.setMessage(''); selectPage(null); };
  useEffect(() => {
    onOpenPage?.(open === 'precios' || pricesDirty ? 'precios' : open);
  }, [open, pricesDirty, onOpenPage]);
  useEffect(() => {
    if (preparedPromo) selectPage('precios');
  }, [preparedPromo?.key]);

  const keepMounted = open === 'precios' || pricesDirty;
  if (!keepMounted) {
    if (open === 'reglas') return <QuoteRulesScreen api={api} onDone={close} onOpenOrders={onOpenOrders} />;
    if (open === 'preferencias') return <PreferencesScreen api={api} active={active} onDone={close} />;
    if (open === 'cuenta') return <DeviceScreen api={api} active={active} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} />;
    if (open === 'ayuda') return <HelpScreen api={api} onDone={close} />;
  }

  const pending = failedGroups(api.failed).length + api.conflicts.length;
  const rows = settingsRows(api.catalog, api.quoteData,
    accountLine(api.account, Boolean(api.session?.linkedCode), status.label), pendingBadge(api.account?.pending));
  const topNotice = pending > 0
    ? `${pending === 1 ? 'Hay un aviso por revisar' : `Hay ${pending} avisos por revisar`} en «Cuenta».`
    : status.needsAction
      ? 'Hay un aviso en «Cuenta».'
      : '';

  const menu = (
    <View style={styles.flex}>
      <Screen>
        <View style={styles.header}>
          <Title>Ajustes</Title>
          <Text style={type.small}>Taller MACA</Text>
        </View>
        {topNotice !== '' && (
          <View style={styles.noticeBlock}>
            <Notice>{topNotice}</Notice>
            <ActionRows>
              <ActionRow label="Abrir Cuenta" onPress={() => { api.setMessage(''); selectPage('cuenta'); }} />
            </ActionRows>
          </View>
        )}
        <BowRule />
        <View style={styles.divider}>
          {rows.map(({ page, title, detail, value, badge }, index) => (
            <View key={page} style={index > 0 ? styles.divider : undefined}>
              <Tap wide instant style={[styles.row, large && page === 'precios' && styles.rowLarge]} accessibilityLabel={[title, badge, detail, value, page === 'precios' && value && 'sobre tu costo'].filter(Boolean).join('. ')}
                onPress={() => { api.setMessage(''); selectPage(page); }}>
                <View style={large && page === 'precios' ? undefined : styles.copy}>
                  <View style={styles.titleLine}>
                    <Text style={styles.heading}>{title}</Text>
                    {badge && <Text style={styles.badge}>{badge}</Text>}
                  </View>
                  {detail && <Text style={styles.small}>{detail}</Text>}
                </View>
                {value && page === 'precios' ? <View style={large ? undefined : styles.pricingValue}>
                  <Text style={styles.heading}>{value}</Text><Text style={styles.small}>sobre tu costo</Text>
                </View> : <Icon name="chevron" size={14} tint={color.muted} />}
              </Tap>
            </View>
          ))}
        </View>
      </Screen>
    </View>
  );

  if (keepMounted) {
    const sub = open === 'reglas' ? <QuoteRulesScreen api={api} onDone={close} onOpenOrders={onOpenOrders} />
      : open === 'preferencias' ? <PreferencesScreen api={api} active={active} onDone={close} />
      : open === 'cuenta' ? <DeviceScreen api={api} active={active} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} />
      : open === 'ayuda' ? <HelpScreen api={api} onDone={close} />
      : menu;
    return (
      <View style={styles.flex}>
        <View
          style={[styles.flex, open !== 'precios' && styles.hidden]}
          aria-hidden={open !== 'precios'}
          importantForAccessibility={open === 'precios' ? 'auto' : 'no-hide-descendants'}
        >
          <SettingsScreen api={api} active={active && open === 'precios'} onDone={close} onDirtyChange={setPricesDirty}
            preparedPromo={preparedPromo} onConsumePreparedPromo={onConsumePreparedPromo} />
        </View>
        {open !== 'precios' && <View style={styles.flex}>{sub}</View>}
      </View>
    );
  }

  return menu;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  hidden: { display: 'none' },
  noticeBlock: { gap: space.sm },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // With large text the price goes under the name, so no word or figure breaks.
  rowLarge: { flexDirection: 'column', alignItems: 'stretch' },
  copy: { flex: 1, gap: 2 },
  pricingValue: { alignItems: 'flex-end', maxWidth: '36%' },
  heading: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight) },
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  titleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  // P-21: requests waiting for an administrator, as a word in gold beside the title (no pill, rule 3).
  badge: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), color: color.goldText },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
