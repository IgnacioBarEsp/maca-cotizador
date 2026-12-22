import { useEffect, useState, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { Image, Platform, Pressable, StyleSheet, Text, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { MoreGlyph117 } from './MoreGlyph117';
import { WorkshopBrand117, WorkshopPaint117 } from './WorkshopPaint117';
import { alertSummary117, type WorkshopTarget117 } from './workshopNav117';
import { useTextScale } from './textScale';

type WorkshopHeader117Props = {
  width: number; scale: number; night: boolean; accountName: string | null;
  avatar?: ImageSourcePropType; alerts: number; late: number;
  onOpen: (target: WorkshopTarget117) => void; children?: ReactNode;
  /** v1.18 móvil: campana y cuenta en la esquina, sin barra superior de marca (#651). */
  cornerOnly118?: boolean;
};
type LocalAvatar = { source: ImageSourcePropType; key: string };
const LOCAL_URI = /^(?:file:\/\/\/\S+|content:\/\/[^\s/]\S*)$/i, DATA_IMAGE = /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i;
const WEB_SHADOW = { boxShadow: '0 1px 2px #482d1208, 0 7px 20px -12px #27354230' } as unknown as ViewStyle;
const focusRing = (color: string): ViewStyle =>
  ({ outlineColor: color, outlineOffset: 2, outlineStyle: 'solid', outlineWidth: 3 } as unknown as ViewStyle);
const opaqueKey = (value: string): string => {
  let a = 2166136261;
  let b = 2246822519;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619);
    b = Math.imul(b ^ code, 3266489917);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
};

function localAvatar(avatar: ImageSourcePropType | undefined): LocalAvatar | null {
  if (typeof avatar === 'number') return Number.isFinite(avatar) && avatar > 0 ? { source: avatar, key: `asset:${avatar}` } : null;
  if (avatar == null || Array.isArray(avatar)) return null;
  const uri = avatar.uri?.trim();
  if (!uri) return null;
  return (DATA_IMAGE.test(uri) || (Platform.OS !== 'web' && LOCAL_URI.test(uri))) ? { source: { uri }, key: `uri:${uri}` } : null;
}

export function WorkshopHeader117({ width, scale, night, accountName, avatar, alerts, late, onOpen, children, cornerOnly118 = false }: WorkshopHeader117Props) {
  const [fontsLoaded] = useFonts({
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
  });
  const [focused, setFocused] = useState<'brand' | 'alerts' | 'account' | null>(null);
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const name = accountName?.trim() ?? '';
  const hasName = name.length > 0;
  const info = localAvatar(avatar);
  const avatarToken = info ? opaqueKey(`${name.length}:${name}|${info.key}`) : '';
  useEffect(() => setFailedAvatar(null), [avatarToken]);
  const summary = alertSummary117(alerts, late);
  const rootTextScale = useTextScale();
  const mobile = width < 851;
  const safeScale = Math.max(1, scale);
  const layoutScale = Platform.OS === 'web' && Number.isFinite(rootTextScale) && rootTextScale > 0
    ? safeScale * Math.min(2.5, rootTextScale)
    : safeScale;
  const wrapped = !mobile && width / layoutScale < 912;
  const webScale = Platform.OS === 'web' ? safeScale : 1;
  const brandWidth = mobile ? Math.min(132, Math.max(106, width * 0.31)) : width <= 1050 ? 128 : 154;
  const brandHeight = Math.max(48, brandWidth * 0.333);
  const foreground = night ? '#efc17b' : '#173653';
  const accountBorder = night ? '#efc17b' : '#b78848';
  const ringColor = night ? '#efc17b' : '#193a56';
  const focusStyle = (id: 'brand' | 'alerts' | 'account'): ViewStyle | undefined =>
    focused === id && Platform.OS === 'web' ? focusRing(ringColor) : undefined;
  const blur = (id: 'brand' | 'alerts' | 'account') => () => setFocused((f) => (f === id ? null : f));
  const accountLabel = hasName ? `Cuenta de ${name}` : 'Mi cuenta · Sin sesión';
  const initial = hasName ? ([...name][0]?.toUpperCase() ?? '') : '';
  const showAvatar = hasName && info !== null && failedAvatar !== avatarToken;

  const brand = (
    <Pressable testID="workshop-brand" accessible focusable accessibilityRole="button" accessibilityLabel="MACA · Ir a Cotizar"
      onPress={() => onOpen('home')} onFocus={() => setFocused('brand')} onBlur={blur('brand')}
      style={[styles.brand, { width: brandWidth, height: brandHeight }, focusStyle('brand')]}>
      <WorkshopBrand117 width={brandWidth} night={night} />
    </Pressable>
  );

  const actions = (
    <View style={styles.actions}>
      <Pressable testID="workshop-alerts" accessible focusable accessibilityRole="button" accessibilityLabel={summary.label}
        onPress={() => onOpen('alerts')} onFocus={() => setFocused('alerts')} onBlur={blur('alerts')}
        style={[styles.action, scale >= 1.25 && summary.badge.length > 0 && styles.actionAlertWide, focusStyle('alerts')]}>
        <MoreGlyph117 icon="bell" color={night ? '#c9dfec' : '#193a56'} size={22} />
        {summary.dot ? (
          <View
            testID="workshop-dot"
            style={[
              styles.dot,
              {
                backgroundColor: night ? '#efc17b' : '#a1641d',
                borderColor: night ? '#20323f' : '#fffcf6',
              },
            ]}
          />
        ) : null}
        {summary.badge.length > 0 ? (
          <View testID="workshop-badge" style={[styles.badge, { backgroundColor: night ? '#ffc5a8' : '#893923' }]}>
            <Text allowFontScaling style={[styles.badgeText, { color: night ? '#28212a' : '#fff6e9', fontFamily: fontsLoaded ? 'Jakarta600' : undefined, fontSize: 12 * webScale, lineHeight: 16.8 * webScale }]}>{summary.badge}</Text>
          </View>
        ) : null}
      </Pressable>
      <Pressable testID="workshop-account" accessible focusable accessibilityRole="button" accessibilityLabel={accountLabel}
        onPress={() => onOpen('account')} onFocus={() => setFocused('account')} onBlur={blur('account')}
        style={[styles.account, { height: wrapped ? 52 : 48, borderColor: accountBorder }, focusStyle('account')]}>
        <View style={[StyleSheet.absoluteFill, styles.passThrough]}><WorkshopPaint117 kind="account" night={night} /></View>
        <View testID="workshop-face" style={[StyleSheet.absoluteFill, styles.passThrough, { zIndex: 1, alignItems: 'center', justifyContent: 'center' }]}>
          {showAvatar && info ? (
            <Image key={avatarToken} accessible={false} source={info.source} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setFailedAvatar(avatarToken)} />
          ) : hasName ? (
            <Text allowFontScaling style={[styles.initial, { color: foreground, fontFamily: fontsLoaded ? 'Caslon400' : undefined, fontSize: (mobile ? 16.48 : 18.24) * webScale }]}>{initial}</Text>
          ) : (
            <MoreGlyph117 icon="people" color={foreground} size={23} />
          )}
        </View>
        {!night ? <View style={[styles.accountRing, styles.passThrough, { zIndex: 2 }]} /> : null}
      </Pressable>
    </View>
  );

  if (cornerOnly118) {
    return (
      <View testID="workshop-mobile-corner" style={styles.cornerOnly118}>
        {actions}
      </View>
    );
  }

  return (
    <View testID="workshop-header" style={[styles.header, { borderBottomColor: night ? '#556976' : '#dfd5c3' }, Platform.OS === 'web' ? WEB_SHADOW : undefined]}>
      <View style={[StyleSheet.absoluteFill, styles.passThrough]}><WorkshopPaint117 kind="header" night={night} /></View>
      {mobile ? (
        <View style={[styles.row, styles.mobileRow, { width: Math.max(0, width - 36), height: 68 }]}>{brand}{actions}</View>
      ) : wrapped ? (
        <View style={styles.desktopInner}>
          <View style={[styles.row, { height: 72 }]}>{brand}{actions}</View>
          <View style={styles.childrenBelow}>{children}</View>
        </View>
      ) : (
        <View style={[styles.row, styles.desktopInner, { height: 84 }]}>
          {brand}
          <View style={styles.inlineChildren}>{children}</View>
          {actions}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { width: '100%', zIndex: 2, borderBottomWidth: 1, position: 'relative' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 },
  mobileRow: { alignSelf: 'center' },
  desktopInner: { width: '93%', maxWidth: 1430, alignSelf: 'center', zIndex: 1 },
  childrenBelow: { width: '100%', minHeight: 64, justifyContent: 'center', marginTop: 2, marginBottom: 10 },
  inlineChildren: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  brand: { minHeight: 48, justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cornerOnly118: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  action: { width: 48, height: 48, position: 'relative', alignItems: 'center', justifyContent: 'center' },
  actionAlertWide: { width: 72, paddingLeft: 4, alignItems: 'flex-start' },
  dot: { position: 'absolute', top: 7, right: 9, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  badge: { position: 'absolute', top: 1, right: 0, minWidth: 19, paddingVertical: 1, paddingHorizontal: 4, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  badgeText: { textAlign: 'center' },
  account: { width: 48, borderRadius: 26, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  passThrough: { pointerEvents: 'none' },
  accountRing: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderWidth: 3, borderColor: '#fffcf6', borderRadius: 25 },
  initial: { textAlign: 'center' },
});
