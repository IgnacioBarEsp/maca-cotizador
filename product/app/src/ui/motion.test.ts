import { describe, expect, it } from 'vitest';
import { canAnimatePress, noticeAppearance, noticeEntrance, noticeExit, prefersReducedMotion } from './motion';
import { motion } from './theme';

describe('feedback de movimiento', () => {
  it('respeta la reducción de movimiento del teléfono o de Preferencias', () => {
    expect(prefersReducedMotion(false, 'sistema')).toBe(false);
    expect(prefersReducedMotion(true, 'sistema')).toBe(true);
    expect(prefersReducedMotion(false, 'reducido')).toBe(true);
    expect(prefersReducedMotion(true, 'reducido')).toBe(true);
  });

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

  it('con movimiento reducido, la entrada solo cambia opacidad durante 150 ms', () => {
    expect(noticeEntrance(true)).toEqual({ target: 1, duration: 150 });
    expect(noticeAppearance(0.4, true)).toEqual({ opacity: 0.4 });
  });

  it('al cambiar el texto a media entrada, el aviso sigue desde el avance actual', () => {
    const entrance = noticeEntrance(false);
    expect(entrance).toEqual({ target: 1, duration: 200 });
    expect(noticeAppearance(0.5, false)).toEqual({ opacity: 0.5, transform: [{ translateY: 4 }] });
    expect(noticeAppearance(entrance.target, false)).toEqual({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  it('al desmontar a media entrada, la salida empieza en ese mismo cuadro y baja a cero', () => {
    expect(noticeExit(0.37, false)).toEqual({
      initialValues: noticeAppearance(0.37, false),
      target: 0,
      duration: 150,
    });
    expect(noticeExit(0.37, true).initialValues).toEqual({ opacity: 0.37 });
  });
});
