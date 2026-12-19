import { describe, expect, it } from 'vitest';
import {
  APARIENCIAS117,
  AVISO_MODO_GUARDADO117,
  CONSERVA_LISTAS117,
  MODO_DESCUENTO_POR_DEFECTO117,
  MODOS_DESCUENTO117,
  NOTA_MODO_BLOQUEADO117,
  aclaracionConfirmacionLista117,
  aparienciaAPrefs117,
  aparienciaDesdePrefs117,
  aplicarEscriturasLote117,
  avisoLote117,
  ayudaModoDescuento117,
  ayudaModoDescuentoCompleta117,
  confirmacionListaValida117,
  conteoActualLista117,
  contarActivos117,
  crearBorradoLote117,
  crearRecuperacionLote117,
  despuesLista117,
  efectoLista117,
  esApariencia117,
  esModoDescuento117,
  esTelefono117,
  estadoInvitado117,
  etiquetaApariencia117,
  guardarLoteMeta117,
  loteMeta117,
  modoDescuentoActual117,
  modoDesdeStock117,
  normalizarConfirmacion117,
  quedaronTrasEncolar117,
  recuperablesLote117,
  subtituloLista117,
  textoAntesDespues117,
  textoCopiaLista117,
  type RegistroLista117,
} from './settings117';

function row(id: string, patch: Partial<RegistroLista117> = {}): RegistroLista117 {
  return { id, ...patch };
}

describe('settings117 · apariencia', () => {
  it('conserva el valor de dispositivo y cambia solo la etiqueta a 850 px o menos', () => {
    expect(APARIENCIAS117).toEqual(['Día', 'Noche', 'Como mi dispositivo']);
    expect(etiquetaApariencia117('Como mi dispositivo', true)).toBe('Como en este teléfono');
    expect(etiquetaApariencia117('Como mi dispositivo', false)).toBe('Como en este dispositivo');
    expect(etiquetaApariencia117('Día', true)).toBe('Día');
    expect(etiquetaApariencia117('Noche', false)).toBe('Noche');
    expect(esTelefono117(850)).toBe(true);
    expect(esTelefono117(851)).toBe(false);
    expect(esApariencia117('Noche')).toBe(true);
    expect(esApariencia117('Oscuro')).toBe(false);
  });

  it('traduce ida y vuelta con el valor del almacén de preferencias de #548', () => {
    expect(aparienciaDesdePrefs117('day')).toBe('Día');
    expect(aparienciaDesdePrefs117('night')).toBe('Noche');
    expect(aparienciaDesdePrefs117('device')).toBe('Como mi dispositivo');
    for (const value of APARIENCIAS117) {
      expect(aparienciaDesdePrefs117(aparienciaAPrefs117(value))).toBe(value);
    }
  });
});

describe('settings117 · entrada sin cuenta', () => {
  it('nunca enciende la entrada sin cuenta si el despliegue no la permite', () => {
    const off = estadoInvitado117(false, true);
    expect(off.checked).toBe(false);
    expect(off.disabled).toBe(true);
    expect(off.nota).not.toContain('Solo en este navegador');
  });

  it('cuando el despliegue la permite refleja la preferencia local del navegador', () => {
    expect(estadoInvitado117(true, true)).toMatchObject({ checked: true, disabled: false });
    expect(estadoInvitado117(true, false)).toMatchObject({ checked: false, disabled: false });
    expect(estadoInvitado117(true, false).nota).toBe(
      'Solo en este navegador. Sin cuenta se usa un espacio separado.',
    );
  });
});

describe('settings117 · modo de descuento', () => {
  it('expone los tres modos y sus ayudas exactas de Compras', () => {
    expect(MODOS_DESCUENTO117).toEqual(['Al entregar', 'Al marcar listo', 'Manual']);
    expect(ayudaModoDescuento117('Al entregar')).toBe(
      'Al marcar listo, se apartan los insumos. Se descuentan al confirmar la entrega o la recolección.',
    );
    expect(ayudaModoDescuento117('Al marcar listo')).toBe(
      'Al volver a preparación, se repone lo descontado.',
    );
    expect(ayudaModoDescuento117('Manual')).toBe('Tú actualizas las cantidades en Compras.');
    expect(ayudaModoDescuentoCompleta117('Manual')).toBe(
      'Tú actualizas las cantidades en Compras. Los ramos ya listos conservan su ajuste.',
    );
    expect(esModoDescuento117('Manual')).toBe(true);
    expect(esModoDescuento117('Otro')).toBe(false);
    expect(NOTA_MODO_BLOQUEADO117).toContain('cambiar esto');
    expect(AVISO_MODO_GUARDADO117).toBe('Modo de descuento guardado.');
  });

  it('lee el modo vigente por instante y por defecto usa Al entregar', () => {
    expect(MODO_DESCUENTO_POR_DEFECTO117).toBe('Al entregar');
    expect(modoDescuentoActual117([])).toBe('Al entregar');
    expect(
      modoDescuentoActual117([
        [100, 'Manual'],
        [200, 'Al marcar listo'],
      ]),
    ).toBe('Al marcar listo');
    // El orden guardado no manda: manda la hora mayor; en empate gana el último.
    expect(
      modoDescuentoActual117([
        [300, 'Al marcar listo'],
        [100, 'Manual'],
      ]),
    ).toBe('Al marcar listo');
    expect(
      modoDescuentoActual117([
        [200, 'Manual'],
        [200, 'Al entregar'],
      ]),
    ).toBe('Al entregar');
    expect(
      modoDesdeStock117({
        v: 1,
        modes: [[50, 'Al marcar listo']],
        counts: [],
        bought: [],
      }),
    ).toBe('Al marcar listo');
    expect(modoDesdeStock117(null)).toBe('Al entregar');
  });
});

