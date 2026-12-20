import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { previousLabel, routeLabel, settingsTrail, TAB_LABELS } from '../nav/routes';

const root = readFileSync(join(__dirname, 'Root.tsx'), 'utf8');
const nav = readFileSync(join(__dirname, '../nav/Navigator.tsx'), 'utf8');
const screenOf = (name: string) => nav.split(`function ${name}(`)[1]?.split('\n}\n')[0] ?? '';

describe('navegación de la app (#416)', () => {
  it('son cuatro pestañas, en el orden en que se usan', () => {
    expect(Object.values(TAB_LABELS)).toEqual(['Hoy', 'Pedidos', 'Catálogo', 'Clientas']);
    expect([...nav.matchAll(/<Tabs\.Screen name="(\w+)" component=\{(\w+)\}/g)].map((match) => match[1])).toEqual(Object.keys(TAB_LABELS));
  });

  it.each([['TodayTab', 'TodayScreen'], ['OrdersTab', 'OrdersScreen'], ['CatalogTab', 'CatalogScreen'], ['ClientsTab', 'ClientsScreen']])('%s abre %s', (tab, screen) => {
    expect(nav.split(`function ${tab}(`)[1]?.split('\n}\n')[0]).toContain(`return <${screen} `);
  });

  it('«‹» dice la pantalla que está debajo, y en las pestañas, la que se ve', () => {
    const routes = [
      { key: 'a', name: 'Inicio', state: { index: 1, routes: [{ name: 'Hoy' }, { name: 'Pedidos' }] } },
      { key: 'b', name: 'NuevaCotizacion' }, { key: 'c', name: 'Ajustar' },
    ];
    expect(previousLabel(routes, 'b')).toBe('Pedidos');
    expect(previousLabel(routes, 'c')).toBe('Ramos');
    expect(routeLabel({ name: 'Inicio' })).toBe('Hoy');
    expect(routeLabel({ name: 'Inicio', params: { screen: 'Catalogo' } })).toBe('Catálogo');
  });

  it('una cotización nueva empieza sin el presupuesto ni los borradores de la anterior (#416)', () => {
    expect(nav).toMatch(/newQuote: \(clientId: string \| null = null\) => \{\s+api\.setMessage\(''\);\s+setBudget\(NO_BUDGET\);/);
  });

  it('una venta en tienda que salió de una cotización cierra su borrador (#416)', () => {
    expect(nav.split('function SaleRoute(')[1]?.split('\n}\n')[0]).toContain('closeSoldDraft(deps, draftId)');
  });

  it('la hora y los íconos del teléfono se leen sobre el fondo de todas las pantallas, también el bloqueo (#256)', () => {
    expect(root.match(/<StatusBar\b[^>]*>/g)).toEqual(['<StatusBar style="dark" />']);
    expect(root).toContain("root: { flex: 1, backgroundColor: color.cream }");
    expect(root).toContain("<SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>");
  });

  it('nada de lo que se veía o escribía pasa a otra cuenta: toda la navegación empieza de nuevo con el dataScope (#250)', () => {
    expect(nav).toContain("const dataScope = api.session ? (api.session.dataScope ?? 'default') : 'none';");
    expect(nav).toMatch(/<FlowProvider key=\{dataScope\} api=\{api\}>\s*<NavigationContainer/);
  });

  it('con el candado puesto, «atrás» sale de MACA y no mueve la navegación de abajo', () => {
    expect(root).toContain("useBack(() => BackHandler.exitApp(), api.phase === 'frase' || api.phase === 'bloqueada');");
  });

  it('los precios sin guardar preguntan antes de perderse, venga de donde venga la salida', () => {
    for (const name of ['PricesRoute', 'QuoteRulesRoute']) expect(screenOf(name)).toContain('useLeaveGuard(navigation)');
    expect(nav).toMatch(/<Stack\.Screen name="Precios" component=\{PricesRoute\} options=\{\{ gestureEnabled: false \}\} \/>/);
    expect(nav).toMatch(/<Stack\.Screen name="Reglas" component=\{QuoteRulesRoute\} options=\{\{ gestureEnabled: false \}\} \/>/);
  });

  it('entrar o salir de la cuenta deja a la florista en Cuenta o en Guardado, con Ajustes debajo', () => {
    expect(settingsTrail('Cuenta')).toEqual(['Ajustes', 'Cuenta']);
    expect(settingsTrail('Guardado')).toEqual(['Ajustes', 'Guardado']);
    // De lo demás de Ajustes se vuelve a Ajustes; de otra pantalla, al inicio.
    expect(settingsTrail('Personas')).toEqual(['Ajustes']);
    expect(settingsTrail('Pedido')).toEqual([]);
  });

  it('apartar o vender deja el pedido sobre la pestaña de donde salió, sin el formulario debajo', () => {
    const finish = nav.split('finishOrder: (')[1]?.split('showAgenda:')[0] ?? '';
    expect(finish).toContain('state.routes[0]!,');
    expect(finish).toContain('name: screen, params: { id: order.id, notice }');
  });

  it('la ficha de la clienta y sus datos son pantallas de la pila; guardar una nueva deja su ficha, no el formulario', () => {
    expect(nav).toContain('<Stack.Screen name="Clienta" component={ClientRoute} />');
    expect(nav).toContain('<Stack.Screen name="DatosClienta" component={ClientFormRoute} options={{ gestureEnabled: false }} />');
    expect(nav).toContain("finish(id ? undefined : StackActions.replace('Clienta', { id: saved }))");
    expect(nav).toContain('if (quote) openQuote(quote);');
  });

  it('la respuesta a un aviso abre Pedidos y, encima, el pedido calculado', () => {
    expect(nav).toMatch(/reminderDestination\(ids, api\.orderData\.orders\);\s*navigationRef\.dispatch\(StackActions\.popTo\('Inicio', \{ screen: 'Pedidos' \}\)\);\s*if \(id\) navigationRef\.navigate\('Pedido', \{ id \}\);/);
    expect(nav).toContain('listenForOrderReminder((ids) => go.current.order(ids))');
  });

  it('una cuenta en sin_acceso monta SinAcceso117 con «Cerrar sesión» que cierra sesión de verdad', () => {
    expect(root).toContain("import { SinAcceso117 } from '../ui/SinAcceso117';");
    const branch = root.match(/if \(!locked && api\.sinAcceso\) \{[\s\S]*?<SinAcceso117[\s\S]*?\/>/)?.[0] ?? '';
    expect(branch).toContain('<SinAcceso117');
    expect(branch).toMatch(/onSignOut=\{\(\) => api\.signOut\(\)\}/);
    expect(root).not.toContain('clearSinAcceso');
    expect(root).toContain('if (api.sinAcceso) return <GateBody api={api} />;');
  });
});
