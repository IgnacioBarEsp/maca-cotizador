// Tokens del canon web v1.18 del taller (#643): valores exactos de día y noche del kit, duraciones,
// curvas, radios y familias. Solo se declaran como capa lista; ninguna ruta actual usa estos nombres.
export const KIT_LAYER = 'kit118';

export const KIT_TIMES = {
  tap: 120,
  ui: 180,
  nav: 220,
  capa: 260,
  largo: 400,
  fiesta: 800,
} as const;

export const KIT_EASE = {
  out: 'cubic-bezier(.2,.8,.2,1)',
  io: 'cubic-bezier(.4,0,.6,1)',
} as const;

export const KIT_RADII = {
  control: '10px',
  button: '14px',
  card: '18px',
  sheet: '24px',
} as const;

export const KIT_FONTS = {
  serif: '"Serif","MCaslon",Georgia,serif',
  sans: '"Sans","MFranklin","Segoe UI",system-ui,sans-serif',
} as const;

/** Rejilla v1.18: 8 pasos de espaciado, inactivos hasta que una vista los consuma. */
export const KIT_SPACE = {
  '--s1': '4px',
  '--s2': '8px',
  '--s3': '12px',
  '--s4': '16px',
  '--s5': '20px',
  '--s6': '24px',
  '--s7': '32px',
  '--s8': '40px',
} as const;

/** Escala tipográfica v1.18: 9 pasos, inactivos hasta que una vista los consuma. */
export const KIT_TYPE = {
  '--fs-title': '32px',
  '--fs-money': '28px',
  '--fs-sect': '22px',
  '--fs-t3': '20px',
  '--fs-head': '17px',
  '--fs-body': '16px',
  '--fs-sub': '15px',
  '--fs-foot': '13px',
  '--fs-cap': '12px',
} as const;

export const KIT_DAY_TOKENS = {
  '--k-bg': '#fbf8f1',
  '--k-bgimg':
    'radial-gradient(43% 30rem at 21% 0,#f2dcb980,#f2dcb900 94%),radial-gradient(58% 30rem at 89% 0,#dbeaf2c0,#dbeaf200 90%),linear-gradient(180deg,#fffcf6,#f7f2e8 70rem)',
  '--k-grain':
    'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'180\' height=\'180\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.8\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
  '--k-ink': '#183551',
  '--k-dim': '#516173',
  '--k-rule': '#e1d9ca',
  '--k-rule2': '#8e8474',
  '--k-edge': '#778692',
  '--k-field': '#fffdf7',
  '--k-fill': 'linear-gradient(155deg,#2c5475,#173654 78%)',
  '--k-fillInk': '#fffef9',
  '--k-fillShadow': '0 2px 4px #17365529,0 7px 14px -9px #1736556b',
  '--k-link': '#204766',
  '--k-gold': '#805110',
  '--k-green': '#286048',
  '--k-red': '#972e31',
  '--k-dangerInk': '#fffef9',
  '--k-selBg': '#f5ebd5',
  '--k-sel': '#95652a',
  '--k-hover': '#f3ede2',
  '--k-raised': '#fffdf8',
  '--k-raisedImg': 'linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7)',
  '--k-scrim': '#18283a6b',
  '--k-sheetShadow': '0 -12px 32px -10px #18355155',
  '--k-toast': '#183551',
  '--k-toastInk': '#fffef9',
  '--k-toastLink': '#f6dca8',
  '--k-vR': '#e07f98',
  '--k-vG': '#6f9d72',
  '--k-vK': '#d6a35f',
  '--k-vO': '#f0a23a',
  '--k-vB': '#7fa3c9',
  '--k-vC': '#a9c7dd',
  '--t-tap': `${KIT_TIMES.tap}ms`,
  '--t-ui': `${KIT_TIMES.ui}ms`,
  '--t-nav': `${KIT_TIMES.nav}ms`,
  '--t-capa': `${KIT_TIMES.capa}ms`,
  '--t-largo': `${KIT_TIMES.largo}ms`,
  '--t-fiesta': `${KIT_TIMES.fiesta}ms`,
  '--ease-out': KIT_EASE.out,
  '--ease-io': KIT_EASE.io,
  '--k-rCtl': KIT_RADII.control,
  '--k-rBtn': KIT_RADII.button,
  '--k-rCard': KIT_RADII.card,
  '--k-rSheet': KIT_RADII.sheet,
  '--k-serif': KIT_FONTS.serif,
  '--k-sans': KIT_FONTS.sans,
  ...KIT_SPACE,
  ...KIT_TYPE,
} as const;

export const KIT_NIGHT_TOKENS = {
  '--k-bg': '#16232d',
  '--k-bgimg':
    'radial-gradient(70% 32rem at 0 0,#243e4e,#16232d00),radial-gradient(57% 32rem at 100% 0,#372e2a,#16232d00)',
  '--k-grain':
    'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'180\' height=\'180\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.8\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
  '--k-ink': '#f2e6d2',
  '--k-dim': '#cdc6b8',
  '--k-rule': '#3b4f5c',
  '--k-rule2': '#8e8474',
  '--k-edge': '#90a2aa',
  '--k-field': '#1c2c38',
  '--k-fill': 'linear-gradient(150deg,#f3e6d2,#e6d3b3)',
  '--k-fillInk': '#16232d',
  '--k-fillShadow': 'none',
  '--k-link': '#c8dfee',
  '--k-gold': '#efc17b',
  '--k-green': '#a9d8b7',
  '--k-red': '#ffb5a8',
  '--k-dangerInk': '#351c1c',
  '--k-selBg': '#38302b',
  '--k-sel': '#efc17b',
  '--k-hover': '#20323f',
  '--k-raised': '#263946',
  '--k-raisedImg': 'linear-gradient(115deg,#263946,#202e39 66%,#302f31)',
  '--k-scrim': '#05090dcc',
  '--k-sheetShadow': '0 -12px 32px -10px #000000a6',
  '--k-toast': '#0b141b',
  '--k-toastInk': '#f2e6d2',
  '--k-toastLink': '#c8dfee',
  '--k-vR': '#f0a3b6',
  '--k-vG': '#9cc79e',
  '--k-vK': '#e8c08a',
  '--k-vO': '#f6bf6b',
  '--k-vB': '#a9c3e0',
  '--k-vC': '#8fb3cf',
} as const;

function cssDeclarations(tokens: Record<string, string>): string {
  return Object.entries(tokens)
    .map(([name, value]) => `${name}:${value};`)
    .join('');
}

/** Capa aislada lista para las fases visibles: declara nombres, no aplica estilos a rutas actuales. */
export const kit118Layer = `@layer ${KIT_LAYER}{html.kit{${cssDeclarations(KIT_DAY_TOKENS)}}html.kit.night{${cssDeclarations(KIT_NIGHT_TOKENS)}}}`;
