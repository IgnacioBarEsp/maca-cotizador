import { describe, expect, it } from 'vitest';
import { guardedMeasure } from './measureGuard';

describe('guardedMeasure', () => {
  it('applies an answer that arrives while the opening is current', () => {
    const answers: Array<(next: number) => void> = [];
    const applied: number[] = [];
    const guard = guardedMeasure<number>((done) => answers.push(done), (next) => applied.push(next));
    guard.run();
    answers[0]?.(7);
    expect(applied).toEqual([7]);
  });

  it('drops an answer asked before the window closed, so it never lands on the next opening', () => {
    const answers: Array<(next: number) => void> = [];
    const applied: number[] = [];
    const first = guardedMeasure<number>((done) => answers.push(done), (next) => applied.push(next));
    first.run();
    first.stop();
    const second = guardedMeasure<number>((done) => answers.push(done), (next) => applied.push(next));
    second.run();
    answers[0]?.(111); // late answer of the first opening
    answers[1]?.(222);
    expect(applied).toEqual([222]);
  });
});
