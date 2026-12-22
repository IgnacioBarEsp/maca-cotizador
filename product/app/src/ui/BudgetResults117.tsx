import * as React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { G, Path, Svg } from 'react-native-svg';
import type { Offer117 } from '../../../shared/src/domain/budget117';
import { HomeGlyph117 } from './HomeGlyph117';
import { budgetChoice117, mxn117 } from './budgetPanel117';
import type {
  BudgetData117,
  BudgetOpen117,
  BudgetView117,
} from './budgetPanel117';
import { safeHomePhoto117 } from './quoteHome117';

const WEB_THUMB117 = (night: boolean) =>
  Platform.OS === 'web'
    ? {
        borderWidth: 0,
        boxShadow: night
          ? 'inset 0 0 0 1.5px #efd9af, inset 0 0 0 3px #21283177, 0 0 0 1px #17222c, 0 7px 15px -7px #0c141caa'
          : '0 0 0 2px #fffef9, 0 0 0 3px #80582829, 0 3px 5px #4b331b23, 0 9px 15px -7px #4e341e46',
      }
    : null;
import type { HomeLook117 } from './quoteHome117';

type Palette117 = {
  ink: string;
  muted: string;
  link: string;
  accent: string;
  green: string;
  border: string;
};

const LIGHT117: Palette117 = {
  ink: '#183551',
  muted: '#516173',
  link: '#204766',
  accent: '#784912',
  green: '#286048',
  border: '#dcd6c9',
};

const NIGHT117: Palette117 = {
  ink: '#f2e6d2',
  muted: '#c1cfce',
  link: '#c9dfec',
  accent: '#efc17b',
  green: '#a7d8bf',
  border: '#556976',
};

const THUMB_FALLBACK117 = '#efe5d8';

type BudgetResults117Props = {
  look: HomeLook117;
  data: BudgetData117;
  view: BudgetView117;
  text: string;
  onOpen: BudgetOpen117;
};

function lastSaleText117(lastSaleCents: number | null): string {
  return lastSaleCents === null ? 'sin ventas' : mxn117(lastSaleCents);
}

function bouquetName117(data: BudgetData117, offer: Offer117): string {
  const bouquet = data.bouquets.find((item) => item.id === offer.modelId);
  return bouquet ? bouquet.name : 'Ramo';
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 0,
  },
  emptyGlyph: {
    marginBottom: 10,
  },
  emptyText: {
    textAlign: 'center',
  },
  supplyButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 4,
  },
  list: {
    width: '100%',
  },
  offer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    position: 'relative',
  },
  thumb: {
    width: 58,
    height: 72.5,
    borderTopLeftRadius: 29,
    borderTopRightRadius: 29,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    overflow: 'hidden',
    flexShrink: 0,
  },
  thumbFallback: {
    backgroundColor: THUMB_FALLBACK117,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  offerTag: {
    textAlign: 'right',
    flexShrink: 1,
    maxWidth: '42%',
  },
  focusRing: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 2,
    borderRadius: 12,
  },
});

