// «Tu catálogo»: bouquets with their photo and price at 100 %, and flowers and supplies grouped as the florist thinks
// of them (deck slide 4). Opening an item goes to its own screen; the brand bar only shows on the catalog itself.
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord, ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor } from './art';
import { CatalogMenu } from './CatalogMenu';
import { ImportScreen } from './ImportScreen';
import { InsumoScreen } from './InsumoScreen';
import { Body, BouquetGrid, Empty, ListItem, Notice, Photo, Screen, SearchBox, Segmented, Tag, Tap, Toggle, useGridWidth } from './kit';
import { KIND_GROUPS, basePriceOf, describeInsumo, recipeSummary } from './labels';
import { RamoScreen } from './RamoScreen';
import { color, radius, shadow, space, type } from './theme';
import { useImage } from './useImage';

type Tab = 'ramos' | 'insumos';
type View_ = null | { kind: 'ramo'; model: ModelRecord | null } | { kind: 'insumo'; material: MaterialRecord | null } | { kind: 'importar' };

export function CatalogScreen({ api, header, onQuote, onGuardChange }: {
  api: SessionApi; header: ReactNode; onQuote: (model: ModelRecord) => void; onGuardChange?: (guard: null | (() => boolean)) => void;
}) {
  const [tab, setTab] = useState<Tab>('ramos');
  const [open, setOpen] = useState<View_>(null);
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [notice, setNotice] = useState('');
  const catalog = api.catalog;
  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);
  if (!catalog) return null;

  const finish = (text: string) => {
    setNotice(text);
    setOpen(null);
  };
  if (open?.kind === 'ramo') return <RamoScreen api={api} model={open.model} onDone={finish} onQuote={onQuote} onGuardChange={onGuardChange} />;
  if (open?.kind === 'insumo') return <InsumoScreen api={api} material={open.material} onDone={finish} />;
  if (open?.kind === 'importar') return <ImportScreen api={api} onDone={finish} />;

  const ramos = searchMaterials(models.filter((model) => showHidden || model.active).map((model) => ({ ...model, synonyms: [] })), query)
    .map((entry) => models.find((model) => model.id === entry.id))
    .filter((model): model is ModelRecord => model !== undefined);
  const insumos = searchMaterials(materials.filter((material) => showHidden || material.active), query);
  const insumoIds = new Set(insumos.map((material) => material.id));

  return (
    <View style={styles.flex}>
      {header}
      <Screen>
        <CatalogMenu addLabel={tab === 'ramos' ? 'Agregar un ramo' : 'Agregar flor o insumo'}
          active={api.phase === 'lista'}
          onAdd={() => { setNotice(''); setOpen(tab === 'ramos' ? { kind: 'ramo', model: null } : { kind: 'insumo', material: null }); }}
          onImport={() => { setNotice(''); setOpen({ kind: 'importar' }); }} />
        {notice !== '' && <Notice tone="ok">{notice}</Notice>}
        <Segmented options={['ramos', 'insumos'] as const} value={tab} onChange={(value) => { setTab(value); setNotice(''); }} names={{ ramos: 'Ramos', insumos: 'Flores e insumos' }} />
        <SearchBox value={query} onChangeText={setQuery} placeholder={tab === 'ramos' ? 'Busca un ramo' : 'Busca una flor o un insumo'} />

        {tab === 'ramos' && (
          materials.length === 0 ? (
            <Empty title="Primero, tus flores e insumos">
              <Body muted center>Un ramo se arma con lo que tienes en «Flores e insumos». Puedes traer tu lista con «Cargar desde Excel».</Body>
            </Empty>
          ) : models.length === 0 ? (
            <Empty title="Aún no hay ramos" art="rose">
              <Body muted center>Agrega tu primer ramo con su foto y lo que lleva; después cotizarlo toma unos toques.</Body>
            </Empty>
          ) : ramos.length === 0 ? (
            <Empty title="No lo encontré" art={null}>
              <Body muted center>Ningún ramo coincide con «{query}».</Body>
            </Empty>
          ) : (
            <BouquetGrid>
              {ramos.map((model) => (
                <RamoCard key={model.id} api={api} model={model} price={basePriceOf(model, materials, catalog.factors)} detail={recipeSummary(model, materials)} onPress={() => { setNotice(''); setOpen({ kind: 'ramo', model }); }} />
              ))}
            </BouquetGrid>
          )
        )}

        {tab === 'insumos' && (
          materials.length === 0 ? (
            <Empty title="Tu catálogo está vacío" art="cream">
              <Body muted center>Agrega las flores e insumos que usas en tus ramos o trae tu lista con «Cargar desde Excel».</Body>
            </Empty>
          ) : insumos.length === 0 ? (
            <Empty title="No lo encontré" art={null}>
              <Body muted center>Nada coincide con «{query}».</Body>
            </Empty>
          ) : (
            KIND_GROUPS.map((group) => {
              const items = materials.filter((material) => insumoIds.has(material.id) && (group.kinds as string[]).includes(material.kind));
              if (items.length === 0) return null;
              return (
                <View key={group.title} style={styles.group}>
                  <Text style={type.label}>{group.title}</Text>
                  {items.map((material) => (
                    <ListItem key={material.id} title={material.name} detail={describeInsumo(material)} badge={material.active ? undefined : 'no disponible'} onPress={() => { setNotice(''); setOpen({ kind: 'insumo', material }); }} />
                  ))}
                </View>
              );
            })
          )
        )}
        <Toggle label="Mostrar lo que no está disponible" value={showHidden} onChange={setShowHidden} />
      </Screen>
    </View>
  );
}

export function RamoCard({ api, model, price, detail, onPress }: { api: SessionApi; model: ModelRecord; price: number | null; detail: string; onPress: () => void }) {
  const uri = useImage(api, model.photoKey);
  // A bouquet stands taller than it is wide: the photo keeps a 5:4 portrait at any column width.
  const width = useGridWidth();
  return (
    <Tap onPress={onPress} accessibilityLabel={`${model.name}${price !== null ? `, ${formatMoney(price)}` : ''}`} style={styles.card}>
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
  flex: { flex: 1, backgroundColor: color.cream },
  card: { backgroundColor: color.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, overflow: 'hidden', ...shadow },
  cardPhoto: { borderRadius: 0 },
  cardText: { padding: space.md, gap: 3 },
  cardName: { ...type.heading, fontSize: 16.5, lineHeight: 21 },
  group: { gap: space.sm },
});
