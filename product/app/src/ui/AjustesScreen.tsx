// Ajustes (#416, 5.2): un renglón por tema, como los ajustes del teléfono. El guardado solo aparece, arriba, cuando hay algo
// que resolver; si todo está bien no dice nada (su detalle vive en Cuenta).
import { View } from 'react-native';
import { localDate } from '../../../shared/src/domain/quote';
import type { SessionApi } from '../shell/useSession';
import { deliverySummary, rulesOf } from './deliveryRules';
import { priceNamesLine } from './priceNames';
import { baseFirst } from './pricingPreview';
import { SettingsPage } from './SettingsPage';
import { accountLine, noticesLine, settingsRows, type SettingsPage as Page } from './settingsRows';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSavingSummary } from './useSavingSummary';

export interface AjustesScreenProps {
  api: SessionApi;
  backLabel: string;
  onBack: () => void;
  onOpen: (page: Page | 'Guardado') => void;
}

export function AjustesScreen({ api, backLabel, onBack, onOpen }: AjustesScreenProps) {
  const saving = useSavingSummary(api);
  const rows = settingsRows({
    prices: priceNamesLine([...(api.catalog?.pricing.prices ?? [])].sort(baseFirst)),
    book: api.quoteData,
    delivery: deliverySummary(rulesOf(api.orderData), localDate(new Date())),
    notices: noticesLine({
      orders: api.remindersAvailable && api.preferences.reminders,
      dates: api.specialDatesSupported && api.specialDates.enabled,
    }),
    account: accountLine(api.account, Boolean(api.session?.linkedCode)),
    pending: api.account?.pending,
  });
  return (
    <SettingsPage title="Ajustes" backLabel={backLabel} onBack={onBack}>
      {saving.tone === 'warn' ? <Notice tone="terracota" text={saving.label} action={{ label: 'Revisar', accessibilityLabel: `Revisar: ${saving.label}`, onPress: () => onOpen('Guardado') }} /> : null}
      <View>
        {rows.map(({ page, ...row }) => <ListRow key={page} {...row} onPress={() => onOpen(page)} />)}
      </View>
    </SettingsPage>
  );
}
