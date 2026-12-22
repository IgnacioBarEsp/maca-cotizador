import * as React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { HomeGlyph117 } from './HomeGlyph117';
import { useGestosCatalogoCotizar118, type MetaCatalogoInicio118 } from './gestosInicio118';
import { homeLayout117, safeHomePhoto117, type HomeData117, type HomeLook117, type HomeOpen117 } from './quoteHome117';

type CardMeta117 = { id: string; sizeId: string | null; label?: string; minimumCents: number | null; review: boolean };
type BouquetItem117 = HomeData117['bouquets'][number];
const cardKey117 = (id: string, sizeId: string | null): string => JSON.stringify([id, sizeId]);
const ALLOW_SCALE117 = Platform.OS !== 'web';
const font117 = (look: HomeLook117, family: string): string | undefined => look.fonts ? family : undefined;
const metric117 = (look: HomeLook117, base: number): number => Platform.OS === 'web' ? base * look.scale : base;
const palette117 = (look: HomeLook117) => ({
  ink: look.night ? '#f2e6d2' : '#183551', muted: look.night ? '#c1cfce' : '#516173', gold: look.night ? '#efc17b' : '#895d22',
  hairline: look.night ? '#556976' : '#dcd6c9', heart: look.night ? '#ffbda7' : '#993f2e', circle: look.night ? '#183551' : '#ffffff', placeholder: look.night ? '#183551' : '#efe7d6',
});
const LOTUS_PATH117 = 'M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52';
const ARCH117: ViewStyle = Platform.OS === 'web' ? ({ borderTopLeftRadius: '48% 54%', borderTopRightRadius: '48% 54%', borderBottomLeftRadius: 6, borderBottomRightRadius: 6 } as unknown as ViewStyle) : { borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 };
const money117 = (cents: number): string => `$${(cents / 100).toLocaleString('es-MX', { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 })}`;
const preventDefault117 = (event: unknown): void => { if (typeof event === 'object' && event !== null && 'preventDefault' in event && typeof event.preventDefault === 'function') event.preventDefault(); };

function isShiftF10(event: unknown): boolean {
  if (typeof event !== 'object' || event === null) return false;
  let key: unknown; let shift: unknown;
  if ('key' in event) key = event.key; if ('shiftKey' in event) shift = event.shiftKey;
  if ('nativeEvent' in event) {
    const native = event.nativeEvent;
    if (typeof native === 'object' && native !== null) {
      if (key === undefined && 'key' in native) key = native.key;
      if (shift === undefined && 'shiftKey' in native) shift = native.shiftKey;
    }
  }
  return key === 'F10' && shift === true;
}

function useFocus117(): [boolean, { onFocus: () => void; onBlur: () => void }] {
  const [focused, setFocused] = React.useState(false);
  return [focused, { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }];
}

function Link117({ look, label, onPress, testID }: { look: HomeLook117; label: string; onPress: () => void; testID?: string }): React.ReactElement {
  const [focused, focusProps] = useFocus117(); const c = palette117(look);
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} {...focusProps}
      style={({ pressed }) => [styles.linkButton, { borderColor: focused ? c.gold : 'transparent', opacity: pressed ? 0.72 : 1 }]}>
      <Text allowFontScaling={ALLOW_SCALE117} style={[styles.linkText, { color: look.night ? '#c9dfec' : c.gold, fontFamily: font117(look, 'Jakarta600'), fontSize: metric117(look, 15.2), lineHeight: metric117(look, 22.8) }]}>{label}</Text>
    </Pressable>
  );
}