export function BudgetResults117({
  look,
  data,
  view,
  text,
  onOpen,
}: BudgetResults117Props) {
  const [focusedKey, setFocusedKey] = React.useState<string | null>(null);
  const [failedPhotoUris, setFailedPhotoUris] = React.useState<ReadonlySet<string>>(() => new Set());
  const [priceOrder, setPriceOrder] = React.useState(false);
  const [overOpen, setOverOpen] = React.useState(false);

  const isWeb = Platform.OS === 'web';
  const phone = look.width <= 670;
  const scale = look.scale;
  const dense = look.width >= 1060;
  const narrowOffer = look.width / scale < 270;
  const colors = look.night ? NIGHT117 : LIGHT117;

  const headingFont = look.fonts ? 'Caslon400' : undefined;
  const bodyFont = look.fonts ? 'Jakarta400' : undefined;
  const semiFont = look.fonts ? 'Jakarta600' : undefined;

  const fs = (value: number): number => (isWeb ? value * scale : value);
  const allowFontScaling = !isWeb;

  const focusKeyOnWeb = (key: string): void => {
    if (isWeb) {
      setFocusedKey(key);
    }
  };

  const blurKeyOnWeb = (key: string): void => {
    if (isWeb) {
      setFocusedKey((current) => (current === key ? null : current));
    }
  };

  const headingBase = dense ? 24.8 : 22.72;
  const headingSize = fs(headingBase);
  const headingLine = fs(headingBase * 1.22);
  const bodySize = fs(14);
  const bodyLine = fs(20.3);
  const titleSize = fs(phone ? 17.6 : dense ? 19.84 : 18.4);
  const titleLine = fs((phone ? 17.6 : dense ? 19.84 : 18.4) * 1.38);
  const metaSize = fs(phone ? 13.68 : dense ? 14.72 : 14.08);
  const metaLine = fs(phone ? 20.25 : dense ? 21.78 : 20.84);
  const tagSize = fs(13.44);
  const tagLine = fs(19.49);

  const amountCents = view.amountCents;

  if (amountCents === null) {
    return (
      <View testID="budget-results" style={[styles.root, styles.empty]}>
        <View style={styles.emptyGlyph}>
          <HomeGlyph117 icon="flower" color={look.night ? colors.accent : '#926627'} size={32} />
        </View>
        <Text
          allowFontScaling={allowFontScaling}
          style={[
            styles.emptyText,
            {
              color: colors.ink,
              fontFamily: bodyFont,
              fontSize: fs(15.2),
              lineHeight: fs(22.8),
              maxWidth: scale <= 1 && look.width / scale < 390 ? 190 : undefined,
            },
          ]}
        >
          Escribe cuánto quiere gastar o toca un monto.
        </Text>
      </View>
    );
  }

  if (view.fits.length === 0 && view.closest.length === 0) {
    const supplyKey = 'supply';

    return (
      <View
        testID="budget-results"
        style={[styles.root, { gap: phone ? 16 : 18 }]}
      >
        <Text
          allowFontScaling={allowFontScaling}
          style={{
            color: colors.ink,
            fontFamily: bodyFont,
            fontSize: bodySize,
            lineHeight: bodyLine,
          }}
        >
          No hay ramos con todos sus costos.
        </Text>
        <Pressable
          testID="budget-supply"
          accessibilityRole="button"
          accessibilityLabel="Ver flores e insumos"
          focusable
          onPress={() => onOpen({ kind: 'supply' })}
          onFocus={() => focusKeyOnWeb(supplyKey)}
          onBlur={() => blurKeyOnWeb(supplyKey)}
          style={styles.supplyButton}
        >
          <Text
            allowFontScaling={allowFontScaling}
            style={{
              color: colors.link,
              fontFamily: semiFont,
              fontSize: bodySize,
              lineHeight: bodyLine,
            }}
          >
            Ver flores e insumos
          </Text>
          {focusedKey === supplyKey ? (
            <View
                style={[styles.focusRing, { borderColor: colors.link, pointerEvents: 'none' }]}
            />
          ) : null}
        </Pressable>
      </View>
    );
  }

  const fitsMode = view.fits.length > 0;
  const baseOffers: readonly Offer117[] = fitsMode ? view.fits : view.closest;
  const offers: readonly Offer117[] = priceOrder
    ? [...baseOffers].sort((a, b) => a.suggestedCents - b.suggestedCents)
    : baseOffers;
  const overOffers: readonly Offer117[] = fitsMode ? (view.over ?? []) : [];
  const heading = fitsMode
    ? view.fits.length + ' opciones dentro de ' + mxn117(amountCents)
    : 'Las tres más cercanas';
  const bodyText = fitsMode
    ? 'El precio sugerido es el menor entre el presupuesto y la referencia «' +
      view.label +
      '».'
    : 'Ninguna cabe todavía. Elige una para quitar flores y ver cuánto falta.';

  return (
    <View
      testID="budget-results"
      style={[styles.root, { gap: phone ? 16 : 18 }]}
    >
      <Text
        testID="budget-heading"
        accessibilityRole="header"
        allowFontScaling={allowFontScaling}
        style={{
          color: colors.ink,
          fontFamily: headingFont,
          fontSize: headingSize,
          lineHeight: headingLine,
        }}
      >
        {heading}
      </Text>
      <Text
        allowFontScaling={allowFontScaling}
        style={{
          color: look.night ? colors.ink : colors.muted,
          fontFamily: bodyFont,
          fontSize: bodySize,
          lineHeight: bodyLine,
        }}
      >
        {bodyText}
      </Text>
      <Pressable
        testID="budget-sort"
        accessibilityRole="button"
        accessibilityLabel="Ordenar por precio"
        {...(isWeb ? { 'aria-pressed': priceOrder } : { accessibilityState: { selected: priceOrder } })}
        onPress={() => setPriceOrder((value) => !value)}
        style={styles.supplyButton}
      >
        <Text allowFontScaling={allowFontScaling} style={{ color: colors.link, fontFamily: semiFont, fontSize: bodySize, lineHeight: bodyLine }}>
          {priceOrder ? 'Ordenado por precio: menor a mayor' : 'Ordenar por precio'}
        </Text>
      </Pressable>
      <View style={styles.list}>
        {offers.map((offer, index) => {
          const key = JSON.stringify([offer.modelId, offer.sizeId]);
          const title = bouquetName117(data, offer) + ' · ' + offer.label;
          const lastSale = lastSaleText117(offer.lastSaleCents);
          const fitsBudget = offer.shortfallCents <= 0;
          const tagText = fitsBudget
            ? mxn117(offer.suggestedCents)
            : 'Faltan ' + mxn117(offer.shortfallCents);
          const accessibilityLabel =
            title +
            '. ' +
            view.label +
            ' ' +
            mxn117(offer.normalCents) +
            '. Mínimo ' +
            mxn117(offer.minimumCents) +
            '. Último precio ' +
            lastSale +
            '. ' +
            (fitsBudget ? 'Precio sugerido ' : '') +
            tagText +
            '.';
          const metaText =
            view.label +
            ' ' +
            mxn117(offer.normalCents) +
            ' · Mínimo ' +
            mxn117(offer.minimumCents) +
            '\nÚltimo precio ' +
            lastSale;
          const photo = safeHomePhoto117(data.photos?.get(offer.modelId));

          return (
            <Pressable
              key={JSON.stringify([offer.modelId, offer.sizeId])}
              testID={'budget-offer-' + index}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel}
              focusable
              onPress={() => {
                const action = budgetChoice117(data, text, offer);
                if (action !== null) {
                  onOpen(action);
                }
              }}
              onFocus={() => focusKeyOnWeb(key)}
              onBlur={() => blurKeyOnWeb(key)}
              style={[
                styles.offer,
                { gap: phone ? 8 : 15 },
                narrowOffer && { flexDirection: 'column' as const },
                index > 0
                  ? { borderTopWidth: 1, borderTopColor: colors.border }
                  : null,
              ]}
            >
              {photo && !failedPhotoUris.has(photo) ? (
                <Image
                  source={{ uri: photo }}
                  style={[styles.thumb, WEB_THUMB117(look.night)]}
                  resizeMode="cover"
                  accessible={false}
                  onError={() => {
                    setFailedPhotoUris((current) => {
                      const next = new Set(current);
                      next.add(photo);
                      return next;
                    });
                  }}
                />
              ) : (
                <View style={[styles.thumb, styles.thumbFallback, WEB_THUMB117(look.night)]}>
                  <Svg
                    width={24}
                    height={25}
                    viewBox="0 0 52 54"
                    fill="none"
                    stroke={look.night ? '#f2e6d2' : '#835a27'}
                    strokeWidth={1.5}
                  >
                    <G transform="translate(26 0) scale(1 1)">
                      <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                    </G>
                    <G transform="translate(26 0) scale(-1 1)">
                      <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                    </G>
                    <Path d="M26 17v21" />
                  </Svg>
                </View>
              )}
              <View style={narrowOffer ? { gap: 4, width: '100%' as const, flexShrink: 0 } : styles.offerText}>
                <Text
                  allowFontScaling={allowFontScaling}
                  style={{
                    color: colors.ink,
                    fontFamily: headingFont,
                    fontSize: titleSize,
                    lineHeight: titleLine,
                  }}
                >
                  {title}
                </Text>
                <Text
                  allowFontScaling={allowFontScaling}
                  style={{
                    color: colors.muted,
                    fontFamily: bodyFont,
                    fontSize: metaSize,
                    lineHeight: metaLine,
                  }}
                >
                  {metaText}
                </Text>
              </View>
              <Text
                allowFontScaling={allowFontScaling}
                style={[
                styles.offerTag,
                narrowOffer && { maxWidth: '100%' as const, width: '100%' as const, flexShrink: 0 as const },
                  {
                    color: fitsBudget ? colors.green : colors.accent,
                    fontFamily: semiFont,
                    fontSize: tagSize,
                    lineHeight: tagLine,
                  },
                ]}
              >
                {tagText}
              </Text>
              {focusedKey === key ? (
                <View
                style={[styles.focusRing, { borderColor: colors.link, pointerEvents: 'none' }]}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {overOffers.length > 0 ? (
        <View testID="budget-over">
          <Pressable
            testID="budget-over-toggle"
            accessibilityRole="button"
            accessibilityLabel="No alcanzan"
            {...(isWeb ? { 'aria-expanded': overOpen } : { accessibilityState: { expanded: overOpen } })}
            onPress={() => setOverOpen((value) => !value)}
            style={styles.supplyButton}
          >
            <Text allowFontScaling={allowFontScaling} style={{ color: colors.ink, fontFamily: semiFont, fontSize: bodySize, lineHeight: bodyLine }}>
              No alcanzan ({overOffers.length}) {overOpen ? '−' : '+'}
            </Text>
          </Pressable>
          {overOpen ? (
            <View style={styles.list}>
              {overOffers.map((offer, index) => (
                <View key={`over-${offer.modelId}-${offer.sizeId ?? 'base'}-${index}`} style={[styles.offer, { gap: phone ? 8 : 15 }, index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : null]}>
                  <View style={styles.offerText}>
                    <Text allowFontScaling={allowFontScaling} style={{ color: colors.ink, fontFamily: headingFont, fontSize: titleSize, lineHeight: titleLine }}>
                      {bouquetName117(data, offer) + ' · ' + offer.label}
                    </Text>
                    <Text allowFontScaling={allowFontScaling} style={{ color: colors.muted, fontFamily: bodyFont, fontSize: metaSize, lineHeight: metaLine }}>
                      {`Faltan ${mxn117(offer.shortfallCents)}`}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
