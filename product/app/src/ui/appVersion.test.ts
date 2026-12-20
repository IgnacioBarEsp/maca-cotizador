import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The release workflow refuses a tag that does not match app.json, so the version shown in «Ayuda» must follow it.
describe('versión visible', () => {
  it('Ayuda web y nativa derivan la versión de app.json, igual a package.json', () => {
    const app = JSON.parse(readFileSync(join(__dirname, '../../app.json'), 'utf8')).expo.version as string;
    const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')).version as string;
    const nativeHelp = readFileSync(join(__dirname, 'HelpScreen.tsx'), 'utf8');
    const webHelp = readFileSync(join(__dirname, 'Help117.web.tsx'), 'utf8');
    expect(pkg).toBe(app);
    for (const help of [nativeHelp, webHelp]) {
      expect(help).toContain("import appConfig from '../../app.json';");
      expect(help).not.toContain(`Versión ${app}`);
    }
    expect(nativeHelp).toContain('Versión {appConfig.expo.version} ·');
    expect(webHelp).toContain('const APP_VERSION = appConfig.expo.version;');
    expect(webHelp).toContain('Versión {APP_VERSION} · Web');
  });
});
