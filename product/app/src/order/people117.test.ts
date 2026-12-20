import { describe, expect, it } from 'vitest';
import {
  AYUDA_SUMAR_PERSONA117,
  AVISO_CUENTA_CAMBIO117,
  DESCRIPCION_ADMINISTRADORA117,
  DESCRIPCION_COLABORADORA117,
  SIN_ACCESO_TEXTO117,
  SIN_ACCESO_TITULO117,
  accionPrimaria117,
  accionSecundaria117,
  agruparPersonas117,
  avisoAccion117,
  causaPermisosApagados117,
  consecuenciaConfirmacion117,
  esConflictoCuenta117,
  esSinAcceso117,
  estadoDeErrorCuenta117,
  etiquetaPrimaria117,
  lineaPersona117,
  mostrarAcciones117,
  nombrePersona117,
  permisosEditables117,
  permisosElegidos117,
  preguntaConfirmacion117,
  resumenEstado117,
  textoPermisos117,
  tituloDetalle117,
  tituloPersona117,
  type Persona117,
} from './people117';

function person(seed: Partial<Persona117> & Pick<Persona117, 'uid'>): Persona117 {
  return {
    name: 'Ana Ficticia',
    email: `${seed.uid}@ejemplo.test`,
    emailVerified: true,
    role: 'colaboradora',
    status: 'activa',
    permissions: [],
    requestedAt: null,
    ...seed,
  };
}

describe('people117 · grupos y filas', () => {
  it('separa Por aprobar, Con acceso y Sin acceso conservando el orden', () => {
    const waiting = person({ uid: 'u1', status: 'pendiente', permissions: [] });
    const active = person({ uid: 'u2', status: 'activa', permissions: ['pedidos'] });
    const removed = person({ uid: 'u3', status: 'sin_acceso', permissions: ['catalogo'] });
    const groups = agruparPersonas117([waiting, active, removed]);
    expect(groups.porAprobar.map((entry) => entry.uid)).toEqual(['u1']);
    expect(groups.conAcceso.map((entry) => entry.uid)).toEqual(['u2']);
    expect(groups.sinAcceso.map((entry) => entry.uid)).toEqual(['u3']);
  });

  it('la fila dice nombre, «· Tú» en la propia y correo · estado o permisos', () => {
    const waiting = person({ uid: 'u1', name: 'Bea', status: 'pendiente', email: 'bea@ejemplo.test' });
    const admin = person({ uid: 'u2', name: 'Carla', role: 'admin', status: 'activa', email: 'carla@ejemplo.test' });
    const none = person({ uid: 'u3', name: 'Dora', status: 'activa', permissions: [], email: 'dora@ejemplo.test' });
    const both = person({
      uid: 'u4',
      name: 'Eva',
      status: 'activa',
      permissions: ['pedidos', 'catalogo'],
      email: 'eva@ejemplo.test',
    });
    const removed = person({ uid: 'u5', name: 'Flor', status: 'sin_acceso', email: 'flor@ejemplo.test' });
    expect(tituloPersona117(waiting, false)).toBe('Bea');
    expect(tituloPersona117(waiting, true)).toBe('Bea · Tú');
    expect(lineaPersona117(waiting)).toBe('bea@ejemplo.test · Solicitud');
    expect(resumenEstado117(admin)).toBe('Administradora');
    expect(resumenEstado117(none)).toBe('Solo cotizaciones y clientes');
    expect(resumenEstado117(both)).toBe(
      'Editar catálogo, precios y reglas · Gestionar pedidos y pagos',
    );
    expect(lineaPersona117(both)).toBe(
      'eva@ejemplo.test · Editar catálogo, precios y reglas · Gestionar pedidos y pagos',
    );
    expect(lineaPersona117(removed)).toBe('flor@ejemplo.test · Sin acceso');
    expect(textoPermisos117(both)).toBe(
      'Editar catálogo, precios y reglas · Gestionar pedidos y pagos',
    );
    expect(permisosElegidos117(['pedidos', 'pedidos'])).toEqual(['pedidos']);
  });

  it('ordena permisos y usa el nombre de la persona o el título de aprobar', () => {
    const waiting = person({ uid: 'u1', name: 'Bea', status: 'pendiente' });
    expect(tituloDetalle117(waiting)).toBe('Aprobar a Bea');
    expect(tituloDetalle117(person({ uid: 'u2', name: 'Carla' }))).toBe('Carla');
    expect(nombrePersona117(person({ uid: 'u3', name: '  ', email: 'mail@ejemplo.test' }))).toBe(
      'mail@ejemplo.test',
    );
    expect(permisosElegidos117(['pedidos', 'catalogo'])).toEqual(['catalogo', 'pedidos']);
  });

  it('expone las descripciones y la ayuda de cómo sumar a alguien', () => {
    expect(DESCRIPCION_ADMINISTRADORA117).toBe(
      'Puede gestionar el taller, aprobar solicitudes y cambiar permisos.',
    );
    expect(DESCRIPCION_COLABORADORA117).toBe(
      'Podrá cotizar, registrar clientes y consultar el taller, incluidos los costos.',
    );
    expect(AYUDA_SUMAR_PERSONA117).toContain('Por aprobar');
  });
});

