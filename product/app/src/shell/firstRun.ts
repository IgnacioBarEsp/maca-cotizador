// #137 (P-32): when the first-use welcome shows. Pure, so the rules are tested apart from the session hook.

/** What this phone's meta says: the welcome was seen, and the one tip on Cotizar is still pending. */
export type WelcomeState = { seen: boolean; tip: boolean };

/** «si» once the welcome was seen on this phone; the first tip on Cotizar, «si» until «Entendido». */
export const WELCOME_META = 'welcomeSeen';
export const FIRST_TIP_META = 'firstTip';

/**
 * Reads the two marks of the store that just opened. A phone with an account never counts as new, and what was
 * already known in memory survives the store change of a sign-in.
 */
export function welcomeFromMeta(seen: string | null, tip: string | null, linkedCode: string | null | undefined, now: WelcomeState | null): WelcomeState {
  return {
    seen: seen === 'si' || Boolean(linkedCode) || (now?.seen ?? false),
    tip: tip === 'si' || (now?.tip ?? false),
  };
}

/** The welcome shows when asked from Ayuda, or the first time on a phone without an account once the meta is read. */
export function welcomeIsOpen(state: WelcomeState | null, linkedCode: string | null | undefined, replay: boolean): boolean {
  if (replay) return true;
  return state !== null && !state.seen && !linkedCode;
}
