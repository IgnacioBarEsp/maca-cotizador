import { describe, expect, it } from 'vitest';
import { correctionStates, ORDER_STATES } from '../../../shared/src/domain/order';
import { NOT_RECORDED } from './advance';
import { clientNews, correctionStages, newsLabel, nextStep, receiverChoices, receiverLine, stageDetail, stageIndex, stageLabel } from './stage';

describe('cuatro etapas visibles (#416, F4)', () => {
  it('los siete estados se ven como cuatro etapas y «Cancelado»', () => {
    expect(ORDER_STATES.map(stageLabel)).toEqual(['Apartado', 'Apartado', 'Armando', 'Listo', 'Listo', 'Entregado', 'Cancelado']);
    expect(ORDER_STATES.map(stageIndex)).toEqual([0, 0, 1, 2, 2, 3, -1]);
    expect(stageDetail('en_camino')).toBe('Ya salió');
  });

  it('el botón de abajo dice el paso siguiente; «Ya salió» no es obligatorio', () => {
    expect(ORDER_STATES.map(nextStep)).toEqual(['armar', 'armar', 'listo', 'entregar', 'entregar', null, null]);
  });

  it('corregir ofrece cada etapa una sola vez y nunca la actual', () => {
    expect(correctionStages(correctionStates('entregado', 'envio'), 'entregado')).toEqual([
      { state: 'confirmado', label: 'Apartado' }, { state: 'en_produccion', label: 'Armando' }, { state: 'en_camino', label: 'Listo' }]);
    expect(correctionStages(correctionStates('confirmado', 'envio'), 'confirmado')).toEqual([]);
  });
});

describe('quién recibió y el aviso', () => {
  it('propone a quien lo esperaba; en la tienda no pregunta por vecinos', () => {
    expect(receiverChoices('envio', 'Luis Ficticio').map(({ label }) => label)).toEqual(['Luis Ficticio', 'Un familiar', 'Vecino o recepción', 'Otra persona']);
    expect(receiverChoices('recoleccion', null).map(({ label }) => label)).toEqual(['Otra persona']);
  });

  it('el historial no enseña el relleno ni repite', () => {
    expect(receiverLine({ receiverName: NOT_RECORDED, receiverRelation: NOT_RECORDED })).toBeNull();
    expect(receiverLine({ receiverName: 'Un familiar', receiverRelation: 'Un familiar' })).toBe('Un familiar');
    expect(receiverLine({ receiverName: 'Luis', receiverRelation: 'Quien lo esperaba' })).toBe('Luis · Quien lo esperaba');
  });

  it('el aviso saluda por su nombre y no dice dinero', () => {
    const order = { state: 'entregado', modality: 'envio', description: 'Ramo Luna' } as const;
    expect(clientNews(order, 'Rosa Ficticia')).toBe('Hola, Rosa. Tu pedido «Ramo Luna» ya se entregó. ¡Gracias por tu compra!');
    expect(clientNews({ ...order, state: 'listo', modality: 'recoleccion' }, 'Rosa Ficticia')).toContain('ya está listo');
    expect(clientNews(order, null)).not.toContain('$');
    expect(newsLabel('Rosa Ficticia')).toBe('Avisarle a Rosa');
    expect(newsLabel(null)).toBeNull();
  });
});
