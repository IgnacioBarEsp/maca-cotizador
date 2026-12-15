// Parte «acceso» de capturar-aspecto.mjs: bienvenida, registro, inicio de sesión, errores, recuperar contraseña, cerrar sesión
// y «Llevarlo a mi cuenta». La app real se exporta con una llave ficticia de Firebase y las respuestas de Identity Toolkit y del
// servidor las da page.route: nunca hay credenciales ni servicios reales (D-031).
export default async function acceso(env) {
  const { browser, shot, frame, attempt, serveRouteFixture, skipWelcome, realWeb, phone, missing, settle } = env;
  const server = await serveRouteFixture(await realWeb());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const state = { auth: 'ok', delay: 0, reset: 'ok' };
  const author = { createdBy: 'socia', createdAt: '2024-01-10T00:00:00.000Z' };
  const context = async (extra = {}) => {
    const created = await browser.newContext({ viewport: phone, colorScheme: 'light', reducedMotion: 'reduce', hasTouch: true, isMobile: true, serviceWorkers: 'block', ...extra });
    await created.route(/^https?:/, async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.hostname === 'identitytoolkit.googleapis.com') {
        const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (state.delay) await new Promise((done) => setTimeout(done, state.delay));
        const action = url.pathname.split(':')[1];
        if (state.auth === 'offline') return route.abort('internetdisconnected');
        const fail = (message) => route.fulfill({ status: 400, headers: cors, json: { error: { code: 400, message } } });
        if (action === 'sendOobCode') return state.reset === 'invalid' ? fail('INVALID_EMAIL') : route.fulfill({ headers: cors, json: { email: 'rosa@ejemplo.test' } });
        const errors = { email: 'INVALID_EMAIL', password: 'INVALID_LOGIN_CREDENTIALS', nouser: 'EMAIL_NOT_FOUND', exists: 'EMAIL_EXISTS' };
        // Lote 1 (veredicto de Fable, 118): with EMAIL_EXISTS the app retries sign-in with the same password; Firebase
        // never answers EMAIL_EXISTS to a sign-in, so that retry fails as a different password would.
        if (state.auth === 'exists' && action === 'signInWithPassword') return fail('INVALID_LOGIN_CREDENTIALS');
        if (errors[state.auth]) return fail(errors[state.auth]);
        return route.fulfill({ headers: cors, json: { idToken: 'ficticio', localId: 'socia', email: 'rosa@ejemplo.test' } });
      }
      if (url.origin !== origin) return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname === '/api/v1/link') {
        return route.fulfill({ json: { deviceId: '00000000-0000-4000-8000-000000000374', deviceCode: 'D7', uid: 'socia', credential: 'ficticia', epoch: 'e1', folioHighWater: 0, protocolVersion: 3 } });
      }
      if (url.pathname === '/api/v1/push') {
        const ops = request.postDataJSON().ops ?? [];
        return route.fulfill({ json: { epoch: 'e1', results: ops.map((op) => ({ opId: op.opId, status: 'applied', record: { entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D7', seq: 3, deleted: false, fields: { ...author, ...op.fields } } })) } });
      }
      if (url.pathname === '/api/v1/pull' || url.pathname.includes('pull')) {
        return route.fulfill({ json: { records: [], nextCursor: 2, hasMore: false, folioHighWater: 0, epoch: 'e1', capabilities: [] } });
      }
      if (url.pathname === '/api/v1/account') return route.fulfill({ json: { uid: 'socia', name: 'Rosa Ficticia', role: 'admin', permissions: ['catalogo', 'pedidos'], pending: 0 } });
      if (url.pathname === '/api/v1/accounts') {
        return route.fulfill({ json: { accounts: [{ uid: 'socia', name: 'Rosa Ficticia', email: 'rosa@ejemplo.test', emailVerified: true, role: 'admin', status: 'activa', permissions: ['catalogo', 'pedidos'], requestedAt: null }] } });
      }
      return route.fulfill({ json: {} });
    });
    return created;
  };
  const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
  const field = (page, name) => page.getByLabel(name, typeof name === 'string' ? { exact: true } : {}).filter({ visible: true }).first();
  let n = 100;
  const name = (label) => `${n++}-acceso-${label}`;

  // 1. Bienvenida y su formulario de entrada, con cada error.
  const first = await context();
  const page = await first.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(origin);
  await page.getByText('Bienvenida a MACA').waitFor({ timeout: 40_000 });
  await attempt('bienvenida', () => shot(page, name('bienvenida'), 'Bienvenida: «Entrar con mi cuenta» y «Usar sin cuenta, solo en este teléfono»'));
  await attempt('formulario', async () => { await button(page, 'Entrar con mi cuenta').click(); await shot(page, name('bienvenida-formulario-vacio'), 'Bienvenida con el formulario de entrada, vacío'); });
  const submit = async (auth, label, description, mail = 'rosa@ejemplo.test', wait = /./) => attempt(label, async () => {
    state.auth = auth;
    await field(page, 'Correo de tu cuenta').fill(mail);
    await field(page, 'Contraseña').fill('Ficticia-12345');
    await button(page, 'Entrar').click();
    await page.getByText(wait).first().waitFor({ timeout: 8000 }).catch(() => undefined);
    await shot(page, name(label), description);
  });
  await submit('email', 'correo-invalido', 'Entrar con un correo inválido', 'rosa', /Revisa el correo/);
  await submit('password', 'contrasena-equivocada', 'Entrar con la contraseña equivocada', 'rosa@ejemplo.test', /incorrectos/);
  await submit('nouser', 'cuenta-inexistente', 'Entrar con una cuenta que no existe', 'nadie@ejemplo.test', /incorrectos|no existe/);
  await submit('offline', 'sin-red', 'Entrar sin conexión a internet', 'rosa@ejemplo.test', /conexión|internet|red/i);
  await attempt('mostrar', async () => { await button(page, 'Mostrar (Contraseña)').click(); await shot(page, name('mostrar-contrasena'), 'Contraseña a la vista con «Mostrar»'); });
  await attempt('olvide', async () => {
    state.auth = 'ok';
    await button(page, 'Olvidé mi contraseña').click();
    await shot(page, name('olvide-contrasena'), 'Recuperar contraseña: «Enviarme el enlace»');
    state.reset = 'ok';
    await button(page, 'Enviarme el enlace').click();
    await page.waitForTimeout(800);
    await shot(page, name('enlace-enviado'), 'Recuperar contraseña: enlace enviado');
    state.reset = 'invalid';
    await field(page, 'Correo de tu cuenta').fill('rosa');
    await button(page, 'Enviarme el enlace').click();
    await page.waitForTimeout(800);
    await shot(page, name('enlace-correo-invalido'), 'Recuperar contraseña con un correo inválido');
  });
  await attempt('cargando', async () => {
    state.auth = 'ok'; state.delay = 6000;
    await field(page, 'Correo de tu cuenta').fill('rosa@ejemplo.test');
    await button(page, 'Entrar').click().catch(() => undefined);
    await page.waitForTimeout(700);
    await frame(page, name('cargando-al-entrar'), 'Entrar con la respuesta tardando: «Entrando…»');
    state.delay = 0;
    await page.waitForTimeout(6500);
  });
  await attempt('dentro', async () => { await page.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 10_000 }); await shot(page, name('despues-de-entrar'), 'Dentro de la app tras entrar con una cuenta'); });
  await attempt('cuenta', async () => { await page.getByRole('tab', { name: 'Ajustes', exact: true }).click(); await page.getByRole('button', { name: /^Cuenta/ }).first().click(); await page.waitForTimeout(1500); await shot(page, name('cuenta-vinculada'), 'Ajustes › Cuenta con la cuenta vinculada'); });
  await attempt('cerrar', async () => {
    await button(page, 'Cerrar sesión').click();
    await shot(page, name('cerrar-sesion-confirmacion'), 'Ventana de confirmación de «Cerrar sesión»');
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).last().click();
    await page.waitForTimeout(1500);
    await shot(page, name('despues-de-cerrar-sesion'), 'Lo que se ve después de cerrar sesión');
  });
  await first.close();

  // 2. Crear cuenta e iniciar sesión desde Ajustes › Cuenta.
  const second = await context();
  const page2 = await second.newPage();
  page2.setDefaultTimeout(15_000);
  await page2.goto(origin);
  await skipWelcome(page2);
  await page2.getByRole('tab', { name: 'Ajustes', exact: true }).click();
  await page2.getByRole('button', { name: /^Cuenta/ }).first().click();
  await attempt('iniciar', () => shot(page2, name('cuenta-iniciar-sesion'), 'Ajustes › Cuenta › Iniciar sesión (sin cuenta)'));
  await attempt('crear', async () => { await page2.getByRole('tab', { name: 'Crear cuenta', exact: true }).click(); await shot(page2, name('cuenta-crear-formulario'), 'Ajustes › Cuenta › Crear cuenta, vacío'); });
  await attempt('crear-distintas', async () => {
    await field(page2, 'Tu nombre').fill('Rosa Ficticia');
    await field(page2, 'Correo').fill('rosa@ejemplo.test');
    await field(page2, 'Contraseña').fill('Ficticia-12345');
    await field(page2, /^Repite la contraseña/).fill('Otra-12345');
    await shot(page2, name('crear-contrasenas-distintas'), 'Crear cuenta con las dos contraseñas distintas');
  });
  await attempt('crear-existe', async () => {
    await field(page2, /^Repite la contraseña/).fill('Ficticia-12345');
    state.auth = 'exists';
    await button(page2, 'Crear cuenta y pedir acceso').click();
    await page2.waitForTimeout(1000);
    await shot(page2, name('crear-correo-ya-existe'), 'Crear cuenta con un correo que ya tiene cuenta');
  });
  await attempt('crear-ok', async () => {
    state.auth = 'ok';
    await button(page2, 'Crear cuenta y pedir acceso').click();
    await page2.waitForTimeout(1500);
    await shot(page2, name('crear-pendiente'), 'Cuenta creada: espera la aprobación');
  });
  await second.close();

  // 3. «Llevarlo a mi cuenta»: algo hecho sin cuenta y luego entrar.
  const third = await context();
  const page3 = await third.newPage();
  page3.setDefaultTimeout(15_000);
  await page3.goto(origin);
  await skipWelcome(page3);
  await page3.getByRole('tab', { name: 'Clientes', exact: true }).click();
  await button(page3, 'Agregar clienta').click();
  await page3.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Rosa Sin Cuenta');
  await button(page3, 'Guardar clienta').click();
  await page3.getByText('Rosa Sin Cuenta').first().waitFor();
  state.auth = 'ok'; state.delay = 0;
  await attempt('llevarlo', async () => {
    await page3.getByRole('tab', { name: 'Ajustes', exact: true }).click();
    await page3.getByRole('button', { name: /^Cuenta/ }).first().click();
    await field(page3, 'Correo de tu cuenta').fill('socia@ejemplo.test');
    await field(page3, 'Contraseña').fill('Ficticia-12345');
    await button(page3, 'Entrar con mi cuenta').click();
    await page3.getByRole('dialog').first().waitFor();
    await settle(page3);
    await shot(page3, name('llevarlo-ventana'), 'Ventana «¿Qué hago con lo hecho sin cuenta?»: Seguir sin cuenta, Llevarlo a mi cuenta, Borrar de este teléfono y entrar');
    await button(page3, 'Llevarlo a mi cuenta').click();
    await page3.waitForTimeout(2000);
    await shot(page3, name('llevarlo-resultado'), 'Después de «Llevarlo a mi cuenta»');
  });
  await third.close();
  server.close();
  missing.push('- Pantalla de clave («Hola de nuevo»): solo existe si se activa «Máxima seguridad» en Preferencias; se cubre en la parte de Ajustes.');
}
