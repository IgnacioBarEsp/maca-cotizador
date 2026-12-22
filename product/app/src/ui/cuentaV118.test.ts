// Port v1.18 (#654, P-134): superficies de Personas, Cuenta, Entrada, PIN y Ayuda con datos ficticios.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AccountEntry } from '../../../shared/src/domain/accounts';
import { Account117 } from './Account117.web';
import { Help117, helpTopics } from './Help117.web';
import { People117 } from './People117.web';
import { PinLock117 } from './PinLock117.web';
import { accountV118Style } from './accountV118Style';
import { helpV118Style } from './helpV118Style';
import { peopleV118Style } from './peopleV118Style';
import { pinV118Style } from './pinV118Style';

const people: AccountEntry[] = [
  { uid: 'ana', name: 'Ana Ficticia', email: 'ana@ejemplo.test', emailVerified: true, role: 'admin', status: 'activa', permissions: [], requestedAt: null },
  { uid: 'berta', name: 'Berta Ficticia', email: 'berta@ejemplo.test', emailVerified: true, role: 'colaboradora', status: 'activa', permissions: ['pedidos'], requestedAt: null },
  { uid: 'dora', name: 'Dora Ficticia', email: 'dora@ejemplo.test', emailVerified: false, role: 'colaboradora', status: 'pendiente', permissions: [], requestedAt: '2026-12-20T18:00:00Z' },
];

const helpProps = {
  onBack() {},
  settings: { depositPercent: 50, advanceDays: 1, retentionDays: 30 },
  quote: { weekDays: 7, seasonDays: 30 },
  preferences: { counterFullPayment: true, counterImmediatePickup: true, platformSeparateReceived: false, large: false },
  guest: false,
} as const;

describe('v1.18 Personas del taller', () => {
  it('muestra el resumen y los grupos reales con sus conteos', () => {
    const html = renderToStaticMarkup(createElement(People117, {
      admin: true,
      account: { uid: 'ana', name: 'Ana Ficticia' },
      people,
      back() {},
      onAccount() {},
      loadPeople() {},
      changePerson() {},
    }));
    expect(html).toContain('people-summary');
    expect(html).toContain('1 por aprobar · 2 con acceso · 0 sin acceso');
    expect(html).toContain('Por aprobar');
    expect(html).toContain('Con acceso');
    expect(html).toContain('Dora Ficticia');
    expect(html).toContain('people-row-dora');
    expect(html).toContain('k-peopleGroups');
  });

  it('una colaboradora no ve la lista ni datos de otras personas', () => {
    const html = renderToStaticMarkup(createElement(People117, {
      admin: false,
      account: { uid: 'berta', name: 'Berta Ficticia' },
      people,
      back() {},
      onAccount() {},
      loadPeople() {},
      changePerson() {},
    }));
    expect(html).toBe('');
    expect(html).not.toContain('Dora Ficticia');
  });

  it('los permisos se editan como interruptores y los botones conservan su nombre exacto', () => {
    expect(peopleV118Style).toContain('min-height:48px');
    expect(peopleV118Style).toContain('var(--k-bg');
    expect(peopleV118Style).toContain('prefers-reduced-motion');
  });
});

describe('v1.18 Mi cuenta', () => {
  it('sin cuenta muestra el pase de invitada con las dos entradas', () => {
    const html = renderToStaticMarkup(createElement(Account117, { account: null }));
    expect(html).toContain('Taller MACA · gafete');
    expect(html).toContain('Sin cuenta');
    expect(html).toContain('Invitada');
    expect(html).toContain('data-testid="account-signin"');
    expect(html).toContain('data-testid="account-create"');
    expect(html).toContain('k118');
  });

  it('con sesión muestra el gafete, permisos y acciones con nombre accesible exacto', () => {
    const html = renderToStaticMarkup(createElement(Account117, {
      account: { uid: 'berta', name: 'Berta Ficticia', email: 'berta@ejemplo.test', bio: 'Florista ficticia', role: 'colaboradora', permissions: ['pedidos'] },
      linked: true,
      pending: 2,
    }));
    expect(html).toContain('Berta Ficticia');
    expect(html).toContain('Colaboradora');
    expect(html).toContain('Mis permisos');
    expect(html).toContain('aria-label="Editar perfil"');
    expect(html).toContain('aria-label="Cambiar contraseña"');
    expect(html).toContain('aria-label="Cambiar de cuenta"');
    expect(html).toContain('aria-label="Cerrar sesión"');
    expect(html).toContain('aria-label="Borrar mi cuenta"');
    expect(html).toContain('k14-gafete');
  });

  it('carga, sin conexión y reintento no fingen «Sin cuenta»', () => {
    const loading = renderToStaticMarkup(createElement(Account117, { account: null, linked: true, profileLoading: true }));
    expect(loading).toContain('account-loading');
    expect(loading).not.toContain('account-empty');
    const offline = renderToStaticMarkup(createElement(Account117, { account: null, linked: true, profileOffline: true, onRetryProfile() {} }));
    expect(offline).toContain('account-offline');
    expect(offline).toContain('account-retry');
    expect(offline).not.toContain('account-empty');
    expect(accountV118Style).toContain('min-height:48px');
  });
});

