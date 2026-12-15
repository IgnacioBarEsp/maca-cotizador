// Tarjeta de cotización (lote 4, P-51, variante A de Fable) hecha solo con piezas del sistema base: la barra con «‹» y
// «⋮», el documento que recibe la clienta y las opciones en una hoja. Aquí no se escriben colores, radios ni fuentes:
// el aspecto llega de los componentes y los tokens (orquestador, 15 dic).
import { type ReactNode, type Ref } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { ChevronLeft, MoreVertical } from 'lucide-react-native';
import type { SharedQuote } from '../quote/share';
import { LARGE_TEXT, TITLE_MAX_SCALE, useTextScale } from './textScale';
import { Bow } from './system/Bow';
import { SystemButton } from './system/Button';
import { IconButton } from './system/IconButton';
import { ListRow } from './system/ListRow';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { heights, spacing } from './system/tokens';

/** «‹ Cotización», el estado en medio y «⋮» cuando hay opciones. Al 200 % el título puede bajar de renglón. */
export function CardTopBar({ backLabel, onBack, backRef, title, menuLabel, onMenu, menuRef, disabled = false }: {
  backLabel: string; onBack: () => void; backRef?: Ref<View>; title: string;
  menuLabel?: string; onMenu?: () => void; menuRef?: Ref<View>; disabled?: boolean;
}) {
  const { c, t } = useSystem();
  const large = useTextScale() >= LARGE_TEXT;
  return (
    <View testID="barra-tarjeta" style={[styles.topBar, large ? styles.topBarWrap : styles.topBarRow]}>
      <SystemButton level="terciario" inline icon={ChevronLeft} label={backLabel} accessibilityLabel={`Regresar a ${backLabel}`}
        onPress={onBack} controlRef={backRef} style={styles.shrink} />
      <Text accessibilityRole="header" style={[t.rowTitle, styles.title, { color: c.ink }]}>{title}</Text>
      {onMenu && menuLabel ? (
        <View ref={menuRef} collapsable={false}>
          <IconButton icon={MoreVertical} label={menuLabel} onPress={onMenu} disabled={disabled} />
        </View>
      ) : <View style={styles.menuRoom} />}
    </View>
  );
}

export interface DocumentProps {
  shared: SharedQuote;
  clientName: string | null;
  depositPercent: number;
  /** La foto ya dibujada (la pantalla sabe cuándo terminó de cargar); sin foto, el documento no guarda hueco. */
  photo: ReactNode;
  documentRef?: Ref<View>;
  onLayout?: (event: LayoutChangeEvent) => void;
}

/**
 * Lo que recibe la clienta. Siempre en papel de Día, también si la app está en Noche (nota 1 del visto bueno de Fable):
 * la imagen se exporta clara. Solo datos para la clienta; nada de la florista vive aquí.
 */
export function QuoteDocument(props: DocumentProps) {
  return <SystemProvider scheme="dia"><DocumentBody {...props} /></SystemProvider>;
}

function DocumentBody({ shared, clientName, depositPercent, photo, documentRef, onLayout }: DocumentProps) {
  const { c, t } = useSystem();
  return (
    <View ref={documentRef} collapsable={false} testID="documento-cotizacion" accessibilityLabel="Imagen de cotización para la clienta"
      onLayout={onLayout} style={[styles.document, { backgroundColor: c.surface }]}>
      {photo ? <View style={styles.photo}>{photo}</View> : <View style={styles.noPhoto} />}
      <View style={styles.body}>
        <Text accessibilityRole="header" style={[t.cardTitle, styles.center, { color: c.ink }]}>{shared.title}</Text>
        {shared.description ? <Text style={[t.body, styles.center, { color: c.meta }]}>{shared.description}</Text> : null}
        {clientName ? (
          <Text style={[t.meta, styles.center, { color: c.ink }]}>Para: <Text style={t.metaStrong}>{clientName}</Text></Text>
        ) : null}
        <View testID="bloque-precio" style={[styles.price, { borderColor: c.line }]}>
          {shared.promo ? (
            <Text accessibilityLabel={`Precio anterior ${shared.promo.regularPrice}`}
              style={[t.value, t.money, styles.struck, { color: c.meta }]}>{shared.promo.regularPrice}</Text>
          ) : null}
          <Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.hero, styles.center, { color: c.ink }]}>{shared.finalPrice}</Text>
          {shared.promo ? <Text style={[t.meta, styles.center, { color: c.ocre }]}>{shared.promo.label}</Text> : null}
          {shared.deposit !== '' ? (
            <Text style={[t.rowTitle, t.money, styles.center, { color: c.ink }]}>{`Anticipo para apartar (${depositPercent} %): ${shared.deposit}`}</Text>
          ) : null}
          <Text style={[t.meta, t.money, styles.center, { color: c.meta }]}>{`Válida hasta el ${shared.validity}`}</Text>
        </View>
        <View style={styles.shop}>
          <Bow size={32} />
          <Text style={[t.sheetTitle, styles.center, { color: c.ink }]}>{shared.shopName}</Text>
        </View>
      </View>
    </View>
  );
}

export interface CardOption { key: string; label: string; onPress: () => void }

/** Las opciones de «⋮», una fila por acción. Lo que no tiene vuelta pide su confirmación en otra hoja. */
export function CardOptions({ options }: { options: CardOption[] }) {
  return (
    <View testID="opciones-tarjeta">
      {options.map((option) => <ListRow key={option.key} title={option.label} chevron={false} onPress={option.onPress} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1, minWidth: 0 },
  topBar: { minHeight: heights.bar, alignItems: 'center', columnGap: spacing.s8, paddingHorizontal: spacing.s12 },
  topBarRow: { flexDirection: 'row', flexWrap: 'nowrap' },
  topBarWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  title: { flexGrow: 1, flexShrink: 1, minWidth: 0, textAlign: 'center' },
  menuRoom: { width: heights.touch },
  document: { alignSelf: 'stretch', paddingBottom: spacing.s24 },
  // Foto 4:5 de borde a borde (variante A): los ramos verticales no se recortan.
  photo: { width: '100%', aspectRatio: 4 / 5, overflow: 'hidden' },
  noPhoto: { height: spacing.s16 },
  body: { alignItems: 'center', gap: spacing.s12, paddingTop: spacing.page, paddingHorizontal: spacing.s24 },
  center: { textAlign: 'center' },
  price: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.s4, paddingVertical: spacing.s16, borderTopWidth: 1, borderBottomWidth: 1 },
  struck: { textDecorationLine: 'line-through' },
  shop: { alignItems: 'center', gap: spacing.s4, paddingTop: spacing.s8 },
});
