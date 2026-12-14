// Line icons (always shown with a text label) and the flat flowers of the deck, used where a bouquet has no photo yet.
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { color } from './theme';

export type IconName =
  | 'cotizar' | 'cotizaciones' | 'pedidos' | 'clientes' | 'catalogo' | 'ajustes' | 'mas' | 'menu' | 'back' | 'search' | 'check' | 'plus' | 'minus'
  | 'camera' | 'chevron' | 'whatsapp' | 'message' | 'phone' | 'pencil' | 'lock' | 'cloud' | 'file' | 'tag' | 'bow' | 'image';

const PATHS: Record<IconName, string[]> = {
  cotizar: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h6M9 16h4'],
  cotizaciones: ['M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z', 'M8 9h8M8 13h8M8 17h5'],
  pedidos: ['M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z', 'M3.5 10h17M8 3v4M16 3v4'],
  clientes: ['M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z', 'M5.5 20v-1a6.5 6.5 0 0 1 13 0v1'],
  catalogo: [
    'M12 11.4V21', 'M12 6.6c0-2 1-3.6 2.6-3.6s2 2.3.6 3.8', 'M12 6.6c0-2-1-3.6-2.6-3.6s-2 2.3-.6 3.8',
    'M14.3 9.6c1.9.4 3.2 1.6 2.9 3.1s-2.5 1.4-3.6.2', 'M9.7 9.6c-1.9.4-3.2 1.6-2.9 3.1s2.5 1.4 3.6.2',
    'M12 17c-2-2.2-4-2.4-5.5-1.8', 'M12 18.5c1.8-1.8 3.6-2 5-1.4',
  ],
  ajustes: ['M10 3h4l.6 2.8 2 .9 2.5-1.4 2 3.4-2 2v2.6l2 2-2 3.4-2.5-1.4-2 .9L14 21h-4l-.6-2.8-2-.9-2.5 1.4-2-3.4 2-2v-2.6l-2-2 2-3.4 2.5 1.4 2-.9z', 'M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z'],
  mas: ['M5 12h.01M12 12h.01M19 12h.01'],
  // ⋮: the rare actions of a whole screen (08, «Menú ⋮», P-33).
  menu: ['M12 5h.01M12 12h.01M12 19h.01'],
  back: ['M15 5l-7 7 7 7'],
  search: ['M16 16l4 4', 'M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0'],
  check: ['M5 12.5l4.2 4L19 7'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  camera: ['M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.5-2h5L16 6h1.5A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z', 'M9 12.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  chevron: ['M9 5l7 7-7 7'],
  whatsapp: ['M4 20l1.3-4A8 8 0 1 1 8.4 19z', 'M9 9.5c.3 2.5 2.2 4.4 4.7 4.8l1.3-1.2 1.8.8'],
  message: ['M3.5 6.5A2.5 2.5 0 0 1 6 4h12a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18 17h-7.5L6 21v-4a2.5 2.5 0 0 1-2.5-2.5z'],
  phone: ['M7 3h2.5l1.6 4.6L8.9 9.2a12 12 0 0 0 5.9 5.9l1.6-2.2L21 14.5V17a4 4 0 0 1-4 4C9.3 21 3 14.7 3 7a4 4 0 0 1 4-4Z'],
  pencil: ['M4 16l-1 5 5-1L21 7l-4-4Z', 'M14 6l4 4'],
  lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  cloud: ['M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.5 4.25 4.25 0 0 0 7 18z'],
  file: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 13l2 2 4-4'],
  tag: ['M3 12V4h8l9 9-8 8z', 'M7.5 8.5h.01'],
  bow: ['M12 11C7 5 2 6 3 10c1 3 5 4 9 1 4 3 8 2 9-1 1-4-4-5-9 1Z', 'M12 12c0 3-2 5-5 6m5-6c0 3 2 5 5 6'],
  // A photo from the phone's gallery: the camera's rounded frame with a hill and a sun (#120, photo options B).
  image: ['M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z', 'M4 16.5l4.5-4.5 4 4 2.5-2.5 5 5', 'M14.5 9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
};

export function Icon({ name, size = 22, tint = color.ink, weight = 1.8 }: { name: IconName; size?: number; tint?: string; weight?: number }) {
  const dots = name === 'mas' || name === 'menu';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={tint} strokeWidth={dots ? 3.2 : weight} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

// ---- Flat flowers in the style of the deck (petals in layers with a gold center) ----

type Palette = readonly [string, string, string, string];
const PALETTES = {
  blush: [['#F4D9D6', '#E9B9B4', '#D99A94', '#C9A227'], ['#FBEDE8', '#F1D2CB', '#E4B1A8', '#C9A227']],
  cream: [['#F3EEE4', '#E3D8C5', '#CDBB9C', '#C9A227'], ['#FFFDF9', '#ECE3D3', '#D6C6A8', '#C9A227']],
  rose: [['#D97B7B', '#C25A5D', '#A8444A', '#7A2E33'], ['#E9A0A0', '#D27A7E', '#B95A61', '#7A2E33']],
} as const satisfies Record<string, readonly [Palette, Palette]>;
export type BouquetKind = 'blush' | 'cream' | 'rose' | 'sun';

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function Flower({ x, y, r, palette, rnd }: { x: number; y: number; r: number; palette: Palette; rnd: () => number }) {
  const outer = Array.from({ length: 5 }, (_, k) => (k / 5) * Math.PI * 2 + rnd());
  const inner = Array.from({ length: 5 }, (_, k) => (k / 5) * Math.PI * 2 + 0.6);
  return (
    <>
      {outer.map((a, k) => <Circle key={`o${k}`} cx={x + Math.cos(a) * r * 0.55} cy={y + Math.sin(a) * r * 0.55} r={r * 0.55} fill={palette[0]} />)}
      {inner.map((a, k) => <Circle key={`i${k}`} cx={x + Math.cos(a) * r * 0.32} cy={y + Math.sin(a) * r * 0.32} r={r * 0.36} fill={palette[1]} />)}
      <Circle cx={x} cy={y} r={r * 0.3} fill={palette[2]} />
      <Circle cx={x} cy={y} r={r * 0.12} fill={palette[3]} />
    </>
  );
}

function Sunflower({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      {Array.from({ length: 14 }, (_, k) => (
        <Ellipse key={k} cx={x} cy={y - r * 0.62} rx={r * 0.17} ry={r * 0.42} fill="#D9AE2C" rotation={(k / 14) * 360} origin={`${x}, ${y}`} />
      ))}
      <Circle cx={x} cy={y} r={r * 0.42} fill="#7A5A12" />
    </>
  );
}

/** A deterministic illustrated bouquet: the same seed always draws the same flowers. */
export function Bouquet({ kind = 'blush', seed = 7, width = 160, height = 128 }: { kind?: BouquetKind; seed?: number; width?: number; height?: number }) {
  const rnd = seeded(seed);
  const cx = width / 2;
  const top = height * 0.18;
  const R = Math.min(width, height) * 0.36;
  const leaves = Array.from({ length: 9 }, (_, k) => ({ k, x: cx + (rnd() - 0.5) * R * 2.2, y: top + R * 0.9 + (rnd() - 0.5) * R * 0.9, rot: (rnd() - 0.5) * 120 }));
  const count = kind === 'sun' ? 5 : 11;
  const flowers = Array.from({ length: count }, (_, k) => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R * 0.78;
    return { k, x: cx + Math.cos(a) * d, y: top + R * 0.75 + Math.sin(a) * d * 0.62, r: R * (kind === 'sun' ? 0.34 : 0.24 + rnd() * 0.06) };
  });
  const palette: readonly [Palette, Palette] = PALETTES[kind === 'sun' ? 'blush' : kind];
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Rect width={width} height={height} fill={kind === 'sun' ? '#F2EAD8' : color.photo} />
      <Ellipse cx={cx} cy={height * 0.96} rx={width * 0.34} ry={height * 0.05} fill="rgba(46,74,99,0.08)" />
      <Path d={`M ${cx - R * 1.1} ${height * 0.46} L ${cx + R * 1.1} ${height * 0.46} L ${cx + R * 0.28} ${height * 0.95} L ${cx - R * 0.28} ${height * 0.95} Z`} fill={kind === 'sun' ? '#D8C4A0' : '#EADBD0'} />
      {leaves.map((leaf) => (
        <Ellipse key={`l${leaf.k}`} cx={leaf.x} cy={leaf.y} rx={R * 0.14} ry={R * 0.36} fill={leaf.k % 2 ? color.sage : '#5E6E54'} rotation={leaf.rot} origin={`${leaf.x}, ${leaf.y}`} />
      ))}
      {flowers.map((flower) => (kind === 'sun'
        ? <Sunflower key={`f${flower.k}`} x={flower.x} y={flower.y} r={flower.r} />
        : <Flower key={`f${flower.k}`} x={flower.x} y={flower.y} r={flower.r} palette={palette[flower.k % 2] ?? palette[0]} rnd={rnd} />))}
    </Svg>
  );
}

/** Corner flowers of the brand bar, like the ones in MACA's Instagram posts. */
export function BrandFlowers() {
  const rnd = seeded(3);
  return (
    <Svg width={150} height={110} viewBox="0 0 150 110" aria-hidden>
      <Flower x={60} y={60} r={30} palette={PALETTES.cream[1]} rnd={rnd} />
      <Flower x={112} y={34} r={20} palette={PALETTES.cream[0]} rnd={rnd} />
      <Ellipse cx={26} cy={84} rx={9} ry={22} fill="#5E6E54" rotation={40} origin="26, 84" />
    </Svg>
  );
}

/**
 * A loose flower or supply where it has no photo yet, by its kind: one stem, a few leaves, a bow or a tag. Never a
 * wrapped bouquet, so a ribbon or a paper does not look like a finished arrangement (#120, D-06, alternative A).
 */
export function MaterialArt({ kind, compact = false }: { kind: string; compact?: boolean }) {
  if (kind === 'insumo' || kind === 'adicional') {
    return <Icon name={kind === 'insumo' ? 'bow' : 'tag'} size={compact ? 34 : 46} weight={1.5} />;
  }
  const width = compact ? 64 : 110;
  const height = compact ? 64 : 98;
  if (kind === 'follaje') {
    return (
      <Svg width={width} height={height} viewBox="0 0 110 96" fill="none" aria-hidden>
        <Path d="M36 82 C46 62, 58 42, 72 18" stroke="#5E6E54" strokeWidth={2} strokeLinecap="round" />
        <Ellipse cx={44} cy={62} rx={6} ry={14} rotation={-38} origin="44, 62" fill={color.sage} />
        <Ellipse cx={62} cy={56} rx={6} ry={14} rotation={36} origin="62, 56" fill="#5E6E54" />
        <Ellipse cx={53} cy={40} rx={6} ry={13} rotation={-34} origin="53, 40" fill="#5E6E54" />
        <Ellipse cx={70} cy={36} rx={5.5} ry={12.5} rotation={38} origin="70, 36" fill={color.sage} />
        <Ellipse cx={72} cy={19} rx={5} ry={11} rotation={14} origin="72, 19" fill={color.sage} />
      </Svg>
    );
  }
  return (
    <Svg width={width} height={height} viewBox="0 0 110 98" fill="none" aria-hidden>
      <Path d="M48 86 C51 68, 54 54, 56 38" stroke="#5E6E54" strokeWidth={2.2} strokeLinecap="round" />
      <Ellipse cx={44} cy={64} rx={5.5} ry={13} rotation={-36} origin="44, 64" fill={color.sage} />
      <Ellipse cx={63} cy={58} rx={5.5} ry={13} rotation={34} origin="63, 58" fill="#5E6E54" />
      <Flower x={56} y={33.5} r={18} palette={PALETTES.blush[0]} rnd={seeded(7)} />
    </Svg>
  );
}

/** A stable bouquet style for a bouquet id, so each one keeps its look until it has a photo. */
export function bouquetFor(id: string): { kind: BouquetKind; seed: number } {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) % 100_000;
  const kinds: BouquetKind[] = ['rose', 'blush', 'cream', 'sun'];
  return { kind: kinds[hash % kinds.length] ?? 'blush', seed: (hash % 97) + 3 };
}
