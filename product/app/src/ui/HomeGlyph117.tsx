import { Svg, Path } from 'react-native-svg';

export type HomeGlyph117Icon =
  | 'cal'
  | 'flower'
  | 'arrow'
  | 'next'
  | 'check'
  | 'cloud'
  | 'plus'
  | 'wallet'
  | 'search'
  | 'heart'
  | 'clock'
  | 'x'
  | 'pin'
  | 'bag';

const GLYPH_PATHS: Record<HomeGlyph117Icon, string> = {
  cal: 'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
  flower:
    'M12 9C3 1 21 1 12 9ZM15 11C20 0 26 17 15 11ZM14 14C26 15 12 26 14 14ZM10 14C12 26-2 15 10 14ZM9 11C-2 17 4 0 9 11ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  next: 'M9 5l7 7-7 7',
  check: 'M4 12l5 5L20 6',
  cloud: 'M6 18a5 5 0 0 1-1-10 7.2 7.2 0 0 1 14 .6A5 5 0 0 1 18 18M8 14l3 3 6-6',
  plus: 'M12 4v16M4 12h16',
  wallet:
    'M20 8V5L5 7a2 2 0 0 1 0-4l12-1v3M3 5v14q0 2 2 2h16V8H5M21 12h-5a2.4 2.4 0 0 0 0 5h5',
  search: 'M17 10a7 7 0 1 0-14 0a7 7 0 1 0 14 0m-2 5 6 6',
  heart: 'M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  x: 'M5 5l14 14M5 19 19 5',
  pin: 'M12 22Q-4 4 12 2q16 2 0 20M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bag: 'M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4',
};

export interface HomeGlyph117Props {
  icon: HomeGlyph117Icon;
  color: string;
  size?: number;
  filled?: boolean;
}

export function HomeGlyph117({
  icon,
  color,
  size = 22,
  filled = false,
}: HomeGlyph117Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessible={false}
    >
      <Path
        d={GLYPH_PATHS[icon]}
        stroke={color}
        fill={filled ? color : 'none'}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth={1.55}
      />
    </Svg>
  );
}