describe('settings117 · listas del taller', () => {
  it('cuenta y describe cada lista con los textos de v1.17', () => {
    expect(subtituloLista117(0)).toBe('0 en la lista · Gestionar y recuperar');
    expect(subtituloLista117(12)).toBe('12 en la lista · Gestionar y recuperar');
    expect(conteoActualLista117(3)).toBe('3 en la lista actual');
    expect(textoAntesDespues117('models', 3, 0)).toBe('Ramos · 3 ahora → 0 después');
    expect(textoCopiaLista117(1, '8 de diciembre')).toBe('1 registro · 8 de diciembre');
    expect(textoCopiaLista117(12, '8 de diciembre')).toBe('12 registros · 8 de diciembre');
    expect(CONSERVA_LISTAS117).toBe('Se conservan los pedidos, los cobros y las cotizaciones.');
  });

  it('pide BORRAR o RECUPERAR sin distinguir mayúsculas ni espacios y calcula el después', () => {
    expect(normalizarConfirmacion117(' borrar ')).toBe('BORRAR');
    expect(confirmacionListaValida117('clear', 'BORRAR')).toBe(true);
    expect(confirmacionListaValida117('clear', ' borrar ')).toBe(true);
    expect(confirmacionListaValida117('clear', 'RECUPERAR')).toBe(false);
    expect(confirmacionListaValida117('recover', 'recuperar')).toBe(true);
    expect(confirmacionListaValida117('recover', 'BORRAR')).toBe(false);
    expect(despuesLista117('clear', 30, 0)).toBe(0);
    expect(despuesLista117('recover', 0, 4)).toBe(4);
    expect(despuesLista117('recover', 2, 30)).toBe(32);
    expect(despuesLista117('recover', 2, null)).toBe(2);
  });

  it('explica el efecto de cada lista al borrar y al recuperar sin «quedan en pausa» al recuperar', () => {
    expect(efectoLista117('models', 'clear')).toBe('También dejarán de verse en Mi página.');
    expect(efectoLista117('models', 'recover')).toBe(
      'Mi página recuperará la visibilidad anterior de los ramos.',
    );
    expect(efectoLista117('stock', 'clear')).toBe(
      'Las recetas sin insumos activos quedan en pausa. Las existencias se conservan.',
    );
    expect(efectoLista117('stock', 'recover')).toBe(
      'Las recetas vuelven a contar con los insumos recuperados. Las existencias se conservan.',
    );
    expect(efectoLista117('clients', 'clear')).toBe(
      'Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.',
    );
    expect(efectoLista117('clients', 'recover')).toBe(
      'Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.',
    );
    expect(aclaracionConfirmacionLista117('clear')).toBe(
      'Los registros pasan a la Papelera. Podrás recuperar este lote mientras siga allí.',
    );
    expect(aclaracionConfirmacionLista117('recover')).toBe(
      'Solo vuelven a la lista los registros del último lote que sigan en la Papelera.',
    );
    expect(aclaracionConfirmacionLista117('clear')).not.toContain('Guardaremos');
    expect(aclaracionConfirmacionLista117('recover')).not.toContain('pausa');
  });

  it('avisa el lote terminado con la lista o con los registros recuperados', () => {
    expect(avisoLote117('models', 'clear', 30)).toBe('Ramos en la Papelera.');
    expect(avisoLote117('models', 'recover', 1)).toBe('Lista recuperada · 1 registro');
    expect(avisoLote117('models', 'recover', 30)).toBe('Lista recuperada · 30 registros');
  });
});

