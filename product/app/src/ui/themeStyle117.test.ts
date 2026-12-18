import { describe, expect, it } from 'vitest';
import { themeStyle117 } from './themeStyle117';

const NIGHT_VALUES: Record<string, string> = {
  '--ink': '#f2e6d2',
  '--fine': '#c1cfce',
  '--accent': '#efc17b',
  '--sage': '#a9d8b7',
  '--rose': '#ffb5a8',
  '--edge': '#90a2aa',
  '--base': '#16232d',
  '--layer': '#20323f',
  '--field': '#1c2c38',
  '--tint': '#38302b',
  '--rule': '#556976',
  '--blue': '#c8dfee',
  '--focus': '#c8dfee',
  '--action': 'linear-gradient(150deg,#f3e6d2,#e6d3b3)',
};

type Rule = { selector: string; declarations: Record<string, string> };

function blocksOf(css: string): Array<{ prelude: string; body: string }> {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks: Array<{ prelude: string; body: string }> = [];
  let i = 0;
  while (i < clean.length) {
    const brace = clean.indexOf('{', i);
    if (brace < 0) break;
    const prelude = clean.slice(i, brace).trim().replace(/\s+/g, ' ');
    let depth = 1;
    let j = brace + 1;
    while (j < clean.length && depth > 0) {
      if (clean[j] === '{') depth += 1;
      else if (clean[j] === '}') depth -= 1;
      j += 1;
    }
    blocks.push({ prelude, body: clean.slice(brace + 1, j - 1) });
    i = j;
  }
  return blocks;
}

function rulesOf(css: string): Rule[] {
  const rules: Rule[] = [];
  for (const block of blocksOf(css)) {
    if (block.prelude.startsWith('@media')) {
      rules.push(...rulesOf(block.body));
      continue;
    }
    const declarations: Record<string, string> = {};
    for (const part of block.body.split(';')) {
      const colon = part.indexOf(':');
      if (colon < 0) continue;
      const property = part.slice(0, colon).trim();
      const value = part.slice(colon + 1).replace(/!important/g, '').trim();
      if (property) declarations[property] = value;
    }
    rules.push({ selector: block.prelude, declarations });
  }
  return rules;
}

function resolve(value: string): string {
  return value.replace(/var\((--[a-z0-9-]+)\)/gi, (whole, name: string) => NIGHT_VALUES[name] ?? whole);
}

function channel(hex: string, index: number): number {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((part) => part + part).join('') : raw;
  return parseInt(full.slice(index, index + 2), 16) / 255;
}

function luminance(hex: string): number {
  const [r, g, b] = [channel(hex, 0), channel(hex, 2), channel(hex, 4)].map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const first = luminance(a);
  const second = luminance(b);
  const light = Math.max(first, second);
  const dark = Math.min(first, second);
  return (light + 0.05) / (dark + 0.05);
}

