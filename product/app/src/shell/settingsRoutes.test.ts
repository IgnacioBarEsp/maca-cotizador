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
    expect(root).toMatch(new RegExp("tab === '" + tab + "' && <(?:" + screen + ")\\b"));
  });

  it('la barra de marca abre Cuenta en Ajustes', () => {
    expect(root).toMatch(/const openAccount = \(\) => \{\s*setSettingsOpen\('cuenta'\);[\s\S]*?setTab\('ajustes'\);/);
    expect(root).toContain('onPress={openAccount}');
    expect(root).toContain('initialOpen={settingsOpen}');
    const brand = readFileSync(join(__dirname, '../ui/kit.tsx'), 'utf8').split('export function BrandBar')[1]?.split('export function BackBar')[0];
    expect(brand).toContain('<Pressable accessibilityRole="button"');
    expect(brand).toContain('Abrir «Tu cuenta y este teléfono»');
    expect(brand).not.toMatch(/status\.needsAction\s*\?\s*\(\s*<Pressable/);
  });

  it('una cotización vuelve a la ficha sin sacar a la florista de Clientes', () => {
    expect(root).toMatch(/tab === 'clientes'.*onOpenQuote=\{openQuote\}/);
    expect(root).toMatch(/<BackScope active=\{!hideTabs\}>[\s\S]+?<ClientsScreen[\s\S]+?<\/BackScope>/);
    expect(root).toMatch(/<QuoteFlow[\s\S]+?backLabel=\{history.*: tabLabel\}/);
    expect(root).toContain("onBack={() => { api.setMessage(''); setQuote(null); }}");
    expect(clients).toContain('onPress={() => onOpenQuote(quote)}');
  });

  it('Atrás cierra la vista de la pestaña antes de volver a Cotizar', () => {
    expect(root.indexOf('<TabBack enabled=')).toBeLessThan(root.indexOf('<BackScope active='));
    expect(root).toContain("!hideTabs && tab !== 'cotizar'} onBack={() => setTab('cotizar')}");
    expect(clients).toContain("api.phase === 'lista' && view.kind !== 'list' && !formOpen");
    expect(clients.split('export function ClientsScreen')[1]?.split('const styles')[0]).toMatch(/\{header\}\s*<Screen>\s*<Title size="title">Clientes<\/Title>/);
  });

  it('la respuesta a un aviso abre Pedidos y carga el destino calculado', () => {
    expect(root).toMatch(/const destination = reminderDestination[\s\S]*?setTab\('pedidos'\);[\s\S]*?setOpenOrderId\(destination.orderId\);/);
    expect(root).toContain('listenForOrderReminder((id) => openReminder.current(id))');
  });
});
