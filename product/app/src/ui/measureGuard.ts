/**
 * One opening of the confirm window re-measures its control several times. `stop` closes that opening: a measure that was
 * already asked and answers later (after closing, or after the window reopened) writes nothing (#387).
 */
export function guardedMeasure<T>(measure: (done: (next: T) => void) => void, apply: (next: T) => void) {
  let current = true;
  return {
    run: () => measure((next) => { if (current) apply(next); }),
    stop: () => { current = false; },
  };
}
