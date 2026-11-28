import { describe, expect, it } from 'vitest';
import { canAnimatePress, noticeEntrance } from './motion';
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
    expect(noticeEntrance(true)).toEqual({
      animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
      animationDuration: 150,
    });
    expect(motion.noticeExit).toBe(150);
  });

  it('sin reducción, el aviso entra con opacidad y un ascenso de 8 px en 200 ms', () => {
    expect(noticeEntrance(false)).toEqual({
      animationName: {
        from: { opacity: 0, transform: [{ translateY: 8 }] },
        to: { opacity: 1, transform: [{ translateY: 0 }] },
      },
      animationDuration: 200,
    });
  });
});
