import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The release workflow refuses a tag that does not match app.json, so the version shown in «Ayuda» must follow it.
describe('versión visible', () => {
  it('Ayuda muestra la misma versión que app.json y package.json', () => {
    const app = JSON.parse(readFileSync(join(__dirname, '../../app.json'), 'utf8')).expo.version as string;
    const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')).version as string;
    const help = readFileSync(join(__dirname, 'HelpScreen.tsx'), 'utf8');
    expect(pkg).toBe(app);
    expect(help).toContain(`Versión ${app} ·`);
  });
});
