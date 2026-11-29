import { describe, expect, it } from 'vitest';
import { canAnimatePress, noticeAppearance, noticeDuration } from './motion';
import { motion } from './theme';

describe('feedback de movimiento', () => {
  it('usa la escala y curva de pulsación solo en controles elegibles', () => {
    expect(canAnimatePress({ reduced: false, tab: false })).toBe(true);
    expect(motion.pressScale).toBe(0.97);
    expect(motion.press).toBe(120);
    expect(motion.pressCurve).toEqual([0.23, 1, 0.32, 1]);
    expect(motion.release).toBeLessThan(motion.press);
  });

  it.each([
    { reduced: true },
    { instant: true },
    { tab: true },
    { wide: true },
    { disabled: true },
  ])('evita escalar con %j', (options) => {
    expect(canAnimatePress({ reduced: false, tab: false, ...options })).toBe(false);
  });

  it('con movimiento reducido, el aviso solo cambia opacidad hasta 150 ms', () => {
    expect(noticeDuration(true)).toBe(150);
    expect(noticeAppearance(0.4, true)).toEqual({ opacity: 0.4 });
    expect(motion.noticeExit).toBe(150);
  });

  it('aplica el avance actual de la entrada aunque cambie el contenido del aviso', () => {
    expect(noticeDuration(false)).toBe(200);
    expect(noticeAppearance(0, false)).toEqual({ opacity: 0, transform: [{ translateY: 8 }] });
    expect(noticeAppearance(0.5, false)).toEqual({ opacity: 0.5, transform: [{ translateY: 4 }] });
    expect(noticeAppearance(1, false)).toEqual({ opacity: 1, transform: [{ translateY: 0 }] });
  });
});
