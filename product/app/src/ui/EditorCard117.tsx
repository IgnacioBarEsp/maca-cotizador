import * as React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { mxn117 } from './budgetPanel117';
import { paperTone118 } from './EditorPaper118';
import type { EditorProps117 } from './editor117';
import { safeHomePhoto117 } from './quoteHome117';

const SHARE_SVG = 'M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2';
const LOTUS_PATH = 'M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52';

function Arch117({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const arch: ViewStyle =
    Platform.OS === 'web'
      ? ({ borderTopLeftRadius: '48% 54%', borderTopRightRadius: '48% 54%', borderBottomLeftRadius: 6, borderBottomRightRadius: 6 } as unknown as ViewStyle)
      : { borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 };
  return <View style={[styles.arch, arch, style]}>{children}</View>;
}

function ShareIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d={SHARE_SVG} stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function EditorCard117({ draft, opt, look, emit }: EditorProps117) {
  const palette = paperTone118(look, 'kraft');
  const [failedPhoto, setFailedPhoto] = React.useState<string | null>(null);
  const photo = opt.attached ? safeHomePhoto117(opt.photo ?? undefined) : undefined;
  const shownPhoto = photo != null && photo.length > 0 && photo !== failedPhoto ? photo : undefined;
  const web = Platform.OS === 'web';
  const px = (value: number): number => (web ? value * look.scale : value);
  const options = draft.options;
  const sameName = options.length === 2 && options[0]?.name.trim() === options[1]?.name.trim();
  const openCard = () => emit('preview');
  const keepWords = web ? ({ wordBreak: 'normal', overflowWrap: 'normal', maxWidth: '100%' } as unknown as TextStyle) : undefined;

  return (
    <View testID="editor-card-panel" style={{ gap: px(10), minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Text
          accessibilityRole="header"
          allowFontScaling={!web}
          style={{
            color: palette.ink,
            fontFamily: look.fonts ? 'Caslon400' : undefined,
            fontWeight: look.fonts ? 'normal' : '600',
            fontSize: px(22.72),
            lineHeight: px(27.72),
            flexShrink: 1,
          }}
        >
          Tarjeta para la clienta
        </Text>
        {look.width >= 1060 ? (
          <Text allowFontScaling={!web} style={{ color: palette.muted, fontFamily: look.fonts ? 'Caslon400' : undefined, fontStyle: 'italic', fontSize: px(13.6), lineHeight: px(18) }}>
            toca para editar
          </Text>
        ) : null}
      </View>

      <Pressable
        testID="editor-card-button"
        accessibilityRole="button"
        accessibilityLabel="Editar la tarjeta: foto, cómo comprar, validez y folio"
        onPress={openCard}
        style={({ pressed }) => [{ alignSelf: 'center', width: '100%', maxWidth: px(300), opacity: pressed ? 0.86 : 1 }]}
      >
        <View
          testID="editor-card-preview"
          style={[
            styles.card,
            {
              backgroundColor: look.night ? '#33291d' : '#ecd9b6',
              borderColor: look.night ? 'rgba(242,230,210,.24)' : 'rgba(110,75,35,.4)',
            },
          ]}
        >
          <View style={{ alignItems: 'center', gap: 1 }}>
            <Text allowFontScaling={!web} style={[styles.brand, { color: palette.ink, fontFamily: look.fonts ? 'Caslon400' : undefined, fontSize: px(26), lineHeight: px(30) }]}>
              MACA
            </Text>
            <Text allowFontScaling={!web} style={{ color: palette.muted, fontFamily: look.fonts ? 'Jakarta400' : undefined, fontSize: px(12.4), lineHeight: px(16) }}>
              Florería
            </Text>
          </View>

          <View style={{ alignItems: 'center' }}>
            <View style={[styles.photoFrame, { backgroundColor: look.night ? '#f4ecdf' : '#fffdf8' }]}>
              <View style={{ width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#efe5d8' }}>
                {shownPhoto ? (
                  <Image
                    source={{ uri: shownPhoto }}
                    resizeMode="cover"
                    style={{ width: '100%', height: '100%' }}
                    onError={() => setFailedPhoto(shownPhoto)}
                  />
                ) : (
                  <View style={styles.fallback}>
                    <Svg width={34} height={36} viewBox="0 0 52 54" fill="none" stroke="#895d22" strokeWidth={1.5}>
                      <G transform="translate(26 0) scale(1 1)">
                        <Path d={LOTUS_PATH} />
                      </G>
                      <G transform="translate(26 0) scale(-1 1)">
                        <Path d={LOTUS_PATH} />
                      </G>
                      <Path d="M26 17v21" />
                    </Svg>
                  </View>
                )}
              </View>
            </View>
            <View pointerEvents="none" style={[styles.tape, { backgroundColor: look.night ? 'rgba(200,190,165,.45)' : 'rgba(240,232,210,.86)' }]} />
          </View>

          {options.length === 2 ? (
            <View style={{ width: '100%', gap: px(4) }}>
              {options.map((option, index) => (
                <View key={option.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
                  <Text allowFontScaling={!web} style={[{ color: palette.ink, fontFamily: look.fonts ? 'Jakarta400' : undefined, fontSize: px(13.6), lineHeight: px(18), flexShrink: 1, minWidth: 0 }, keepWords]}>
                    <Text style={{ fontFamily: look.fonts ? 'Jakarta600' : undefined, fontWeight: '600' }}>{`Opción ${index + 1}`}</Text>
                    {`${sameName ? '' : ' ' + (option.name.trim() || 'Ramo a medida')} · ${option.size.toLowerCase()}`}
                  </Text>
                  <Text allowFontScaling={!web} style={{ color: palette.ink, fontFamily: look.fonts ? 'Jakarta600' : undefined, fontWeight: '600', fontSize: px(13.6), lineHeight: px(18) }}>
                    {mxn117(option.final ?? 0)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: px(3), width: '100%' }}>
              <Text testID="editor-card-name" allowFontScaling={!web} style={[{ color: palette.ink, fontFamily: look.fonts ? 'Caslon400' : undefined, fontSize: px(22), lineHeight: px(26), textAlign: 'center' }, keepWords]}>
                {opt.name.trim() || 'Ramo a medida'}
              </Text>
              <Text allowFontScaling={!web} style={{ color: palette.muted, fontFamily: look.fonts ? 'Jakarta400' : undefined, fontSize: px(13.6), lineHeight: px(18) }}>
                {opt.size}
              </Text>
              <Text allowFontScaling={!web} style={{ color: palette.ink, fontFamily: look.fonts ? 'Jakarta600' : undefined, fontWeight: '600', fontSize: px(20), lineHeight: px(25), textAlign: 'center' }}>
                {mxn117(opt.final ?? 0)} MXN
              </Text>
            </View>
          )}
        </View>
      </Pressable>

      <EButtonShare look={look} palette={palette} onPress={openCard} />
    </View>
  );
}

function EButtonShare({
  look,
  palette,
  onPress,
}: {
  look: EditorProps117['look'];
  palette: ReturnType<typeof paperTone118>;
  onPress: () => void;
}) {
  const web = Platform.OS === 'web';
  const px = (value: number): number => (web ? value * look.scale : value);
  return (
    <Pressable
      testID="editor-preview"
      accessibilityRole="button"
      accessibilityLabel="Compartir cotización"
      onPress={onPress}
      style={({ pressed }) => [
        styles.share,
        {
          minHeight: 48,
          borderColor: look.night ? 'rgba(242,230,210,.35)' : 'rgba(70,50,25,.35)',
          backgroundColor: look.night ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.5)',
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <ShareIcon color={palette.ink} />
      <Text allowFontScaling={!web} style={{ color: palette.ink, fontFamily: look.fonts ? 'Jakarta600' : undefined, fontWeight: '600', fontSize: px(14.72), lineHeight: px(19.2), flexShrink: 1 }}>
        Compartir cotización
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
    alignItems: 'center',
    transform: [{ rotate: '-0.5deg' }],
    boxShadow: '0 1px 2px rgba(0,0,0,.12), 0 14px 22px -16px rgba(60,35,10,.55)',
  },
  brand: { letterSpacing: 1.2, textAlign: 'center' },
  photoFrame: {
    width: 150,
    maxWidth: '100%',
    padding: 5,
    paddingBottom: 16,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(60,45,30,.14)',
    transform: [{ rotate: '-1.4deg' }],
    boxShadow: '0 6px 12px -8px rgba(60,40,20,.5)',
  },
  arch: { width: '100%', aspectRatio: 0.96, overflow: 'hidden' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tape: {
    position: 'absolute',
    top: -8,
    width: 70,
    height: 16,
    transform: [{ rotate: '-3deg' }],
    opacity: 0.9,
  },
  share: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: '100%',
  },
});