describe('settings117 · lotes offline-first sobre la Papelera', () => {
  const at = '2026-12-18T10:00:00.000Z';

  it('borro 30, creo 2 y recupero: quedan 32 en la lista y solo vuelve lo que sigue en la Papelera', () => {
    const thirty = Array.from({ length: 30 }, (_, index) => row(`m${index}`));
    const clear = crearBorradoLote117(thirty, 'lote-1', at);
    expect(clear.escrituras).toHaveLength(30);
    expect(clear.escrituras[0]).toEqual({
      id: 'm0',
      fields: { binnedAt117: at, binBatch117: 'lote-1' },
    });
    expect(clear.lote).toEqual({ batchId: 'lote-1', rows: 30, at });

    // El host encola en el almacén local y cuenta allí: tras encolar no queda ningún activo.
    const binned = aplicarEscriturasLote117(thirty, clear.escrituras);
    expect(contarActivos117(binned)).toBe(0);
    expect(quedaronTrasEncolar117(thirty, clear.escrituras)).toBe(0);

    const meta = guardarLoteMeta117({}, 'models', clear.lote);
    expect(loteMeta117(meta, 'models')).toEqual(clear.lote);
    expect(loteMeta117(meta, 'clients')).toBeNull();

    // Se crean 2 ramos nuevos después del borrado.
    const withNew = [...binned, row('n1'), row('n2')];
    expect(contarActivos117(withNew)).toBe(2);

    const recover = crearRecuperacionLote117(withNew, loteMeta117(meta, 'models'));
    expect(recover.recuperados).toBe(30);
    expect(recover.despues).toBe(32);
    expect(recover.escrituras[0]).toEqual({
      id: 'm0',
      fields: { binnedAt117: null, binBatch117: null },
    });
    const restored = aplicarEscriturasLote117(withNew, recover.escrituras);
    expect(contarActivos117(restored)).toBe(32);
    expect(restored.find((record) => record.id === 'm0')).toMatchObject({
      binnedAt117: null,
      binBatch117: null,
    });
  });

  it('solo toma los registros del último lote que siguen en la Papelera', () => {
    const records = [
      row('a', { binnedAt117: at, binBatch117: 'lote-1' }),
      row('b', { binnedAt117: at, binBatch117: 'lote-1' }),
      row('c', { binnedAt117: null, binBatch117: null }), // ya recuperado por separado
      row('d', { binnedAt117: '2026-12-18T11:00:00.000Z', binBatch117: 'lote-2' }),
      row('e', { binnedAt117: '2026-12-18T11:00:00.000Z', binBatch117: null }), // movido por separado
      row('f'), // activo nuevo
    ];
    const lote = { batchId: 'lote-1', rows: 2, at };
    expect(recuperablesLote117(records, lote).map((record) => record.id)).toEqual(['a', 'b']);

    const plan = crearRecuperacionLote117(records, lote);
    expect(plan.escrituras.map((write) => write.id)).toEqual(['a', 'b']);
    expect(plan.recuperados).toBe(2);
    expect(plan.despues).toBe(4); // activos c y f (2) + a y b recuperados (2)
    const after = aplicarEscriturasLote117(records, plan.escrituras);
    expect(contarActivos117(after)).toBe(4);
    expect(after.find((record) => record.id === 'd')?.binnedAt117).toBe('2026-12-18T11:00:00.000Z');
    expect(after.find((record) => record.id === 'e')?.binnedAt117).toBe('2026-12-18T11:00:00.000Z');

    const none = crearRecuperacionLote117(records, null);
    expect(none.escrituras).toEqual([]);
    expect(none.recuperados).toBe(0);
    expect(none.despues).toBe(2);
  });

  it('un elemento recuperado suelto y vuelto a borrar suelto no vuelve con «Recuperar lista anterior»', () => {
    const later = '2026-12-18T11:30:00.000Z';
    const records = [
      row('a', { binnedAt117: at, binBatch117: 'lote-1' }),
      // Conserva el mismo id de lote de antes, pero se volvió a borrar por separado en otro instante.
      row('b', { binnedAt117: later, binBatch117: 'lote-1' }),
    ];
    const lote = { batchId: 'lote-1', rows: 1, at };
    expect(recuperablesLote117(records, lote).map((record) => record.id)).toEqual(['a']);
    const plan = crearRecuperacionLote117(records, lote);
    expect(plan.escrituras.map((write) => write.id)).toEqual(['a']);
    expect(plan.recuperados).toBe(1);
    expect(plan.despues).toBe(1);
  });

  it('«Quedaron N» sale del almacén local tras encolar: si solo entraron 12 de 30, quedan 18', () => {
    const thirty = Array.from({ length: 30 }, (_, index) => row(`m${index}`));
    const clear = crearBorradoLote117(thirty, 'lote-1', at);
    const partial = clear.escrituras.slice(0, 12);
    expect(quedaronTrasEncolar117(thirty, partial)).toBe(18);
    expect(contarActivos117(aplicarEscriturasLote117(thirty, partial))).toBe(18);
  });
});
