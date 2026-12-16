import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

// fix/modo-sin-cuenta (P-31): what Ignacio met opening QA without an account.
describe('modo sin cuenta', () => {
  it('sin cuenta y sin ramos, Ramos explica dónde está el catálogo del taller y ofrece entrar o empezar aquí (P-31 B)', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain("export const NO_ACCOUNT_TITLE = 'Tu catálogo del taller está en tu cuenta';");
    expect(catalog).toContain('api.session !== null && !api.session.linkedCode && onOpenAccount');
    expect(catalog).toContain("action={{ label: 'Entrar con mi cuenta', onPress: onOpenAccount }} secondary={{ label: 'Empezar uno aquí', onPress: () => openRamo(null) }}");
    const nav = source('../nav/Navigator.tsx');
    // Only this visit: the gear opens the board of Ajustes, without `open`.
    expect(nav).toContain("nav.navigate('Ajustes', { open: 'cuenta' })");
    expect(nav).toContain("onSettings={() => { api.setMessage(''); nav.navigate('Ajustes'); }}");
  });
  // «Un ramo nuevo sin nada escrito no cuenta como cambiado» se prueba montado, en catalogMounted.test.ts.
});
