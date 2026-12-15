import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

// fix/modo-sin-cuenta (P-31): what Ignacio met opening QA without an account.
describe('modo sin cuenta', () => {
  it('sin cuenta y sin ramos, Ramos explica dónde está el catálogo del taller y ofrece entrar o empezar aquí (P-31 B)', () => {
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain("export const NO_ACCOUNT_TITLE = 'Tu catálogo del taller está en tu cuenta';");
    expect(catalog).toContain('const withoutAccount = api.session !== null && !api.session.linkedCode;');
    // P-54: el vacío del sistema, con «Entrar con mi cuenta» de primario y «Empezar uno aquí» de segunda salida.
    expect(catalog).toContain("action={{ label: 'Entrar con mi cuenta', onPress: onOpenAccount }} secondary={{ label: 'Empezar uno aquí', onPress: () => openSheet({ kind: 'ramo', model: null }) }}");
    expect(catalog).toContain('const ramosEmptyState = withoutAccount && onOpenAccount ? (');
    const root = source('../shell/Root.tsx');
    expect(root).toContain("initialOpen={accountPending ? 'cuenta' : null}");
    // Only once: the next visit to Ajustes opens its board, not Cuenta again.
    expect(root).toContain('onOpenPage={(page) => { setAccountPending(false);');
  });

  it('un ramo nuevo sin nada escrito no cuenta como cambiado y un solo «‹ Catálogo» sale', () => {
    const ramo = source('RamoScreen.tsx');
    expect(ramo).toContain('const dirty = model === null ? snapshot !== blank : snapshot !== initial;');
    expect(ramo).not.toContain('const dirty = model === null ||');
    expect(ramo).toMatch(/if \(panel === 'name' && name\.trim\(\) === ''\) setPanel\(null\);\n\s+else if \(panel !== null\)/);
  });
});
