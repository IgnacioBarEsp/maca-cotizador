import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DeviceScreen } from './DeviceScreen';
import { HelpScreen } from './HelpScreen';
import { Notice, Screen, Tap, Title } from './kit';
import { BowRule } from './OrderKit';
import { PreferencesScreen } from './PreferencesScreen';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import type { SaveStatus } from './saveStatus';
import { preferenceSummary, settingsRows, type SettingsPage } from './settingsRows';
import { SettingsScreen } from './SettingsScreen';
import { color, space, TARGET, type } from './theme';

export function AjustesScreen({ api, status, initialOpen = null, onOpenQuote, onOpenPage, active = true }: {
  api: SessionApi; status: SaveStatus; initialOpen?: SettingsPage | null; onOpenQuote: (quote: QuoteRecord) => void;
  onOpenPage?: (page: SettingsPage | null) => void; active?: boolean;
}) {
  const [open, setOpen] = useState<SettingsPage | null>(initialOpen);
  const selectPage = (page: SettingsPage | null) => { setOpen(page); onOpenPage?.(page); };
  const close = () => { api.setMessage(''); selectPage(null); };
  if (open === 'precios') return <SettingsScreen api={api} active={active} onDone={close} />;
  if (open === 'reglas') return <QuoteRulesScreen api={api} onDone={close} />;
  if (open === 'preferencias') return <PreferencesScreen api={api} onDone={close} />;
  if (open === 'cuenta') return <DeviceScreen api={api} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} />;
  if (open === 'ayuda') return <HelpScreen api={api} onDone={close} />;

  const pending = api.failed.length + api.conflicts.length;
  const rows = settingsRows(api.catalog, api.quoteData,
    preferenceSummary(api.preferences, api.remindersAvailable && api.reminderStatus === 'ready'), status.label);
  return (
    <View style={styles.flex}>
      <Screen>
        <View style={styles.header}>
          <Title>Ajustes</Title>
          <Text style={type.small}>Taller MACA</Text>
        </View>
        {pending > 0 && <Notice>{pending === 1 ? 'Hay un aviso por revisar' : `Hay ${pending} avisos por revisar`} en «Tu cuenta y este teléfono».</Notice>}
        <BowRule />
        <View>
          {rows.map(({ page, title, detail, value }, index) => (
            <View key={page} style={index > 0 ? styles.divider : undefined}>
              <Tap wide instant style={styles.row} accessibilityLabel={[title, detail, value, page === 'precios' && value && 'tu ganancia'].filter(Boolean).join('. ')}
                onPress={() => { api.setMessage(''); selectPage(page); }}>
                <View style={styles.copy}>
                  <Text style={type.heading}>{title}</Text>
                  {detail && <Text style={page === 'preferencias' ? styles.preferenceDetail : type.small}>{detail}</Text>}
                </View>
                {value && page === 'precios' ? <View style={styles.pricingValue}>
                  <Text style={type.heading}>{value}</Text><Text style={type.small}>tu ganancia</Text>
                </View> : <Icon name="chevron" size={14} tint={color.muted} />}
              </Tap>
            </View>
          ))}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  copy: { flex: 1, gap: 2 },
  pricingValue: { alignItems: 'flex-end', maxWidth: '36%' },
  preferenceDetail: { ...type.small, fontSize: 12, lineHeight: 18 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
