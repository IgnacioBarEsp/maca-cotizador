import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DeviceScreen } from './DeviceScreen';
import { HelpScreen } from './HelpScreen';
import { Notice, Screen, Tap, Title } from './kit';
import { GoldDrawing } from './OrderKit';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import type { SaveStatus } from './saveStatus';
import { settingsRows, type SettingsPage } from './settingsRows';
import { SettingsScreen } from './SettingsScreen';
import { color, space, TARGET, type } from './theme';

export function SettingsRibbon() {
  return <View style={styles.ribbon} aria-hidden>
    <View style={styles.ribbonLine} />
    <GoldDrawing kind="bow" size={28} />
    <View style={styles.ribbonLine} />
  </View>;
}

export function AjustesScreen({ api, header, status, initialOpen = null, onOpenQuote }: {
  api: SessionApi; header: ReactNode; status: SaveStatus; initialOpen?: SettingsPage | null; onOpenQuote: (quote: QuoteRecord) => void;
}) {
  const [open, setOpen] = useState<SettingsPage | null>(initialOpen);
  const close = () => { api.setMessage(''); setOpen(null); };
  if (open === 'precios') return <SettingsScreen api={api} onDone={close} />;
  if (open === 'reglas') return <QuoteRulesScreen api={api} onDone={close} />;
  if (open === 'cuenta') return <DeviceScreen api={api} onDone={close} onOpenQuote={onOpenQuote} />;
  if (open === 'ayuda') return <HelpScreen api={api} onDone={close} />;

  const pending = api.failed.length + api.conflicts.length;
  const rows = settingsRows(api.catalog, api.quoteData, `Vibración sí · avisos ${api.remindersEnabled ? 'sí' : 'no'} · movimiento del teléfono`, status.label);
  return (
    <View style={styles.flex}>
      {header}
      <Screen>
        <Title>Ajustes</Title>
        {pending > 0 && <Notice tone="warn">{pending === 1 ? 'Hay un aviso por revisar' : `Hay ${pending} avisos por revisar`} en «Tu cuenta y este teléfono».</Notice>}
        <SettingsRibbon />
        <View>
          {rows.map(({ page, title, detail, value }, index) => (
            <View key={page} style={index > 0 ? styles.divider : undefined}>
              <Tap wide instant style={styles.row} accessibilityLabel={[title, detail, value].filter(Boolean).join('. ')}
                onPress={() => { api.setMessage(''); setOpen(page); }} disabled={page === 'preferencias'}>
                <View style={styles.copy}>
                  <Text style={type.heading}>{title}</Text>
                  {detail && <Text style={type.small}>{detail}</Text>}
                </View>
                {value ? <Text style={type.heading}>{value}</Text> : <Icon name="chevron" size={14} tint={color.muted} />}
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
  ribbon: { alignItems: 'center', flexDirection: 'row', gap: space.xs },
  ribbonLine: { flex: 1, height: 1, backgroundColor: color.gold },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  copy: { flex: 1, gap: 2 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.lineOnCream },
});
