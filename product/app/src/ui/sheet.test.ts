import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppLock, KeyboardRoom, Modal, WebNotice117 } from './sheet';

const behaviors = vi.hoisted(() => [] as unknown[]);
vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Modal: ({ children }: { children: ReactNode }) => createElement('section', null, children),
  KeyboardAvoidingView: ({ children, behavior }: { children: ReactNode; behavior?: string }) => { behaviors.push(behavior); return children; },
}));

const src = join(__dirname, '..');
const files = readdirSync(src, { recursive: true })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && !/\.d\.ts$/.test(file))
  .map((file) => ({ file: file.replace(/\\/g, '/'), text: readFileSync(join(src, file), 'utf8') }));

/** Every way of drawing over the lock that does not go through `sheet.tsx`. */
function overTheLock(text: string): string[] {
  const native = [...text.matchAll(/(?:import|export)\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]react-native['"]/g)].map((match) => match[1]!).join(',');
  return [
    ...['Modal', 'KeyboardAvoidingView', 'Alert', 'ActionSheetIOS', 'ToastAndroid'].filter((name) => new RegExp(`\\b${name}\\b`).test(native)),
    ...(/(?:import\s+(?!type\b)[\w$]+\s*(?:,[^;'"]*)?|\*\s*(?:as\s+[\w$]+\s*)?)from\s*['"]react-native['"]|require\(['"]react-native['"]\)|import\(['"]react-native['"]\)/.test(text) ? ['react-native entero'] : []),
    ...(/\bcreatePortal\b/.test(text) ? ['createPortal'] : []),
    ...(/\b(?:window|globalThis)\.(?:alert|confirm|prompt)\b/.test(text) ? ['ventana del navegador'] : []),
    ...(/react-native\/Libraries|['"]react-native-web\b|react-native-modal|FullWindowOverlay/.test(text) ? ['ventana de otra librería'] : []),
  ];
}

describe('ventanas sobre la app (#250, M1 y M3)', () => {
  it('con MACA bloqueada ninguna ventana dibuja nada, y vuelve al desbloquear', () => {
    const app = (locked: boolean) => renderToStaticMarkup(createElement(AppLock, { locked, children: createElement(Modal, { visible: true, children: 'Lía Ficticia' }) }));
    expect(app(false)).toContain('Lía Ficticia');
    expect(app(true)).toBe('');
    expect(app(false)).toContain('Lía Ficticia');
    const nested = (outer: boolean, inner: boolean) => renderToStaticMarkup(createElement(AppLock, {
      locked: outer,
      children: createElement(AppLock, { locked: inner, children: createElement(Modal, { visible: true, children: 'Lía Ficticia' }) }),
    }));
    expect(nested(true, false)).toBe('');
    expect(nested(false, true)).toBe('');
    expect(nested(false, false)).toContain('Lía Ficticia');
  });

  it('ningún archivo abre una ventana sin pasar por sheet.tsx', () => {
    expect(files.length).toBeGreaterThan(50);
    expect(files.filter(({ file, text }) => file !== 'ui/sheet.tsx' && overTheLock(text).length > 0)
      .map(({ file, text }) => `${file}: ${overTheLock(text).join(', ')}`)).toEqual([]);
    for (const bypass of ["import { Modal } from 'react-native';", "import {\n  View,\n  Modal as Window,\n} from 'react-native';", "import * as RN from 'react-native';",
      "import RN from 'react-native';", "import RN, { View } from 'react-native';", "export * from 'react-native';", "import { Modal } from 'react-native-web';",
      "import { ToastAndroid } from 'react-native';", "window.confirm('¿Borrar?');", "import { Alert } from 'react-native';", "import { createPortal } from 'react-dom';"]) expect(overTheLock(bypass), bypass).not.toEqual([]);
  });

  it('el aviso web de mostrador respeta el bloqueo y delega su portal en sheet.tsx', () => {
    const notice = (locked: boolean) => renderToStaticMarkup(createElement(AppLock, {
      locked,
      children: createElement(WebNotice117, null, createElement('p', null, 'Aviso ficticio')),
    }));
    expect(notice(false)).toContain('Aviso ficticio');
    expect(notice(true)).toBe('');
    const sale = files.find(({ file }) => file === 'ui/CounterSale117.web.tsx')!;
    expect(sale.text).toContain('WebNotice117');
    expect(sale.text).not.toContain('createPortal');
    expect(sale.text).not.toContain("from 'react-dom'");
  });

  it('la raíz pasa el bloqueo a toda la app', () => {
    expect(files.find(({ file }) => file === 'shell/Root.tsx')!.text).toContain('<AppLock locked={locked}><Shell api={api} /></AppLock>');
  });

  it('en Android la hoja también sube con el teclado', () => {
    renderToStaticMarkup(createElement(KeyboardRoom, { style: {}, children: 'hoja' }));
    expect(behaviors).toEqual(['padding']);
  });
});
