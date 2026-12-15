import { describe, expect, it } from 'vitest';
import { savingDetail, savingSummary, saveStatus, syncStateName } from './saveStatus';

const base = { linked: true, state: 'synced' as const, pending: 0, notices: 0 };

describe('estado de guardado de la barra de marca (revisión M3)', () => {
  it('todo al día dice «Guardado»', () => {
    expect(saveStatus(base)).toEqual({ label: 'Guardado', tone: 'ok', needsAction: false });
  });

  it('con la sesión vencida no dice «Todo guardado» aunque no haya pendientes', () => {
    const status = saveStatus({ ...base, state: 'needs_password' });
    expect(status.label).toBe('1 por resolver');
    expect(status.needsAction).toBe(true);
  });

  it('un cambio rechazado o un conflicto se avisa y lleva a revisarlo', () => {
    expect(saveStatus({ ...base, notices: 2 })).toMatchObject({ label: '2 por resolver', needsAction: true });
  });

  it('distingue «sin internet» de «guardando» cuando hay pendientes', () => {
    expect(saveStatus({ ...base, state: 'offline', pending: 3 }).label).toBe('Sin conexión · 3 solo aquí');
    expect(saveStatus({ ...base, pending: 1 }).label).toBe('Por guardar · 1 solo aquí');
  });

  it('sin cuenta dice que está solo en este teléfono, también en una computadora', () => {
    expect(saveStatus({ ...base, linked: false }).label).toBe('Solo en este teléfono');
    expect(saveStatus({ ...base, linked: false, state: null }).needsAction).toBe(false);
    // NUBE-174E: a refused change left on a phone without an account still asks to be reviewed.
    expect(saveStatus({ ...base, linked: false, state: null, notices: 3 })).toMatchObject({ label: '3 por resolver', needsAction: true });
  });

  it('cuando la sesión fue revocada y ya se limpió linkedCode conserva el aviso accionable (#171)', () => {
    expect(saveStatus({ ...base, linked: false, state: 'revoked' })).toEqual({
      label: '1 por resolver',
      tone: 'warn',
      needsAction: true,
    });
  });

  it('rerevisión 2 de 262b, m5: si solo la cuenta salió del allowlist no pide volver a entrar con ella', () => {
    const status = saveStatus({ ...base, linked: false, state: 'revoked', revoked: 'account' });
    // R2 de Fable (punto 9): the closed list counts it; the line of «Guardado y avisos» says which of the two it is.
    expect(status).toEqual({ label: '1 por resolver', tone: 'warn', needsAction: true });
    expect(saveStatus({ ...base, linked: false, state: 'revoked', revoked: 'device' }).label).toBe('1 por resolver');
    expect(syncStateName({ state: 'revoked', revoked: 'account' })).toBe('tu cuenta ya no tiene acceso a MACA');
    expect(syncStateName({ state: 'revoked', revoked: 'device' })).toBe('este teléfono se desconectó de la cuenta');
    expect(syncStateName({ state: 'revoked' })).toBe('este teléfono se desconectó de la cuenta');
    expect(syncStateName({ state: 'offline' })).toBe('sin internet; se envía solo cuando vuelva');
  });
});

describe('fila «Guardado y avisos» (#174, B-R2)', () => {
  const base = { linked: true, state: 'synced' as const, revoked: null, pending: 0, notices: 0, conflicts: 0, lastSyncAt: '2026-12-14T16:42:00Z', clock: () => '10:42' };
  it('dice los tres estados (#399, lote 1): guardado con hora, sin conexión con lo que queda aquí y por resolver', () => {
    expect(savingSummary(base)).toEqual({ label: 'Guardado · 10:42', tone: 'ok', needsAction: false });
    expect(savingSummary({ ...base, state: 'offline', pending: 2 })).toEqual({ label: 'Sin conexión · 2 solo aquí', tone: 'calm', needsAction: false });
    expect(savingSummary({ ...base, notices: 1, conflicts: 1 })).toEqual({ label: '1 por resolver', tone: 'warn', needsAction: true });
    expect(savingSummary({ ...base, notices: 3, conflicts: 3 })).toMatchObject({ label: '3 por resolver' });
  });
  it('sin hora, con otros avisos o sin cuenta usa las palabras de siempre', () => {
    expect(savingSummary({ ...base, lastSyncAt: null })).toMatchObject({ label: 'Guardado' });
    expect(savingSummary({ ...base, notices: 2, conflicts: 1 })).toMatchObject({ label: '2 por resolver', tone: 'warn' });
    expect(savingSummary({ ...base, state: 'needs_password' })).toMatchObject({ label: '1 por resolver', tone: 'warn' });
    expect(savingSummary({ ...base, linked: false })).toMatchObject({ label: 'Solo en este teléfono', tone: 'calm' });
    expect(savingSummary({ ...base, pending: 2 })).toMatchObject({ label: 'Por guardar · 2 solo aquí' });
  });
  it('con un conflicto, la contraseña vencida, el teléfono desconectado o la actualización siguen pidiendo actuar', () => {
    const conflict = { ...base, notices: 1, conflicts: 1 };
    // The conflict plus the state that blocks saving: two things to resolve, each with its line below.
    for (const state of ['needs_password', 'revoked', 'update_required'] as const) {
      expect(savingSummary({ ...conflict, state })).toEqual({ label: '2 por resolver', tone: 'warn', needsAction: true });
    }
    expect(savingSummary({ ...conflict, state: 'revoked', revoked: 'account' })).toEqual({ label: '2 por resolver', tone: 'warn', needsAction: true });
  });
});