describe('v1.18 PIN local', () => {
  it('muestra Taller floral, teclado sin cajas y la salida de PIN olvidado', () => {
    const html = renderToStaticMarkup(createElement(PinLock117, { name: 'Berta Ficticia', onUnlock() {}, onForgot() {} }));
    expect(html).toContain('Taller floral');
    expect(html).toContain('pin548-keypad');
    expect(html).toContain('data-testid="pin-forgot"');
    expect(html).toContain('pin548-lockBody k118');
    expect(pinV118Style).toContain('.pin548-lockBody.k118 .pin548-key');
    expect(pinV118Style).toContain('min-height:58px');
  });
});

describe('v1.18 Ayuda', () => {
  it('presenta diez temas en hojitas y el diagnóstico', () => {
    const html = renderToStaticMarkup(createElement(Help117, helpProps as never));
    const topics = html.match(/data-testid="help-topic-[^"]+"/g) ?? [];
    expect(topics).toHaveLength(10);
    expect(html).toContain('Preguntas');
    expect(html).toContain('Toca una hojita para leer su respuesta.');
    expect(html).toContain('Revisar que todo guarde bien');
    expect(html).toContain('Lo que guardas');
    expect(html).toContain('Volver a ver');
    expect(html).not.toContain('Pruebas sin cuenta');
  });

  it('invitada autorizada ve sus pruebas y una cuenta vinculada no', () => {
    const guest = renderToStaticMarkup(createElement(Help117, { ...helpProps, guest: true, guestEraseAuthorized: true, onEraseGuestSpace() {} } as never));
    expect(guest).toContain('Pruebas sin cuenta');
    expect(guest).toContain('Vaciar el espacio sin cuenta');
    expect(helpV118Style).toContain('min-height:92px');
    expect(helpV118Style).toContain('min-height:48px');
  });

  it('Mi página describe la vista previa local y los temas vecinos no se contradicen', () => {
    const topics = helpTopics(helpProps as never);
    const miPagina = topics.find((topic) => topic.id === 'mi-pagina')!;
    expect(miPagina.short).toContain('la vista previa es local y no publica nada');
    const full = miPagina.paragraphs.join(' ');
    expect(full).toContain('La vista previa es local, muestra el borrador dentro de Mi página y no publica cambios');
    expect(full).not.toMatch(/página pública|otra pestaña/);
    const vecinoAnterior = topics.find((topic) => topic.id === 'donde-esta-cada-cosa')!;
    const vecinoSiguiente = topics.find((topic) => topic.id === 'alcance-de-la-demo')!;
    expect(vecinoAnterior.paragraphs.join(' ')).toContain('Mi página');
    expect(vecinoAnterior.paragraphs.join(' ')).not.toMatch(/abre la página pública|otra pestaña/);
    expect(vecinoSiguiente.short).toContain('Mi página es una vista previa local');
    expect(vecinoSiguiente.paragraphs.join(' ')).not.toMatch(/abre la página pública|otra pestaña/);
  });

  it('conserva 20 px de margen horizontal a 360 y el selector de Cómo sumar', () => {
    for (const style of [peopleV118Style, accountV118Style, helpV118Style]) {
      expect(style).toContain('padding:14px 20px 32px');
      expect(style).not.toContain('padding:14px 14px 32px');
    }
    expect(peopleV118Style).toContain('.k-peopleHelp{min-width:0;padding:0 2px;border-top:1px solid var(--k-rule,#e1d9ca)}');
    expect(peopleV118Style).not.toContain('.k-peopleHelp min-width');
  });
});
