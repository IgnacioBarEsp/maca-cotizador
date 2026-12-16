// Paso 1 de «Venta en tienda» (#416): qué ramo se lleva. La misma cuadrícula de «Elige un ramo», sin presupuesto.
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ModelRecord } from '../catalog/repository';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './back';
import { catalogColumns } from './CatalogScreen';
import { BouquetGrid } from './kit';
import { BouquetCell, bouquetChoices } from './PickBouquetScreen';
import { Notice } from './system/Notice';
import { SystemSearch } from './system/SearchField';
import { useSystem } from './system/SystemProvider';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { useTextScale } from './textScale';

export function SalePickScreen({ api, backLabel, onBack, onPick }: {
  api: SessionApi; backLabel: string; onBack: () => void; onPick: (model: ModelRecord) => void;
}) {
  const { c, t } = useSystem();
  const scale = useTextScale();
  const [query, setQuery] = useState('');
  useBack(onBack, api.phase === 'lista');
  // Sin una lectura del catálogo no se inventa la lista; la barra y el regreso siguen a la vista (P-14, §5 de 08).
  if (!api.catalog) return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>¿Qué ramo se lleva?</Text>
        <Notice tone="ocre" text="Los ramos se ven al volver a leer tu Catálogo." />
      </ScrollView>
    </View>
  );
  const { cards } = bouquetChoices(api, query, null);
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>¿Qué ramo se lleva?</Text>
        <SystemSearch value={query} onChangeText={setQuery} placeholder="Buscar ramo" />
        {api.lockNote ? <Notice tone="ocre" text={api.lockNote} /> : null}
        {api.message ? <Notice tone="terracota" text={api.message} /> : null}
        {cards.length > 0 ? (
          <BouquetGrid columnsFor={(width) => catalogColumns(width, scale)}>
            {cards.map(({ key, model, title, price }) => (
              <BouquetCell key={key} api={api} model={model} title={title} price={price} onPress={() => { playSound('petalo'); onPick(model); }} />
            ))}
          </BouquetGrid>
        ) : (
          <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.meta }]}>
            {query.trim() ? `No encontré «${query.trim()}».` : 'Aún no hay ramos. Agrégalos en tu Catálogo con su receta y aquí sale su precio.'}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
});