function hexesOf(value: string): string[] {
  return Array.from(value.matchAll(/#[0-9a-f]{3,8}\b/gi), (match) => match[0]);
}

const KNOWN_NIGHT_SURFACES: ReadonlyArray<readonly [string, string]> = [
  ['recibo papel', '.rcptPaper117'],
  ['cerrar recibo', '.rcptClose117'],
  ['error de pago', '.payErr'],
  ['etiqueta dorada', '.tag.gold'],
  ['etiqueta verde', '.tag.green'],
  ['miniatura de ramo', '.beThumb'],
  ['hoja de extras', '.extra117-dialog-card'],
  ['fila de extra', '.extra117-row'],
  ['botón mini', '.extra117-mini'],
  ['cerrar extra', '.extra117-close'],
  ['preset de extra', '.extra117-preset'],
  ['opción de extra', '.extra117-choice'],
  ['confirmar extra', '.extra117-btn'],
  ['chip activo de compras', '.buy117 .chip.on'],
  ['chip activo', '.answer117 :is(.chip.on,.chip.active)'],
];

describe('contraste del tema Noche (#548)', () => {
  const rules = rulesOf(themeStyle117);

  it.each(KNOWN_NIGHT_SURFACES)('%s tiene contraste AA (4,5:1) sobre su superficie Noche', (label, selector) => {
    const rule = [...rules].reverse().find((candidate) =>
      candidate.selector.replace(/\s+/g, ' ').includes(selector)
      && candidate.declarations.background !== undefined
      && candidate.declarations.color !== undefined,
    );
    expect(rule, `${label}: falta regla Noche con fondo y texto para ${selector}`).toBeDefined();
    const background = resolve(rule!.declarations.background!);
    const foreground = resolve(rule!.declarations.color!);
    const backgrounds = hexesOf(background);
    const foregrounds = hexesOf(foreground);
    expect(backgrounds.length, `${label}: fondo sin color resoluble (${background})`).toBeGreaterThan(0);
    expect(foregrounds.length, `${label}: texto sin color resoluble (${foreground})`).toBeGreaterThan(0);
    for (const bg of backgrounds) {
      for (const fg of foregrounds) {
        expect(contrast(fg, bg), `${label}: ${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('preferencias y PIN en Noche (#548)', () => {
  const rules = rulesOf(themeStyle117);

  it('aplica fondo, texto y variables de Noche a .prefs548 y .pin548', () => {
    for (const root of ['.prefs548', '.pin548']) {
      const scoped = rules.find((rule) =>
        rule.selector.includes(root)
        && rule.declarations['--base'] === '#16232d'
        && rule.declarations['--ink'] === '#f2e6d2',
      );
      expect(scoped, `${root}: sin variables de Noche`).toBeDefined();
      const surface = rules.find((rule) =>
        rule.selector.includes('html.night body :is(')
        && rule.selector.includes(root)
        && rule.declarations['background-color'] === 'var(--base)'
        && rule.declarations.color === 'var(--ink)',
      );
      expect(surface, `${root}: sin superficie Noche`).toBeDefined();
    }
    expect(themeStyle117).toContain('.prefs548,.pin548');
  });

  it('bordes de controles y foco alcanzan 3:1 en Noche', () => {
    const pairs: Array<[string, string, string]> = [
      ['borde de control sobre campo', NIGHT_VALUES['--edge'] ?? '', NIGHT_VALUES['--field'] ?? ''],
      ['borde de control sobre base', NIGHT_VALUES['--edge'] ?? '', NIGHT_VALUES['--base'] ?? ''],
      ['foco sobre base', NIGHT_VALUES['--focus'] ?? '#c8dfee', NIGHT_VALUES['--base'] ?? ''],
      ['foco sobre campo', NIGHT_VALUES['--focus'] ?? '#c8dfee', NIGHT_VALUES['--field'] ?? ''],
    ];
    for (const [label, foreground, background] of pairs) {
      expect(foreground, label).toMatch(/^#[0-9a-f]{6}$/i);
      expect(background, label).toMatch(/^#[0-9a-f]{6}$/i);
      expect(contrast(foreground, background), `${label}: ${foreground} sobre ${background}`).toBeGreaterThanOrEqual(3);
    }

    for (const selector of ['.prefs548 select', '.pin548-field input', '.pin548-key']) {
      const rule = [...rules].reverse().find((candidate) =>
        candidate.selector.includes(selector)
        && candidate.declarations['border-color'] === 'var(--edge)',
      );
      expect(rule, `${selector}: sin borde --edge en Noche`).toBeDefined();
    }
    const focus = rules.find((rule) =>
      rule.selector.includes('html.night :is(')
      && rule.selector.includes(':focus-visible')
      && rule.selector.includes('.prefs548')
      && rule.selector.includes('.pin548')
      && resolve(rule.declarations['outline-color'] ?? '') === '#c8dfee',
    );
    expect(focus, 'foco Noche de .prefs548/.pin548 sin #c8dfee').toBeDefined();
  });
});

describe('impresión en Noche (#548)', () => {
  it('todas las reglas Noche quedan dentro de @media screen', () => {
    const blocks = blocksOf(themeStyle117);
    const outside = blocks
      .filter((block) => block.prelude !== '@media screen')
      .map((block) => `${block.prelude}{${block.body}}`)
      .join('\n');
    expect(outside).not.toMatch(/html\.night\b/);
    const screens = blocks
      .filter((block) => block.prelude === '@media screen')
      .map((block) => block.body)
      .join('\n');
    expect(screens).toMatch(/html\.night\b/);
    expect(screens).toMatch(/html\.night body\{\s*--ink:#f2e6d2!important/);
  });
});
