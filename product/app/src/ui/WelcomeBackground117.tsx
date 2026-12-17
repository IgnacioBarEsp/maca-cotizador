import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

type WebStyle = ViewStyle & { backgroundImage: string; backgroundSize: string; backgroundPosition: string; backgroundRepeat: string };
const RG = { gradientUnits: 'userSpaceOnUse' as const, cx: 0, cy: 0, r: 1 };
const ell = (rx: number, ry: number, cx: number, cy = 0) => `matrix(${rx} 0 0 ${ry} ${cx} ${cy})`;
const dayWeb = { backgroundImage: 'radial-gradient(ellipse 68% 100% at 92% 0%,#f8dfc681,transparent 90%),radial-gradient(ellipse 92% 96% at 0% 0%,#d9e8f3e0,transparent 90%),linear-gradient(105deg,#fffcf6,#f9f5ed)', backgroundSize: '100% 230px,100% 270px,100% 100%', backgroundPosition: '0 0', backgroundRepeat: 'no-repeat' } as WebStyle;
const dayWideWeb = { backgroundImage: 'radial-gradient(ellipse 43% 96% at 21% 5%,#f2dcb992,transparent 94%),radial-gradient(ellipse 58% 88% at 89% 0%,#dbeaf2dc,transparent 98%),linear-gradient(118deg,#fffcf6 15%,#faf7ef 80%)', backgroundSize: '100% 485px,100% 395px,100% 100%', backgroundPosition: '0 0', backgroundRepeat: 'no-repeat' } as WebStyle;
const nightWeb = { backgroundImage: 'radial-gradient(ellipse 70% 510px at 0 0,#243e4e,transparent),radial-gradient(ellipse 57% 520px at 100% 0,#372e2a,transparent),linear-gradient(#16232d,#16232d)', backgroundSize: '100% 100%', backgroundPosition: '0 0', backgroundRepeat: 'no-repeat' } as WebStyle;

export function WelcomeBackground117({ night }: { night: boolean }) {
  const { width, height } = useWindowDimensions();
  const wideDay = !night && width >= 851;
  const a = ((wideDay ? 118 : 105) * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), l = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  const x1 = width / 2 - dx * l, y1 = height / 2 - dy * l, x2 = width / 2 + dx * l, y2 = height / 2 + dy * l;
  const web = Platform.OS === 'web' ? (night ? nightWeb : wideDay ? dayWideWeb : dayWeb) : undefined;

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, web, { pointerEvents: 'none' }]}
    >
      {Platform.OS !== 'web' && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            {night ? (
              <>
                <RadialGradient id="wb117N1" {...RG} gradientTransform={ell(width * 0.7, 510, 0)}><Stop offset="0" stopColor="#243e4e" /><Stop offset="1" stopColor="#243e4e" stopOpacity={0} /></RadialGradient>
                <RadialGradient id="wb117N2" {...RG} gradientTransform={ell(width * 0.57, 520, width)}><Stop offset="0" stopColor="#372e2a" /><Stop offset="1" stopColor="#372e2a" stopOpacity={0} /></RadialGradient>
              </>
            ) : wideDay ? (
              <>
                <LinearGradient id="wb117D0" gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}><Stop offset="0.15" stopColor="#fffcf6" /><Stop offset="0.8" stopColor="#faf7ef" /></LinearGradient>
                <RadialGradient id="wb117D1" {...RG} gradientTransform={ell(width * 0.43, 485 * 0.96, width * 0.21, 24.25)}><Stop offset="0" stopColor="#f2dcb9" stopOpacity={146 / 255} /><Stop offset="0.94" stopColor="#f2dcb9" stopOpacity={0} /></RadialGradient>
                <RadialGradient id="wb117D2" {...RG} gradientTransform={ell(width * 0.58, 395 * 0.88, width * 0.89)}><Stop offset="0" stopColor="#dbeaf2" stopOpacity={220 / 255} /><Stop offset="0.98" stopColor="#dbeaf2" stopOpacity={0} /></RadialGradient>
              </>
            ) : (
              <>
                <LinearGradient id="wb117D0" gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}><Stop offset="0" stopColor="#fffcf6" /><Stop offset="1" stopColor="#f9f5ed" /></LinearGradient>
                <RadialGradient id="wb117D1" {...RG} gradientTransform={ell(width * 0.68, 230, width * 0.92)}><Stop offset="0" stopColor="#f8dfc6" stopOpacity={129 / 255} /><Stop offset="0.9" stopColor="#f8dfc6" stopOpacity={0} /></RadialGradient>
                <RadialGradient id="wb117D2" {...RG} gradientTransform={ell(width * 0.92, 270 * 0.96, 0)}><Stop offset="0" stopColor="#d9e8f3" stopOpacity={224 / 255} /><Stop offset="0.9" stopColor="#d9e8f3" stopOpacity={0} /></RadialGradient>
              </>
            )}
          </Defs>
          {night ? (
            <>
              <Rect x={0} y={0} width={width} height={height} fill="#16232d" />
              <Rect x={0} y={0} width={width} height={height} fill="url(#wb117N2)" />
              <Rect x={0} y={0} width={width} height={height} fill="url(#wb117N1)" />
            </>
          ) : (
            <>
              <Rect x={0} y={0} width={width} height={height} fill="url(#wb117D0)" />
              <Rect x={0} y={0} width={width} height={height} fill="url(#wb117D2)" />
              <Rect x={0} y={0} width={width} height={height} fill="url(#wb117D1)" />
            </>
          )}
        </Svg>
      )}
    </View>
  );
}
