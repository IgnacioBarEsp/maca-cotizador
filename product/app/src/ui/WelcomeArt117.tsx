import { useState } from 'react';
import { Image, Platform, Text, View, useWindowDimensions } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

type Props = { mobile: boolean; night: boolean; scale: number; photo?: ImageSourcePropType; flower?: ImageSourcePropType; fontsReady: boolean };

export function WelcomeArt117({ mobile, night, scale, photo, flower, fontsReady }: Props) {
  const { width: windowWidth } = useWindowDimensions();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [flowerFailed, setFlowerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const logoWidth = Math.min(windowWidth * 0.48, 320);
  const photoWidth = mobile ? 100 : 222;
  const photoHeight = mobile ? 125 : 277.5;
  const shownPhoto = scale < 1.5 && !photoFailed ? photo : undefined;
  const ink = night ? '#ffead0' : '#153651';

  return (
    <View style={{ width: '100%', alignItems: 'center', gap: mobile ? 22 : 42 }}>
      <View style={{ alignItems: 'center' }}>
        {logoFailed ? (
          <Text
            accessible
            accessibilityRole="image"
            accessibilityLabel="MACA"
            testID="welcome-logo"
            style={{
              width: logoWidth,
              height: logoWidth / 3.02,
              fontFamily: fontsReady ? 'Caslon400' : undefined,
              color: ink,
              fontSize: logoWidth / 5.5,
              lineHeight: logoWidth / 3.02,
              textAlign: 'center',
              textAlignVertical: 'center',
            }}
          >
            MACA
          </Text>
        ) : (
          <View
            testID="welcome-logo"
            style={{ width: logoWidth, height: logoWidth / 3.02, overflow: 'hidden' }}
          >
            <Image
              accessible
              accessibilityLabel="MACA"
              source={require('../../assets/maca-wordmark-440.webp')}
              resizeMode="stretch"
              onError={() => setLogoFailed(true)}
              style={{
                width: logoWidth,
                height: (logoWidth * 191) / 440,
                tintColor: ink,
              }}
            />
          </View>
        )}
        <Text
          style={{
            marginTop: mobile ? 9 : 18,
            fontFamily: fontsReady ? 'Jakarta600' : undefined,
            color: night ? '#c9dfec' : '#24445e',
            letterSpacing: 3.9168 * scale,
            fontSize: 11.52 * scale,
            lineHeight: 15 * scale,
          }}
        >
          TALLER FLORAL
        </Text>
      </View>

      {shownPhoto ? (
        <View style={{ width: photoWidth, height: photoHeight, position: 'relative' }}>
          <View
            testID="welcome-photo"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: photoWidth,
              height: photoHeight,
              overflow: 'hidden',
              borderTopLeftRadius: 125,
              borderTopRightRadius: 125,
              borderBottomLeftRadius: 6,
              borderBottomRightRadius: 6,
              boxShadow: night ? '0 0 0 1px #17222c, 0 7px 15px -7px #0c141caa' : '0 0 0 2px #fffef9, 0 0 0 3px #80582829,0 3px 5px #4b331b23,0 9px 15px -7px #4e341e46',
            }}
          >
            <Image
              source={shownPhoto}
              onError={() => setPhotoFailed(true)}
              resizeMode="stretch"
              accessible={false}
              style={{ position: 'absolute', left: 0, top: 0, width: '300%', height: '300%' }}
            />
            {night ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderTopLeftRadius: 125,
                  borderTopRightRadius: 125,
                  borderBottomLeftRadius: 6,
                  borderBottomRightRadius: 6,
                  pointerEvents: 'none',
                  boxShadow: 'inset 0 0 0 1.5px #efd9af, inset 0 0 0 3px #21283177',
                }}
              />
            ) : null}
          </View>
          {flower && !flowerFailed ? (
            <Image
              source={flower}
              onError={() => setFlowerFailed(true)}
              resizeMode="contain"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{
                position: 'absolute',
                width: photoWidth * 0.76,
                height: (photoWidth * 0.76 * 166) / 310,
                right: -photoWidth * 0.15,
                bottom: -photoHeight * 0.1,
                ...(Platform.OS === 'web' ? { filter: 'drop-shadow(1px 3px 2px #5b472323)' } : {}),
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
