import { describe, expect, it } from 'vitest';
import {
  GESTOS_118,
  colorSeguro118,
  debeAbrirIzquierda118,
  debeEjecutarDerecha118,
  decidirMovimiento118,
  ignorarClic118,
  iniciaHorizontal118,
  limiteBandeja118,
  resistenciaDerecha118,
  resistenciaIzquierda118,
  superaCancelacionScroll118,
  tonoValido118,
  umbralDerecha118,
} from './gestosWeb118';

describe('gestosWeb118 · contrato E0 del motor único', () => {
  it('fija los umbrales exactos del canon y pan-y pinch-zoom', () => {
    expect(GESTOS_118.PULSACION_MS).toBe(500);
    expect(GESTOS_118.PRESION_MS).toBe(120);
    expect(GESTOS_118.MOVIMIENTO_CANCELA_PX).toBe(7);
    expect(GESTOS_118.INICIO_DX_PX).toBe(9);
    expect(GESTOS_118.INICIO_RATIO).toBe(1.3);
    expect(GESTOS_118.SCROLL_DY_PX).toBe(10);
    expect(GESTOS_118.ACCION_ANCHO_PX).toBe(76);
    expect(GESTOS_118.BANDEJA_AIRE_PX).toBe(12);
    expect(GESTOS_118.BANDEJA_APERTURA_RATIO).toBe(0.45);
    expect(GESTOS_118.BANDEJA_VELOCIDAD).toBe(-0.35);
    expect(GESTOS_118.BANDEJA_VELOCIDAD_MIN_PX).toBe(28);
    expect(GESTOS_118.DER_BASE_PX).toBe(110);
    expect(GESTOS_118.DER_RATIO).toBe(0.3);
    expect(GESTOS_118.DER_VELOCIDAD).toBe(0.5);
    expect(GESTOS_118.DER_VELOCIDAD_MIN_PX).toBe(48);
    expect(GESTOS_118.CLIC_SUPRESION_MS).toBe(450);
    expect(GESTOS_118.TOUCH_ACTION).toBe('pan-y pinch-zoom');
    expect(GESTOS_118.BORDE_SISTEMA_PX).toBe(20);
  });

  it('inicia solo en horizontal tras 9 px y 1.3 veces el vertical', () => {
    expect(iniciaHorizontal118(9, 0)).toBe(false);
    expect(iniciaHorizontal118(9.1, 0)).toBe(true);
    expect(iniciaHorizontal118(10, 8)).toBe(false);
    expect(iniciaHorizontal118(11, 8)).toBe(true);
    expect(iniciaHorizontal118(-11, 8)).toBe(true);
    expect(iniciaHorizontal118(4, 20)).toBe(false);
  });

  it('prioriza el scroll vertical y cancela sin capturar', () => {
    expect(superaCancelacionScroll118(10, 10)).toBe(false);
    expect(superaCancelacionScroll118(8, 11)).toBe(true);
    expect(superaCancelacionScroll118(11, 5)).toBe(false);
    expect(decidirMovimiento118('espera', 2, 11, true, true)).toBe('cancela');
    expect(decidirMovimiento118('espera', 2, 9, true, true)).toBe('espera');
    expect(decidirMovimiento118('desliza', 50, 0, true, true)).toBe('ignora');
  });

  it('solo activa el lado permitido; derecha es exclusiva de Agenda', () => {
    expect(decidirMovimiento118('espera', -20, 0, true, false)).toBe('izq');
    expect(decidirMovimiento118('espera', -20, 0, false, true)).toBe('cancela');
    expect(decidirMovimiento118('espera', 20, 0, true, false)).toBe('cancela');
    expect(decidirMovimiento118('espera', 20, 0, true, true)).toBe('der');
  });

  it('calcula la bandeja izquierda, su resistencia y su apertura', () => {
    expect(limiteBandeja118(0)).toBe(12);
    expect(limiteBandeja118(3)).toBe(240);
    expect(limiteBandeja118(4)).toBe(316);
    expect(resistenciaIzquierda118(5, 240)).toBe(0);
    expect(resistenciaIzquierda118(-100, 240)).toBe(-100);
    expect(resistenciaIzquierda118(-340, 240)).toBeCloseTo(-265, 10);
    expect(debeAbrirIzquierda118(-108, 0, 3)).toBe(false);
    expect(debeAbrirIzquierda118(-109, 0, 3)).toBe(true);
    expect(debeAbrirIzquierda118(-29, -0.36, 3)).toBe(true);
    expect(debeAbrirIzquierda118(-28, -0.36, 3)).toBe(false);
    expect(debeAbrirIzquierda118(-100, -0.3, 3)).toBe(false);
  });

  it('calcula el umbral derecho, su resistencia y su ejecución', () => {
    expect(umbralDerecha118(500)).toBe(110);
    expect(umbralDerecha118(300)).toBe(90);
    expect(umbralDerecha118(200)).toBe(60);
    expect(resistenciaDerecha118(-10, 300)).toBe(0);
    expect(resistenciaDerecha118(100, 300)).toBe(100);
    expect(resistenciaDerecha118(200, 300)).toBeCloseTo(175.5, 10);
    expect(debeEjecutarDerecha118(110, 0, 500)).toBe(false);
    expect(debeEjecutarDerecha118(111, 0, 500)).toBe(true);
    expect(debeEjecutarDerecha118(61, 0, 200)).toBe(true);
    expect(debeEjecutarDerecha118(49, 0.51, 500)).toBe(true);
    expect(debeEjecutarDerecha118(48, 0.51, 500)).toBe(false);
    expect(debeEjecutarDerecha118(48.1, 0.5, 500)).toBe(false);
  });

  it('ignora el clic síntoma durante 450 ms y después lo permite', () => {
    expect(ignorarClic118(1000, 1000)).toBe(true);
    expect(ignorarClic118(1000, 1449)).toBe(true);
    expect(ignorarClic118(1000, 1450)).toBe(false);
    expect(ignorarClic118(0, 100000)).toBe(false);
  });

  it('valida tono y color antes de llevarlos al DOM: sin HTML ni CSS crudo', () => {
    expect(tonoValido118('rojo')).toBe('rojo');
    expect(tonoValido118('rojo;background:url(javascript:1)')).toBe('tinta');
    expect(tonoValido118(null)).toBe('tinta');
    expect(colorSeguro118('var(--k-red)')).toBe('var(--k-red)');
    expect(colorSeguro118('#abc')).toBe('#abc');
    expect(colorSeguro118('#a1B2c3')).toBe('#a1B2c3');
    expect(colorSeguro118('red')).toBeNull();
    expect(colorSeguro118('url(javascript:alert(1))')).toBeNull();
    expect(colorSeguro118('var(--x);background:red')).toBeNull();
    expect(colorSeguro118('<img src=x onerror=alert(1)>')).toBeNull();
    expect(colorSeguro118(null)).toBeNull();
  });
});