describe('people117 · detalle, permisos y acciones', () => {
  it('etiqueta el botón principal y la acción secundaria según el estado', () => {
    expect(etiquetaPrimaria117('pendiente')).toBe('Aprobar acceso');
    expect(etiquetaPrimaria117('activa')).toBe('Guardar permisos');
    expect(etiquetaPrimaria117('sin_acceso')).toBe('Devolver acceso');
    expect(accionSecundaria117('pendiente')).toBe('rechazar');
    expect(accionSecundaria117('activa')).toBe('quitar');
    expect(accionSecundaria117('sin_acceso')).toBeNull();
  });

  it('construye aprobar con permisos elegidos, cambiar, devolver y las acciones de confirmación', () => {
    const waiting = person({ uid: 'u1', status: 'pendiente', permissions: [] });
    const active = person({ uid: 'u2', status: 'activa', permissions: ['catalogo'] });
    const removed = person({ uid: 'u3', status: 'sin_acceso', permissions: ['pedidos'] });
    expect(accionPrimaria117(waiting, ['pedidos'])).toEqual({
      action: 'aprobar',
      role: 'colaboradora',
      permissions: ['pedidos'],
    });
    expect(accionPrimaria117(active, ['pedidos', 'catalogo'])).toEqual({
      action: 'cambiar',
      role: 'colaboradora',
      permissions: ['catalogo', 'pedidos'],
    });
    expect(accionPrimaria117(removed, ['catalogo'])).toEqual({ action: 'devolver' });
    expect(preguntaConfirmacion117('rechazar', waiting)).toBe('¿Rechazar a Ana Ficticia?');
    expect(preguntaConfirmacion117('quitar', active)).toBe('¿Quitar acceso a Ana Ficticia?');
  });

  it('quitar dice que se olvida a los 90 días y ofrece devolver; rechazar no', () => {
    const entry = person({ uid: 'u1', email: 'ana@ejemplo.test' });
    const remove = consecuenciaConfirmacion117('quitar', entry);
    const reject = consecuenciaConfirmacion117('rechazar', entry);
    const base =
      'ana@ejemplo.test ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan.';
    expect(remove).toContain(`${base} Podrás devolverle el acceso.`);
    expect(remove).toContain('90 días');
    expect(reject).toBe(base);
    expect(reject).not.toContain('Podrás devolverle el acceso.');
    expect(reject).not.toContain('90 días');
  });

  it('avisa Permisos guardados, Sin acceso, Solicitud rechazada y Acceso devuelto con el nombre', () => {
    expect(avisoAccion117('aprobar', 'Bea')).toBe('Permisos guardados · Bea');
    expect(avisoAccion117('cambiar', 'Bea')).toBe('Permisos guardados · Bea');
    expect(avisoAccion117('devolver', 'Bea')).toBe('Acceso devuelto · Bea');
    expect(avisoAccion117('quitar', 'Bea')).toBe('Sin acceso · Bea');
    expect(avisoAccion117('rechazar', 'Bea')).not.toContain('Sin acceso');
  });

  it('nunca ofrece acciones sobre la propia cuenta ni sobre una administradora activa', () => {
    const helper = person({ uid: 'u1', status: 'activa' });
    const admin = person({ uid: 'u2', role: 'admin', status: 'activa' });
    expect(mostrarAcciones117(helper, 'u9')).toBe(true);
    expect(mostrarAcciones117(helper, 'u1')).toBe(false);
    expect(mostrarAcciones117(admin, 'u9')).toBe(false);
    expect(permisosEditables117(helper, 'u9')).toBe(true);
    expect(permisosEditables117(helper, 'u1')).toBe(false);
    expect(permisosEditables117(person({ uid: 'u3', status: 'sin_acceso' }), 'u9')).toBe(false);
  });

  it('otra administradora sí puede devolver el acceso a una administradora en Sin acceso', () => {
    const removedAdmin = person({ uid: 'u2', name: 'Carla', role: 'admin', status: 'sin_acceso' });
    expect(mostrarAcciones117(removedAdmin, 'u9')).toBe(true);
    expect(mostrarAcciones117(removedAdmin, 'u2')).toBe(false);
    expect(accionPrimaria117(removedAdmin, [])).toEqual({ action: 'devolver' });
    expect(permisosEditables117(removedAdmin, 'u9')).toBe(false);
    expect(avisoAccion117('devolver', 'Carla')).toBe('Acceso devuelto · Carla');
  });

  it('escribe la causa cuando los permisos están apagados', () => {
    const helper = person({ uid: 'u1', status: 'activa' });
    const removed = person({ uid: 'u3', status: 'sin_acceso' });
    expect(causaPermisosApagados117(removed, 'u9')).toBe(
      'Devuelve el acceso para cambiar los permisos.',
    );
    expect(causaPermisosApagados117(helper, 'u1')).toBe('No puedes cambiar tus propios permisos.');
    expect(causaPermisosApagados117(helper, 'u9')).toBeNull();
  });
});