function CardView117({ look, bouquet, card, index, width, phone, photo, options, onOpen, gestureKey }: {
  look: HomeLook117; bouquet: BouquetItem117; card: CardMeta117; index: number; width: number; phone: boolean; photo: string | undefined; options: boolean; onOpen: HomeOpen117; gestureKey: string;
}): React.ReactElement {
  const [focused, focusProps] = useFocus117(); const [favFocused, favFocusProps] = useFocus117(); const [optFocused, optFocusProps] = useFocus117();
  const [failedUri, setFailedUri] = React.useState<string | null>(null); const c = palette117(look);
  const liked = Boolean(bouquet.favorite); const heart = liked ? c.heart : c.ink;
  const sizeLabel = card.label?.trim(); const title = sizeLabel ? `${bouquet.name} · ${sizeLabel}` : bouquet.name;
  const titleSize = metric117(look, phone ? 18.24 : 20.48); const detailSize = metric117(look, phone ? 14.08 : 14); const circleSize = phone ? 31 : 35;
  const cents = card.minimumCents; const multiple = !sizeLabel && bouquet.sizes.length > 1; const amount = !card.review && cents !== null ? money117(cents) : null;
  const hint = amount === null ? 'Revisar insumos' : `${multiple ? 'Desde ' : ''}${amount}`; const arrow = !options && width > 370;
  const shownPhoto = photo !== undefined && failedUri !== photo ? photo : undefined;
  const handleOptions = (): void => onOpen({ kind: 'options', id: bouquet.id });
  const keyDown = (event: unknown): void => { if (!options || !isShiftF10(event)) return; preventDefault117(event); handleOptions(); };
  const keyProps: { onKeyDown?: (event: unknown) => void } = Platform.OS === 'web' && options ? { onKeyDown: keyDown } : {};
  // En web el motor único abre el menú canónico de la tarjeta (mantener, clic derecho, tecla de menú/Mayús+F10).
  const webGestureProps = Platform.OS === 'web'
    ? ({ dataSet: { gestosCotizarRamo: gestureKey } } as unknown as Partial<React.ComponentProps<typeof Pressable>>)
    : {};
  return (
    <View style={[styles.cardShell, { width }]}>
      <Pressable testID={`home-card-${index}`} accessibilityRole="button" accessibilityLabel={Platform.OS === 'web' ? `${title}, ${hint}` : title} accessibilityHint={hint} onPress={() => onOpen({ kind: 'bouquet', id: bouquet.id, sizeId: card.sizeId })} {...(Platform.OS !== 'web' && options ? { onLongPress: handleOptions } : {})} {...webGestureProps} {...focusProps}
        style={({ pressed }) => [styles.cardButton, { width, borderColor: focused ? c.gold : 'transparent', opacity: pressed ? 0.86 : 1 }]}>
        <View style={[styles.imageBox, ARCH117, { aspectRatio: phone ? 0.98 : 1.12, backgroundColor: c.placeholder }, Platform.OS === 'web' ? ({ boxShadow: `0 0 0 2px ${look.night ? '#1c2c38' : '#fffcf6'}, 0 2px 6px rgba(24, 53, 81, 0.10)` } as unknown as ViewStyle) : undefined]}>
          {shownPhoto !== undefined ? <Image source={{ uri: shownPhoto }} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setFailedUri(shownPhoto ?? null)} />
            : <View style={[StyleSheet.absoluteFill, styles.fallback]}><View style={styles.lotusWrap}><Svg width="100%" height="100%" viewBox="0 0 52 54">
              <G transform="translate(26 0) scale(1 1)" stroke={c.gold} strokeWidth={1.5} fill="none"><Path d={LOTUS_PATH117} /></G>
              <G transform="translate(26 0) scale(-1 1)" stroke={c.gold} strokeWidth={1.5} fill="none"><Path d={LOTUS_PATH117} /></G>
              <Path d="M26 17v21" stroke={c.gold} strokeWidth={1.5} fill="none" />
            </Svg></View></View>}
        </View>
        <View style={[styles.caption, { paddingRight: options ? 38 : 1, minHeight: options ? 60 : undefined }]}>
          <Text allowFontScaling={ALLOW_SCALE117} style={[styles.title, { color: c.ink, fontFamily: font117(look, 'Caslon400'), fontSize: titleSize, lineHeight: titleSize * 1.22 }]}>{title}</Text>
          <View style={styles.detailRow}>
            <Text allowFontScaling={ALLOW_SCALE117} style={[styles.detail, { color: c.muted, fontFamily: font117(look, 'Jakarta400'), fontSize: detailSize, lineHeight: phone ? detailSize * 1.45 : metric117(look, 23.2) }]}>{amount === null ? 'Revisar insumos' : multiple ? 'Desde ' : ''}{amount !== null ? <Text style={phone ? { fontFamily: font117(look, 'Jakarta600'), color: c.ink } : { fontFamily: font117(look, 'Jakarta600'), color: look.night ? c.ink : '#192d3e', fontSize: metric117(look, 16), lineHeight: metric117(look, 23.2) }}>{amount}</Text> : null}</Text>
            {arrow ? <HomeGlyph117 icon="arrow" color={c.gold} size={phone ? 18 : 20} /> : null}
          </View>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Favorito ${title}`} {...(Platform.OS === 'web' ? ({ 'aria-pressed': liked } as unknown as Partial<React.ComponentProps<typeof Pressable>>) : {})} accessibilityState={{ selected: liked }} onPress={() => onOpen({ kind: 'favorite', id: bouquet.id })} {...favFocusProps} {...keyProps}
        style={({ pressed }) => [styles.favButton, { borderColor: favFocused ? c.gold : 'transparent', opacity: pressed ? 0.75 : 1 }]}>
        <View style={[styles.favCircle, { width: circleSize, height: circleSize, borderRadius: circleSize / 2, backgroundColor: c.circle, borderColor: c.hairline }]}><HomeGlyph117 icon="heart" color={heart} size={phone ? 18 : 20} filled={liked} /></View>
      </Pressable>
      {options ? <Pressable accessibilityRole="button" accessibilityLabel={`Opciones de ${title}`} onPress={handleOptions} {...optFocusProps} {...keyProps}
        style={({ pressed }) => [styles.optButton, { borderColor: optFocused ? c.gold : 'transparent', opacity: pressed ? 0.75 : 1 }]}>
        <View style={styles.dots}>{[0, 1, 2].map((dot) => <View key={dot} style={[styles.dot, { backgroundColor: c.ink }]} />)}</View>
      </Pressable> : null}
    </View>
  );
}

export function HomeCards117({ look, data, cards, onOpen, onClear }: { look: HomeLook117; data: HomeData117; cards: readonly CardMeta117[]; onOpen: HomeOpen117; onClear: () => void }): React.ReactElement {
  const layout = homeLayout117(look.width, look.scale); const phone = look.width <= 670;
  const gap = phone ? 18 : 24; const rowGap = phone ? 23 : 25; const available = layout.column;
  let cols = layout.stacked ? 1 : phone ? 2 : look.width <= 850 ? 3 : look.width / look.scale < 912 ? 2 : 3; const minCard = 130 * look.scale;
  while (cols > 1 && (available - gap * (cols - 1)) / cols < minCard) cols -= 1;
  const cardWidth = (available - gap * (cols - 1)) / cols; const cardsByBouquet = new Map<string, CardMeta117[]>();
  for (const card of cards) { const list = cardsByBouquet.get(card.id); if (list) list.push(card); else cardsByBouquet.set(card.id, [card]); }
  const items: { bouquet: BouquetItem117; card: CardMeta117 }[] = [];
  for (const bouquet of data.bouquets) { if (!bouquet.active || bouquet.sizes.length === 0) continue; for (const card of cardsByBouquet.get(bouquet.id) ?? []) items.push({ bouquet, card }); }
  const gestureMeta = new Map<string, MetaCatalogoInicio118>();
  for (const { bouquet, card } of items) {
    const key = cardKey117(bouquet.id, card.sizeId);
    const sizeLabel = card.label?.trim();
    const title = sizeLabel ? `${bouquet.name} · ${sizeLabel}` : bouquet.name;
    const cents = card.minimumCents;
    const multiple = !sizeLabel && bouquet.sizes.length > 1;
    const amount = !card.review && cents !== null ? money117(cents) : null;
    const hint = amount === null ? 'Revisar insumos' : `${multiple ? 'Desde ' : ''}${amount}`;
    gestureMeta.set(key, {
      titulo: title,
      subtitulo: hint,
      esFavorito: bouquet.favorite === true,
      cotizar: () => onOpen({ kind: 'bouquet', id: bouquet.id, sizeId: card.sizeId }),
      favorito: () => onOpen({ kind: 'favorite', id: bouquet.id }),
    });
  }
  const gestureMetaRef = React.useRef<ReadonlyMap<string, MetaCatalogoInicio118>>(gestureMeta);
  gestureMetaRef.current = gestureMeta;
  useGestosCatalogoCotizar118(gestureMetaRef);
  if (items.length === 0) {
    const noBouquets = !data.bouquets.some(entry => entry.active && entry.sizes.length > 0); const supplyEmpty = !Array.from(data.supplies.values()).some(entry => entry.active && !entry.pending); const c = palette117(look);
    return (
      <View testID="home-empty" style={[styles.empty, { width: available }]}>
        <View style={styles.flower}><HomeGlyph117 icon="flower" color={look.night ? '#c9dfec' : c.gold} size={32} /></View>
        <Text allowFontScaling={ALLOW_SCALE117} style={[styles.emptyText, { color: c.ink, fontFamily: font117(look, 'Jakarta400'), fontSize: metric117(look, 15.2), lineHeight: metric117(look, 22.8) }]}>{noBouquets ? 'Aún no tienes ramos.' : 'No encontramos ramos con ese filtro.'}</Text>
        {noBouquets ? <Link117 look={look} label={supplyEmpty ? 'Añadir flores e insumos' : 'Armar un ramo'} onPress={() => onOpen({ kind: supplyEmpty ? 'supply' : 'start' })} />
          : <><Link117 look={look} label="Ver todos" testID="home-clear" onPress={onClear} /><Link117 look={look} label="Armar desde cero" onPress={() => onOpen({ kind: 'start' })} /></>}
      </View>
    );
  }
  return (
    <View testID="home-gallery" style={[styles.gallery, { width: available, columnGap: gap, rowGap }]}>
      {items.map(({ bouquet, card }, index) => <CardView117 key={cardKey117(bouquet.id, card.sizeId)} look={look} bouquet={bouquet} card={card} index={index} width={cardWidth} phone={phone} photo={safeHomePhoto117(data.photos?.get(bouquet.id))} options={data.optionIds?.has(bouquet.id) === true} onOpen={onOpen} gestureKey={cardKey117(bouquet.id, card.sizeId)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  cardShell: { position: 'relative', backgroundColor: 'transparent' },
  cardButton: { minHeight: 48, minWidth: 48, borderWidth: 2, borderColor: 'transparent', borderRadius: 10, backgroundColor: 'transparent' },
  imageBox: { margin: 0, overflow: 'hidden', backgroundColor: 'transparent' },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  lotusWrap: { width: '43%', aspectRatio: 52 / 54 },
  caption: { paddingTop: 14, paddingLeft: 1 },
  title: { flexShrink: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, marginTop: 3 },
  detail: { flexShrink: 1 },
  favButton: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, minWidth: 48, minHeight: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  favCircle: { borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  optButton: { position: 'absolute', bottom: 0, right: 0, width: 48, height: 48, minWidth: 48, minHeight: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  dots: { alignItems: 'center', justifyContent: 'center', rowGap: 3 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', alignSelf: 'center', backgroundColor: 'transparent' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 16, alignSelf: 'center', backgroundColor: 'transparent' },
  flower: { marginBottom: 10 },
  emptyText: { textAlign: 'center', maxWidth: '100%' },
  linkButton: { minHeight: 48, minWidth: 48, maxWidth: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6, borderWidth: 2, borderColor: 'transparent', borderRadius: 8, backgroundColor: 'transparent' },
  linkText: { textAlign: 'center', textDecorationLine: 'underline', flexShrink: 1 },
});
