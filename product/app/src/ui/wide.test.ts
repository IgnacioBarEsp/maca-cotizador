import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEFT_TRACK_MIN, RAIL, SIDE_NAV_FROM, sideNavWidth, wideColumn } from './wide';

const kit = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
const root = readFileSync(join(__dirname, '../shell/Root.tsx'), 'utf8');

describe('P-42 (#348): tabs as a rail on a wide screen', () => {
  it('keeps the bottom tabs on a phone and a tablet', () => {
    for (const width of [320, 360, 412, 768, 1023]) {
      expect(sideNavWidth(width)).toBe(0);
      expect(wideColumn(width)).toBeNull();
    }
  });

  it('three tracks from 1024 px: 208 px for the rail, the column, and at least 24 px on the right (ronda 2)', () => {
    expect(SIDE_NAV_FROM).toBe(1024);
    expect(LEFT_TRACK_MIN).toBe(208);
    expect(sideNavWidth(1024)).toBe(RAIL + 24);
    expect(wideColumn(1024)).toEqual({ left: 208, width: 720 });
    expect(wideColumn(1100)).toEqual({ left: 208, width: 720 });
    expect(wideColumn(1280)).toEqual({ left: 280, width: 720 });
    expect(wideColumn(1440)).toEqual({ left: 360, width: 720 });
    for (const width of [1024, 1060, 1100, 1159, 1160, 1280, 1440, 1920]) {
      const column = wideColumn(width)!;
      expect(column.left - sideNavWidth(width)).toBeGreaterThanOrEqual(16);
      expect(width - column.left - column.width).toBeGreaterThanOrEqual(24);
    }
  });

  it('the shell draws the rail first, outside the column, without a box', () => {
    expect(root).toContain('{rail > 0 && !hideTabs && <SideNav items={TABS}');
    expect(root.indexOf('<SideNav items={TABS}')).toBeLessThan(root.indexOf('<TabNav items={TABS}'));
    expect(root).not.toContain('<BottomNav items={TABS}');
    const style = /^\s*sideNav:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
    expect(style).toContain("right: '100%'");
    expect(style).not.toMatch(/backgroundColor|borderWidth|shadow/);
    expect(kit).toContain('aria-orientation="vertical"');
    expect(kit).toContain("dataSet: { macaRail: 'true' }");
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
    expect(window).toContain('const height = laidOut ?? choices.length * TARGET * scale');
    expect(window).toContain('maxHeight: room');
    expect(window).toContain('Math.min(upwards ? above : below, screen.height - space.lg - height)');
    expect(window).toMatch(/<ScrollView bounces=\{false\} style=\{\{ maxHeight: room - 2 \* space\.xs \}\}>/);
  });
});