describe('#399, lote 1: el guardado nunca dice «Guardado» si no es verdad (E3)', () => {
  const summary = { linked: true, state: 'synced' as const, revoked: null, pending: 0, notices: 0, conflicts: 0, lastSyncAt: null, clock: () => '' };
  it('sin red y sin nada por enviar dice «Sin conexión», a secas, sin palomita (decisión de Fable, Major 6)', () => {
    // Tono «calm»: la palomita es solo de «Guardado» (kit.tsx dibuja «check» únicamente con tono «ok»).
    expect(saveStatus({ ...base, state: 'offline' })).toEqual({ label: 'Sin conexión', tone: 'calm', needsAction: false });
    expect(saveStatus({ ...base, online: false }).label).toBe('Sin conexión');
    expect(saveStatus({ ...base, state: null, online: false }).label).toBe('Sin conexión');
    // Nunca «Guardado» sin red, tampoco con la hora en Ajustes.
    expect(savingSummary({ ...summary, online: false, lastSyncAt: '2026-12-14T16:42:00Z', clock: () => '10:42' }).label).toBe('Sin conexión');
    expect(savingDetail({ ...base, online: false }))
      .toBe('Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.');
    // Al primer cambio pasa a contar.
    expect(saveStatus({ ...base, online: false, pending: 1 }).label).toBe('Sin conexión · 1 solo aquí');
  });
  it('sin red con cambios dice cuántos quedan solo en este teléfono', () => {
    expect(saveStatus({ ...base, state: 'offline', pending: 2 }).label).toBe('Sin conexión · 2 solo aquí');
  });
  it('las copias por recapturar cuentan como por resolver, igual que las filas de «Guardado y avisos»', () => {
    expect(saveStatus({ ...base, recovered: 1 })).toMatchObject({ label: '1 por resolver', tone: 'warn', needsAction: true });
    expect(saveStatus({ ...base, notices: 2, recovered: 1 }).label).toBe('3 por resolver');
    expect(savingSummary({ ...summary, notices: 1, conflicts: 1, recovered: 2 }).label).toBe('3 por resolver');
  });
  it('sin cuenta no dice «Guardado»: lo hecho está solo en este teléfono', () => {
    expect(saveStatus({ ...base, linked: false, state: null }).label).toBe('Solo en este teléfono');
    expect(saveStatus({ ...base, linked: false, state: null, pending: 4 }).label).toBe('Solo en este teléfono');
  });
  it('al día dice «Guardado», con la hora en Ajustes', () => {
    expect(saveStatus(base).label).toBe('Guardado');
    expect(savingSummary({ ...summary, lastSyncAt: '2026-12-14T16:42:00Z', clock: () => '10:42' }).label).toBe('Guardado · 10:42');
  });
});

describe('#402, revisión 6: conexión, reintento y avisos van por separado', () => {
  it('una respuesta del servidor que pide reintentar (413, 429) no es «Sin conexión»', () => {
    expect(saveStatus({ ...base, state: 'backoff', pending: 1 })).toEqual({ label: 'Por guardar · 1 solo aquí', tone: 'calm', needsAction: false });
    expect(saveStatus({ ...base, state: 'backoff' }).label).toBe('Comprobando…');
  });
  it('sin red con avisos sigue diciendo que no hay conexión', () => {
    expect(saveStatus({ ...base, state: 'offline', notices: 2 })).toEqual({ label: 'Sin conexión · 2 por resolver', tone: 'warn', needsAction: true });
    expect(saveStatus({ ...base, online: false, recovered: 1 }).label).toBe('Sin conexión · 1 por resolver');
  });
  it('con cuenta y sin un primer informe no dice «Guardado» antes de comprobar la red', () => {
    expect(saveStatus({ ...base, state: null })).toEqual({ label: 'Comprobando…', tone: 'calm', needsAction: false });
    expect(savingSummary({ linked: true, state: null, pending: 0, notices: 0, conflicts: 0, lastSyncAt: '2026-12-14T16:42:00Z', clock: () => '10:42' }).label).toBe('Comprobando…');
  });
});

