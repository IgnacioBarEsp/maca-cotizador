import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SIDE_NAV_FROM, sideNavWidth } from './wide';

const kit = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
const root = readFileSync(join(__dirname, '../shell/Root.tsx'), 'utf8');

describe('P-42 (#348): tabs as a rail on a wide screen', () => {
  it('keeps the bottom tabs on a phone and a tablet', () => {
    for (const width of [320, 360, 412, 768, 1023]) expect(sideNavWidth(width)).toBe(0);
  });

  it('puts the rail in the margin of the 720 px column from 1024 px', () => {
    expect(SIDE_NAV_FROM).toBe(1024);
    expect(sideNavWidth(1024)).toBe(152);
    expect(sideNavWidth(1280)).toBe(220);
    expect(sideNavWidth(1440)).toBe(220);
    // The rail never reaches the column: column and rail fit in the window.
    for (const width of [1024, 1100, 1280, 1440, 1920]) expect(720 + 2 * sideNavWidth(width)).toBeLessThanOrEqual(width);
  });

  it('the shell picks one navigation by width and the rail lives outside the column, without a box', () => {
    expect(root).toContain('const rail = sideNavWidth(useWindowDimensions().width, READING_WIDTH);');
    expect(root).toContain('<TabNav items={TABS}');
    expect(root).not.toContain('<BottomNav items={TABS}');
    const style = /^\s*sideNav:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
    expect(style).toContain("right: '100%'");
    expect(style).not.toMatch(/backgroundColor|borderWidth|shadow/);
    expect(kit).toContain('aria-orientation="vertical"');
  });
});

describe('#381: the house window fits or scrolls on the web at 200 %', () => {
  const window = kit.split('export function ConfirmWindow')[1]?.split('\nexport ')[0] ?? '';
  it('reads the browser text size, not fontScale', () => {
    expect(window).toContain('const textScale = useTextScale();');
    expect(window).toContain('const scale = Math.max(1, textScale);');
    expect(window).not.toContain('screen.fontScale');
  });

  it('is never taller than the screen and scrolls what does not fit', () => {
    expect(window).toContain('const room = screen.height - 2 * space.lg;');
    expect(window).toContain('const height = Math.min(room, choices.length * TARGET * scale');
    expect(window).toContain('Math.min(upwards ? above : below, screen.height - space.lg - height)');
    expect(window).toMatch(/<ScrollView bounces=\{false\} style=\{\{ maxHeight: room - 2 \* space\.xs \}\}>/);
  });
});
