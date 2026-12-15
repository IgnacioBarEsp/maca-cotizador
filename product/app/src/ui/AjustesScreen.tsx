import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DeviceScreen } from './DeviceScreen';
import { HelpScreen } from './HelpScreen';
import { BackBar, scalableSize, Screen, Tap, Title } from './kit';
import { BowRule } from './OrderKit';
import { PreferencesScreen } from './PreferencesScreen';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import type { SaveStatus } from './saveStatus';
import { useSavingSummary } from './useSavingSummary';
import { accountLine, pendingBadge, settingsRows, type SettingsPage } from './settingsRows';
import { SettingsScreen } from './SettingsScreen';
import { LARGE_TEXT, useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';

export function AjustesScreen({
  api,
  initialOpen = null,
  preparedPromo = null,
  onConsumePreparedPromo,
  onOpenQuote,
  onOpenPage,
  onOpenOrders,
  active = true,
  backLabel = 'Hoy',
  onBack,
  onDirtyChange,
}: {
  api: SessionApi;
  /** The brand bar's saving state; Ajustes words its own row from the same inputs (#174). */
  status?: SaveStatus;
  initialOpen?: SettingsPage | null;
  preparedPromo?: { key: string; name: string } | null;
  onConsumePreparedPromo?: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenPage?: (page: SettingsPage | null) => void;
  /** «Ver pedidos» after a delivery rule changed with orders waiting (P-11). */
  onOpenOrders?: () => void;
  active?: boolean;
  /** Ajustes se abre desde un icono (#416): su primera página regresa a donde estaba. */
  backLabel?: string;
  onBack?: () => void;
  /** Hay precios cambiados sin guardar. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [open, setOpen] = useState<SettingsPage | null>(initialOpen ?? (preparedPromo ? 'precios' : null));
  const [pricesDirty, setPricesDirty] = useState(false);
  // #352 (P-39): «Cómo sale el precio» from Ayuda opens Precios with its tutorial, without touching the mark.
  const [pricesTutorialReplay, setPricesTutorialReplay] = useState(false);
  const replayPrices = () => { setPricesTutorialReplay(true); selectPage('precios'); };
  const large = useTextScale() >= LARGE_TEXT;
  const saving = useSavingSummary(api);
  const selectPage = (page: SettingsPage | null) => {
    setOpen(page);
    onOpenPage?.(page === 'precios' || pricesDirty ? 'precios' : page);
  };
  const close = () => { api.setMessage(''); selectPage(null); };
  useEffect(() => {
    onOpenPage?.(open === 'precios' || pricesDirty ? 'precios' : open);
  }, [open, pricesDirty, onOpenPage]);
  useEffect(() => { onDirtyChange?.(pricesDirty); }, [pricesDirty, onDirtyChange]);
  useEffect(() => {
    if (preparedPromo) selectPage('precios');
  }, [preparedPromo?.key]);

  const keepMounted = open === 'precios' || pricesDirty;
  if (!keepMounted) {
    if (open === 'reglas') return <QuoteRulesScreen api={api} onDone={close} onOpenOrders={onOpenOrders} />;
    if (open === 'preferencias') return <PreferencesScreen api={api} active={active} onDone={close} />;
    if (open === 'cuenta' || open === 'guardado') return <DeviceScreen view={open} api={api} active={active} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} onOpenAccount={() => { api.setMessage(''); selectPage('cuenta'); }} />;
    if (open === 'ayuda') return <HelpScreen api={api} onDone={close} onReplayPrices={replayPrices} />;
  }

  // #174 (B-R2, P-25): the saving state has its own row, read on entering Ajustes; it takes the place of the old notice
  // above the rows, so nothing about saving points to «Cuenta» any more.
  const rows = settingsRows(api.catalog, api.quoteData, accountLine(api.account, Boolean(api.session?.linkedCode)), pendingBadge(api.account?.pending),
    { label: saving.label, tone: saving.tone });

  const menu = (
    <View style={styles.flex}>
      {onBack && <BackBar label={backLabel} onPress={onBack} />}
      <Screen>
        <View style={styles.header}>
          <Title>Ajustes</Title>
          <Text style={type.small}>Taller MACA</Text>
        </View>
        <BowRule />
        <View style={styles.divider}>
          {rows.map(({ page, title, detail, value, badge, inline, tone }, index) => (
            <View key={page} style={index > 0 ? styles.divider : undefined}>
              <Tap wide instant style={[styles.row, large && page === 'precios' && styles.rowLarge]} accessibilityLabel={[title, badge, detail, value, page === 'precios' && value && 'sobre tu costo'].filter(Boolean).join('. ')}
                onPress={() => { api.setMessage(''); selectPage(page); }}>
                <View style={large && page === 'precios' ? undefined : styles.copy}>
                  {/* B-R2: the value sits beside the title and goes under it at 200 %, so no word breaks. */}
                  <View style={[styles.titleLine, inline && styles.inlineLine, inline && large && styles.inlineLarge]}>
                    <View style={styles.titleLine}>
                      <Text style={[styles.heading, styles.title]}>{title}</Text>
                      {badge && <Text style={styles.badge}>{badge}</Text>}
                    </View>
                    {inline && value ? <Text style={[styles.small, styles.inlineValue, large && styles.inlineValueLarge, tone === 'warn' && styles.warn]}>{value}</Text> : null}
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
      : open === 'cuenta' || open === 'guardado' ? <DeviceScreen view={open} api={api} active={active} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} onOpenAccount={() => { api.setMessage(''); selectPage('cuenta'); }} />
      : open === 'ayuda' ? <HelpScreen api={api} onDone={close} onReplayPrices={replayPrices} />
      : menu;
    return (
      <View style={styles.flex}>
        <View
          style={[styles.flex, open !== 'precios' && styles.hidden]}
          aria-hidden={open !== 'precios'}
          importantForAccessibility={open === 'precios' ? 'auto' : 'no-hide-descendants'}
        >
          <SettingsScreen api={api} active={active && open === 'precios'} onDone={close} onDirtyChange={setPricesDirty}
            preparedPromo={preparedPromo} onConsumePreparedPromo={onConsumePreparedPromo}
            tutorialReplay={pricesTutorialReplay} onTutorialEnd={() => setPricesTutorialReplay(false)} />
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
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // With large text the price goes under the name, so no word or figure breaks.
  rowLarge: { flexDirection: 'column', alignItems: 'stretch' },
  copy: { flex: 1, gap: 2 },
  pricingValue: { alignItems: 'flex-end', maxWidth: '36%' },
  heading: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight) },
  // NUBE-174D: at 200 % a long title («Reglas de tus cotizaciones») wraps inside the row instead of running off the right.
  title: { flexShrink: 1, minWidth: 0 },
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  titleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, flexShrink: 1, minWidth: 0 },
  // P-21: requests waiting for an administrator, as a word in gold beside the title (no pill, rule 3).
  badge: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), color: color.goldText },
  inlineLine: { flex: 1, justifyContent: 'space-between', alignItems: 'baseline' },
  inlineLarge: { flexDirection: 'column', alignItems: 'flex-start', gap: 2 },
  inlineValue: { flexShrink: 1, textAlign: 'right' },
  inlineValueLarge: { textAlign: 'left' },
  warn: { color: color.danger },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