describe('#402, revisión 5: la explicación sale de los mismos datos que el titular', () => {
  it('con «synced», cola vacía y dos copias no dice que todo está guardado y al día', () => {
    const detail = savingDetail({ ...base, recovered: 2 });
    expect(detail).toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió, pero lo de abajo sigue solo en este teléfono.');
    expect(detail).not.toMatch(/al día|nada pendiente/);
  });
  it('con la contraseña vencida y un rechazo no dice «No hay nada pendiente»', () => {
    expect(savingDetail({ ...base, state: 'needs_password', notices: 1 }))
      .toBe('Escribe otra vez tu contraseña en «Cuenta». Revisa abajo lo que falta resolver.');
    // Sin nada más, la línea dice la acción y nunca «No hay nada pendiente» bajo «1 por resolver».
    expect(savingDetail({ ...base, state: 'needs_password' })).toBe('Escribe otra vez tu contraseña en «Cuenta».');
    expect(savingDetail({ ...base, state: 'update_required' })).toBe('Actualiza la app para seguir guardando.');
    expect(savingDetail({ ...base, linked: false, state: 'revoked' })).toBe('Entra otra vez con tu cuenta en «Cuenta».');
  });
  it('dice lo que espera envío, el reintento y la falta de red con sus palabras', () => {
    expect(savingDetail({ ...base, state: 'backoff', pending: 2 })).toBe('2 cambios por enviar. Estado: la cuenta respondió pero no lo recibió todo; se vuelve a intentar solo.');
    expect(savingDetail({ ...base, online: false, pending: 1 })).toBe('1 cambio por enviar. Estado: sin internet; se envía solo cuando vuelva.');
    expect(savingDetail(base)).toBe('No hay nada pendiente. Estado: todo está guardado en tu cuenta y al día.');
    expect(savingDetail({ ...base, state: null })).toBe('No hay nada pendiente.');
  });
  it('sin cuenta no repite un estado viejo de la cuenta, salvo que la sesión se cerró', () => {
    expect(savingDetail({ ...base, linked: false })).toBe('No hay nada pendiente.');
    expect(savingDetail({ ...base, linked: false, state: 'revoked', revoked: 'account' })).toBe('Tu cuenta ya no tiene acceso a MACA.');
  });
});

describe('R2 de Fable, punto 9: la lista cerrada de textos del indicador', () => {
  it('ninguna combinación dice un texto fuera de la lista', () => {
    const allowed = [/^Guardado$/, /^Sin conexión$/, /^Por guardar · \d+ solo aquí$/, /^Sin conexión · \d+ solo aquí$/, /^(Sin conexión · )?\d+ por resolver$/, /^Comprobando…$/, /^Solo en este teléfono$/];
    const states = [null, 'synced', 'offline', 'backoff', 'needs_password', 'revoked', 'update_required'] as const;
    for (const linked of [true, false]) for (const state of states) for (const revoked of [null, 'device', 'account'] as const)
      for (const pending of [0, 2]) for (const notices of [0, 1]) for (const recovered of [0, 1]) for (const online of [undefined, true, false]) {
        const { label } = saveStatus({ linked, state, revoked, pending, notices, recovered, online });
        expect(allowed.some((pattern) => pattern.test(label)), label).toBe(true);
      }
  });
});

describe('revisión B: tras una sincronización exitosa, «solo en este teléfono» solo para lo que nunca llegó a la cuenta', () => {
  it('rechazos que conservaron lo guardado o conflictos: la cuenta respondió y cada fila dice qué pasó', () => {
    const detail = savingDetail({ ...base, notices: 3 });
    expect(detail).toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió; abajo dice qué pasó con cada cambio.');
    expect(detail).not.toMatch(/solo en este teléfono/);
  });
  it('cuenta aparte lo que sigue solo aquí; si es todo, lo dice de todo', () => {
    expect(savingDetail({ ...base, notices: 2, recovered: 1 }))
      .toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió; 1 de los avisos de abajo sigue solo en este teléfono.');
    expect(savingDetail({ ...base, notices: 1, onlyHere: 1 }))
      .toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió, pero lo de abajo sigue solo en este teléfono.');
  });
  it('con solo cambios nuevos en cola no habla de filas de abajo que no existen', () => {
    expect(savingDetail({ ...base, pending: 2 })).toBe('2 cambios por enviar. Estado: tu cuenta respondió; lo nuevo se envía solo.');
  });
});
