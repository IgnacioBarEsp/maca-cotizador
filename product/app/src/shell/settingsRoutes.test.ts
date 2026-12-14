import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = readFileSync(join(__dirname, 'Root.tsx'), 'utf8');
const clients = readFileSync(join(__dirname, '../ui/ClientsScreen.tsx'), 'utf8');

describe('rutas de las cinco pestañas', () => {
  it.each([
    ['cotizar', 'HomeScreen'], ['pedidos', 'OrdersScreen'], ['clientes', 'ClientsScreen'],
    ['catalogo', 'CatalogScreen'], ['ajustes', 'AjustesScreen'],
  ])('%s tiene una pantalla de entrada', (tab, screen) => {
    expect(root).toMatch(new RegExp("tab === '" + tab + "'[\\s\\S]*?<" + screen + "\\b"));
  });

  it('retira la barra de marca de las pestañas y conserva Cuenta y sus alertas en Ajustes acotadas al dataScope', () => {
    expect(root).not.toContain('<BrandBar');
    expect(root).toContain("<AjustesScreen key={`${settingsScope}:${accountKey}`} api={api} initialOpen={accountPending ? 'cuenta' : null} status={status}");
    expect(root).toContain("setKeepPricesScope(page === 'precios' ? settingsScope : null)");
    expect(root).toContain('setKeepPricesScope(null);');
    const ajustes = readFileSync(join(__dirname, '../ui/AjustesScreen.tsx'), 'utf8');
    // #174 (B-R2): «Cuenta» and «Guardado y avisos» are two rows; the saving state lives in its row, not in a banner.
    expect(ajustes).toContain("if (open === 'cuenta' || open === 'guardado') return <DeviceScreen view={open}");
    expect(ajustes).toContain('const saving = useSavingSummary(api);');
    expect(ajustes).not.toContain('Abrir Cuenta');
  });

  it('la hora y los íconos del teléfono se leen sobre la crema de todas las pantallas, también el bloqueo (#256)', () => {
    expect(root.match(/<StatusBar\b[^>]*>/g)).toEqual(['<StatusBar style="dark" />']);
    expect(root).toContain("root: { flex: 1, backgroundColor: color.cream }");
    expect(root).toContain("<SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>");
  });

  it('lo escrito en una hoja no pasa a otra cuenta: cada pantalla con datos de personas va atada al dataScope (#250)', () => {
    for (const bound of ['<ClientsScreen key={settingsScope} ', '<OrdersScreen key={`${settingsScope}:${agendaKey}`} ',
      '<OrderDetail key={`${settingsScope}:${openOrder.id}`} ', '<QuoteHistoryScreen key={settingsScope} ',
      'openedConversion?.dataScope === dataScope ? openedConversion : null', 'openedQuote?.dataScope === dataScope ? openedQuote?.value ?? null : null']) {
      expect(root).toContain(bound);
    }
  });

  it('una cotización vuelve a la ficha sin sacar a la florista de Clientes', () => {
    expect(root).toMatch(/tab === 'clientes'.*onOpenQuote=\{openQuote\}/);
    expect(root).toMatch(/<BackScope active=\{!hideTabs\}>[\s\S]+?<ClientsScreen[\s\S]+?<\/BackScope>/);
    expect(root).toMatch(/<QuoteFlow[\s\S]+?backLabel=\{history.*: tabLabel\}/);
    // Back from the editor only closes it: the tab stays; the list behind keeps the draft it opened (#49).
    expect(root).toContain('onBack={leaveEditor}');
    expect(root.split('const leaveEditor')[1]?.split('const openQuote')[0]).toMatch(/api\.setMessage\(''\);[\s\S]+setQuote\(null\);\s*\};\s*$/);
    expect(root.split('const leaveEditor')[1]?.split('const openQuote')[0]).not.toContain('setTab');
    expect(clients).toContain('if (quote) onOpenQuote(quote);');
  });

  it('Atrás cierra la vista de la pestaña antes de volver a Cotizar', () => {
    expect(root.indexOf('<TabRootBack tab=')).toBeLessThan(root.indexOf('<BackScope active='));
    expect(root).toContain("active={api.phase === 'lista' && !hideTabs} onSelect={setTab}");
    expect(clients).toContain("api.phase === 'lista' && openId !== null && !client");
    expect(clients).toContain("useBack(back, api.phase === 'lista')");
    expect(clients.split('export function ClientsScreen')[1]?.split('const styles')[0]).toMatch(/<Screen>\s*<ClientList title="Clientes"/);
  });

  it('la respuesta a un aviso abre Pedidos y carga el destino calculado', () => {
    expect(root).toMatch(/setTab\('pedidos'\);[\s\S]*?setOpenOrderId\(reminderDestination\(ids, api.orderData.orders\)\);/);
    expect(root).toContain('listenForOrderReminder((ids) => openReminder.current(ids))');
  });
});