describe('people117 · sin acceso y conflicto de cuenta', () => {
  it('traduce not_allowed/sin_acceso a ese estado y no a un error de internet', () => {
    expect(SIN_ACCESO_TITULO117).toBe('Sin acceso');
    expect(SIN_ACCESO_TEXTO117).toContain('no tiene acceso');
    expect(SIN_ACCESO_TEXTO117).toContain('administradora');
    expect(SIN_ACCESO_TEXTO117).not.toContain('borra tu cuenta');
    expect(SIN_ACCESO_TEXTO117).not.toMatch(/internet/i);
    expect(esSinAcceso117({ error: 'not_allowed', account: 'sin_acceso' })).toBe(true);
    expect(esSinAcceso117({ error: 'not_allowed', account: 'pending' })).toBe(false);
    expect(esSinAcceso117({ error: 'rate_limited', message: 'muchas' })).toBe(false);
    expect(esSinAcceso117(null)).toBe(false);
    expect(estadoDeErrorCuenta117({ error: 'not_allowed', account: 'sin_acceso' })).toBe(
      'sin_acceso',
    );
    expect(estadoDeErrorCuenta117({ error: 'not_allowed', account: 'pending' })).toBe(
      'pendiente',
    );
    expect(estadoDeErrorCuenta117({ error: 'not_allowed' })).toBe('otro');
    expect(estadoDeErrorCuenta117({ error: 'rate_limited' })).toBe('otro');
    expect(estadoDeErrorCuenta117(null)).toBe('otro');
  });

  it('reconoce cuando otra sesión ya decidió la cuenta para cerrar el detalle y recargar', () => {
    expect(esConflictoCuenta117(new Error('Esa cuenta ya no está.'))).toBe(true);
    expect(esConflictoCuenta117(new Error('Esa solicitud ya no está.'))).toBe(true);
    expect(esConflictoCuenta117(new Error('Esa cuenta ya no está sin acceso.'))).toBe(true);
    expect(esConflictoCuenta117(new Error('MACA necesita al menos una administradora.'))).toBe(false);
    expect(esConflictoCuenta117(new Error('No pude guardar ese cambio de la cuenta.'))).toBe(false);
    expect(esConflictoCuenta117(null)).toBe(false);
    expect(AVISO_CUENTA_CAMBIO117).toContain('Se actualizó la lista');
  });
});
