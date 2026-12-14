// P-42 (#348): the wide-screen layout. From 1024 px the five tabs leave the bottom bar and become a rail in the left
// margin of the 720 px reading column (P-36), so the column stays where it was and a phone never changes.
export const SIDE_NAV_FROM = 1024;
export const SIDE_NAV_MAX = 220;

/** Width of the rail for a window this wide, or 0 when the tabs stay at the bottom. */
export function sideNavWidth(windowWidth: number, column = 720): number {
  if (windowWidth < SIDE_NAV_FROM) return 0;
  return Math.min(SIDE_NAV_MAX, Math.floor((windowWidth - column) / 2));
}
