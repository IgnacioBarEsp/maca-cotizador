import { useId, useState } from 'react';
import { Image, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Asset } from 'expo-asset';

const wordmark = require('../../assets/maca-wordmark-440.webp') as number;

const DAY_BRAND_GRADIENT = 'linear-gradient(130deg,#173653 12%,#365875 49%,#183754 83%)';
const NIGHT_BRAND_GRADIENT = 'linear-gradient(110deg,#f6ebd8,#e4cda7)';
const DAY_HEADER_GRADIENT = 'linear-gradient(108deg,#fff5df 0%,#fffdf8 32%,#fffefa 62%,#edf4f7 100%)';
const DAY_DOCK_GRADIENT = 'linear-gradient(110deg,#edf4f7 0%,#fffefa 40%,#fffdf8 67%,#fff5e2 100%)';
const NIGHT_PAINT_GRADIENT = 'linear-gradient(112deg,#294355,#202f3d 52%,#353237)';
const DAY_ACCOUNT_GRADIENT = 'linear-gradient(145deg,#fff8ea,#f3e4c8)';
const NIGHT_ACCOUNT_COLOR = '#38302b';
const DAY_BRAND_TINT = '#173653';
const NIGHT_BRAND_TINT = '#f6ebd8';

type PaintKind = 'header' | 'dock' | 'account';

type WebBrandStyle = ViewStyle & {
  backgroundImage: string;
  maskImage: string;
  WebkitMaskImage: string;
  maskPosition: string;
  WebkitMaskPosition: string;
  maskSize: string;
  WebkitMaskSize: string;
  maskRepeat: string;
  WebkitMaskRepeat: string;
};

type WebPaintStyle = ViewStyle & {
  backgroundImage: string;
};

type StopSpec = readonly [offset: number, color: string];
type GradientSpec = { angle: number; stops: readonly StopSpec[] };

const HEADER_SPEC: GradientSpec = {
  angle: 108,
  stops: [[0, '#fff5df'], [0.32, '#fffdf8'], [0.62, '#fffefa'], [1, '#edf4f7']],
};

const DOCK_SPEC: GradientSpec = {
  angle: 110,
  stops: [[0, '#edf4f7'], [0.4, '#fffefa'], [0.67, '#fffdf8'], [1, '#fff5e2']],
};

const NIGHT_PAINT_SPEC: GradientSpec = {
  angle: 112,
  stops: [[0, '#294355'], [0.52, '#202f3d'], [1, '#353237']],
};

const ACCOUNT_SPEC: GradientSpec = {
  angle: 145,
  stops: [[0, '#fff8ea'], [1, '#f3e4c8']],
};

function paintSpec(kind: PaintKind, night: boolean): GradientSpec | null {
  if (night) {
    return kind === 'account' ? null : NIGHT_PAINT_SPEC;
  }
  if (kind === 'header') {
    return HEADER_SPEC;
  }
  if (kind === 'dock') {
    return DOCK_SPEC;
  }
  return ACCOUNT_SPEC;
}

function paintWebGradient(kind: PaintKind, night: boolean): string {
  if (night) {
    return NIGHT_PAINT_GRADIENT;
  }
  if (kind === 'header') {
    return DAY_HEADER_GRADIENT;
  }
  if (kind === 'dock') {
    return DAY_DOCK_GRADIENT;
  }
  return DAY_ACCOUNT_GRADIENT;
}

function gradientLine(width: number, height: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const length = Math.abs(width * dx) + Math.abs(height * dy);
  const cx = width / 2;
  const cy = height / 2;
  return {
    x1: cx - (dx * length) / 2,
    y1: cy - (dy * length) / 2,
    x2: cx + (dx * length) / 2,
    y2: cy + (dy * length) / 2,
  };
}

export function WorkshopBrand117({ width, night }: { width: number; night: boolean }) {
  const clipWidth = width;
  const clipHeight = width * 0.332;
  const height = (width * 191) / 440;

  if (Platform.OS === 'web') {
    const wordmarkUri = Asset.fromModule(wordmark).uri;
    const markStyle: WebBrandStyle = {
      position: 'absolute',
      left: 0,
      top: 0,
      width,
      height,
      backgroundImage: night ? NIGHT_BRAND_GRADIENT : DAY_BRAND_GRADIENT,
      maskImage: `url("${wordmarkUri}")`,
      WebkitMaskImage: `url("${wordmarkUri}")`,
      maskPosition: 'center top',
      WebkitMaskPosition: 'center top',
      maskSize: '100% auto',
      WebkitMaskSize: '100% auto',
      maskRepeat: 'no-repeat',
      WebkitMaskRepeat: 'no-repeat',
    };

    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden={true}
        style={{ width: clipWidth, height: clipHeight, overflow: 'hidden', position: 'relative', pointerEvents: 'none' }}
      >
        <View style={markStyle} />
      </View>
    );
  }

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden={true}
      style={{ width: clipWidth, height: clipHeight, overflow: 'hidden', position: 'relative', pointerEvents: 'none' }}
    >
      <Image
        source={wordmark}
        resizeMode="stretch"
        tintColor={night ? NIGHT_BRAND_TINT : DAY_BRAND_TINT}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden={true}
        style={{ width, height, position: 'absolute', left: 0, top: 0 }}
      />
    </View>
  );
}

export function WorkshopPaint117({ kind, night }: { kind: PaintKind; night: boolean }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const rawId = useId();
  const gradientId = `wp-${rawId.replace(/[^a-zA-Z0-9]/g, '') || 'paint'}`;

  if (Platform.OS === 'web') {
    const webStyle: WebPaintStyle =
      night && kind === 'account'
        ? { backgroundImage: 'none', backgroundColor: NIGHT_ACCOUNT_COLOR }
        : { backgroundImage: paintWebGradient(kind, night) };

    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden={true}
        style={[StyleSheet.absoluteFill, webStyle, { pointerEvents: 'none' }]}
      />
    );
  }

  if (night && kind === 'account') {
    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden={true}
        style={[StyleSheet.absoluteFill, { backgroundColor: NIGHT_ACCOUNT_COLOR, pointerEvents: 'none' }]}
      />
    );
  }

  const spec = paintSpec(kind, night);
  const line = spec && box.width > 0 && box.height > 0
    ? gradientLine(box.width, box.height, spec.angle)
    : null;

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden={true}
      style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setBox((previous) =>
          previous.width === width && previous.height === height ? previous : { width, height }
        );
      }}
    >
      {spec && line ? (
        <Svg width={box.width} height={box.height} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient
              id={gradientId}
              gradientUnits="userSpaceOnUse"
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
            >
              {spec.stops.map(([offset, color]) => (
                <Stop key={`${offset}`} offset={offset} stopColor={color} stopOpacity={1} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={box.width} height={box.height} fill={`url(#${gradientId})`} />
        </Svg>
      ) : null}
    </View>
  );
}
