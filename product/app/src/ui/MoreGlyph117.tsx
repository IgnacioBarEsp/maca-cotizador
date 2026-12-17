import Svg, {Path} from 'react-native-svg';
import type {MoreIcon117} from './moreMenu117';

const GLYPH_PATHS: Record<MoreIcon117 | 'next', string> = {
  quote: 'M5 3h11l3 3v6M11 21H5V3M8 8h7M8 12h3M13 21l1-4 6-6 3 3-6 6z',
  cal: 'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
  flower: 'M12 9C3 1 21 1 12 9ZM15 11C20 0 26 17 15 11ZM14 14C26 15 12 26 14 14ZM10 14C12 26-2 15 10 14ZM9 11C-2 17 4 0 9 11ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  people: 'M15 20v-2q0-5-6-5t-7 5v2M9 10a3.6 3.6 0 1 1 0-7.2A3.6 3.6 0 0 1 9 10M16 3q6 3 0 7M17 13q5 0 5 7',
  bell: 'M3 17C7 12 3 5 11 4V2h2v2c8 1 4 8 8 13zM9 20q3 4 6 0',
  next: 'M9 5l7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  wallet: 'M20 8V5L5 7a2 2 0 0 1 0-4l12-1v3M3 5v14q0 2 2 2h16V8H5M21 12h-5a2.4 2.4 0 0 0 0 5h5',
  bag: 'M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4',
  gear: 'M12 2l3 3h4v4l3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  list: 'M4 6l1 1 2-3M10 6h10M4 12l1 1 2-3M10 12h10M4 18l1 1 2-3M10 18h10',
  storefront: 'M3 10h18L18.8 4H5.2L3 10Zm0 0a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 13v7h14v-7M9 10l1-6m5 6-1-6M10 20v-4h4v4',
  graph: 'M3 3v17h18M7 16v-3m5 3V9m5 7v-5M6 9l6-5 5 3 4-4',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.5',
};

export function MoreGlyph117({
  icon,
  color,
  size,
}: {
  icon: MoreIcon117 | 'next';
  color: string;
  size: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={icon === 'next' ? 1.75 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={GLYPH_PATHS[icon]} />
    </Svg>
  );
}
