// P-42 (#348): the wide-screen layout. From 1024 px the five tabs leave the bottom bar and become a rail to the left of
// the 720 px reading column (P-36). Ronda 2 (Gemini, Blocker): three tracks, like
// `minmax(208px, 1fr) minmax(0, 720px) minmax(24px, 1fr)`. The left track holds 16 px of margin, a 168 px rail and a
// 24 px gutter, so the rail never touches the column; from 1160 px the column is centered exactly as in P-36.
export const SIDE_NAV_FROM = 1024;
export const RAIL = 168;
export const RAIL_GUTTER = 24;
export const LEFT_TRACK_MIN = 16 + RAIL + RAIL_GUTTER;
export const RIGHT_TRACK_MIN = 24;

/** Width the rail takes with its gutter for a window this wide, or 0 when the tabs stay at the bottom. */
export function sideNavWidth(windowWidth: number): number {
  return windowWidth < SIDE_NAV_FROM ? 0 : RAIL + RAIL_GUTTER;
}

/** Where the reading column sits on a wide screen, or null when it stays centered as on a phone or a tablet. */
export function wideColumn(windowWidth: number, column = 720): { left: number; width: number } | null {
  if (windowWidth < SIDE_NAV_FROM) return null;
  const left = Math.max(LEFT_TRACK_MIN, Math.floor((windowWidth - column) / 2));
  return { left, width: Math.min(column, windowWidth - left - RIGHT_TRACK_MIN) };
}
