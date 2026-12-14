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

// #352 (P-39): the tutorial of Precios y descuentos. One mark in this phone's meta, like `firstTip`.
export const PRICING_TUTORIAL_META = 'tutorialPrecios';

/** Seen once the meta says «si»; what memory knew survives the store change of a sign-in. */
export function tutorialSeenFromMeta(value: string | null, now: boolean | null): boolean {
  return value === 'si' || (now ?? false);
}

export interface PricingTutorialGate {
  /** null while the meta loads. */
  seen: boolean | null;
  /** Opened from Ayuda › «Volver a ver». */
  replay: boolean;
  /** Precios can be changed: there is an account and nothing is saving. */
  editable: boolean;
  /** The one tip on Cotizar is still waiting: only one notice at a time in the whole app. */
  firstTipPending: boolean;
  /** A price conflict or failure waits for her review: the tutorial waits too. */
  pendingReview: boolean;
}

/** The tutorial shows when asked from Ayuda, or the first time Precios is editable and no other notice waits. */
export function pricingTutorialOn(gate: PricingTutorialGate): boolean {
  if (gate.replay) return true;
  if (gate.seen !== false) return false;
  return gate.editable && !gate.firstTipPending && !gate.pendingReview;
}

/** «Entendido» marks it as seen only when it opened by itself; a replay from Ayuda or a view without account never does. */
export function pricingTutorialMarks(gate: Pick<PricingTutorialGate, 'replay' | 'editable'>): boolean {
  return !gate.replay && gate.editable;
}
