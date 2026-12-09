// Bouquet card of the «Desde un ramo» picker in Cotizar, kept exactly as on main (#120 review R-11): Catálogo B draws
// its own photo card in CatalogScreen, so redesigning the catalog grid never changes this picker.
import { StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../catalog/format';
import type { ModelRecord } from '../catalog/repository';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { Photo, Tag, Tap, useGridWidth } from './kit';
import { color, radius, shadow, space, type } from './theme';
import { useImage } from './useImage';

export function RamoCard({ api, model, price, detail, onPress }: { api: SessionApi; model: ModelRecord; price: number | null; detail: string; onPress: () => void }) {
  const uri = useImage(api, model.photoKey);
  // A bouquet stands taller than it is wide: the photo keeps a 5:4 portrait at any column width.
  const width = useGridWidth();
  return (
    <Tap onPress={() => { playSound('petalo'); onPress(); }} accessibilityLabel={`${model.name}${price !== null ? `, ${formatMoney(price)}` : ''}`} style={styles.card}>
      <Photo uri={uri} fallback={bouquetFor(model.id)} height={width > 0 ? Math.round(width * 1.1) : 150} style={styles.cardPhoto} />
      <View style={styles.cardText}>
        <Text style={styles.cardName} numberOfLines={2}>{model.name}</Text>
        {detail !== '' && <Text style={type.small} numberOfLines={1}>{detail}</Text>}
        {price !== null ? <Text style={type.price}>{formatMoney(price)}</Text> : <Tag tone="gold">Revisa la receta</Tag>}
        {!model.active && <Tag tone="neutral">No se ofrece</Tag>}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, overflow: 'hidden', ...shadow },
  cardPhoto: { borderRadius: 0 },
  cardText: { padding: space.md, gap: 3 },
  cardName: { ...type.heading, fontSize: 16.5, lineHeight: 21 },
});
