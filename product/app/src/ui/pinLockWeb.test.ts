import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { applyShellInert117, focusShellTitle117, restoreShellFocus117, saveShellFocus117 } from './pinLock117';
import { PinCreate117, PinForgot117, PinLock117, reopenLockDialog117 } from './PinLock117.web';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('diálogos modales de PIN (#548)', () => {
  it('PinLock117 usa un <dialog> con showModal, foco en el teclado, Escape bloqueado y captura de teclas', () => {
    const pin = source('PinLock117.web.tsx');
    expect(pin).toContain('showModal()');
    expect(pin).toContain('className="buy117 pin548 pin548-lock"');
    expect(pin).toMatch(/<dialog[\s\S]*?onCancel=\{\(event\) => \{\s*event\.preventDefault\(\);/);
    expect(pin).toContain('onKeyDown={onKeyDown}');
    expect(pin).toMatch(/event\.stopPropagation\(\)/);
    expect(pin).toMatch(/\^\[0-9\]\$/);
    expect(pin).toContain('keypadRef.current?.focus()');
    expect(pin).toContain('tabIndex={-1}');
  });

  it('PinCreate117 es un <dialog> modal con foco inicial y devolución del foco al montar', () => {
    const pin = source('PinLock117.web.tsx');
    const modal = source('modalDialog117.tsx');
    expect(pin).toMatch(/<dialog[\s\S]*?data-testid="pin-create"/);
    expect(modal).toContain('previousFocus.current');
    expect(modal).toContain('previous.focus()');
    expect(pin).toContain('firstRef.current?.focus()');
  });

  it('«Olvidé mi PIN» es un <dialog> modal, Esc cierra y solo desbloquea si cerrar sesión termina bien', () => {
    const pin = source('PinLock117.web.tsx');
    const quote = source('../shell/ConnectedQuote117.tsx');
    expect(pin).toMatch(/<dialog[\s\S]*?className="pin548 pin548-forgotDialog"/);
    expect(pin).toMatch(/onCancel=\{\(event\) => \{[\s\S]*?event\.preventDefault\(\);[\s\S]*?props\.onCancel\(\);/);
    expect(pin).toContain('Los cambios sin enviar quedan guardados en este dispositivo para cuando vuelva a entrar.');
    expect(quote).toContain('signOutThenClearPin117(() => api.signOut())');
    expect(quote).not.toMatch(/clearPin117\(\);\s*setForgotPin\(false\);\s*setLocked\(false\);\s*api\.signOut\(\);/);
  });

  it('los tres diálogos se dibujan como <dialog> nativo y el PIN enfoca su teclado', () => {
    const create = renderToStaticMarkup(createElement(PinCreate117, { onDone() {}, onCancel() {} }));
    const lock = renderToStaticMarkup(createElement(PinLock117, { onUnlock() {}, onForgot() {} }));
    const forgot = renderToStaticMarkup(createElement(PinForgot117, {
      onConfirm: async () => false,
      onCancel() {},
    }));
    expect(create.startsWith('<dialog')).toBe(true);
    expect(lock.startsWith('<dialog')).toBe(true);
    expect(forgot.startsWith('<dialog')).toBe(true);
    expect(lock).toContain('data-testid="pin-lock"');
    expect(lock).toContain('tabindex="-1"');
    expect(lock).not.toContain('role="dialog"');
    expect(forgot).toContain('Los cambios sin enviar quedan guardados en este dispositivo para cuando vuelva a entrar.');
  });

  it('el shell aplica las preferencias globales y el PIN registra actividad tras desbloquear «Máxima seguridad»', () => {
    const quote = source('../shell/ConnectedQuote117.tsx');
    expect(quote).toContain('usePrefs117Effect()');
    expect(quote).toContain("window.addEventListener('wheel', touch, { passive: true })");
    expect(quote).toContain("window.addEventListener('touchstart', touch, { passive: true })");
    expect(quote).toContain("window.addEventListener('scroll', touch, true)");
    expect(quote).toMatch(/previous === 'frase' \|\| previous === 'bloqueada'[\s\S]*?writeLastPinActivity\(now\)/);
  });

  it('si «Atrás» cierra el diálogo de bloqueo, lo reabre de inmediato y el shell queda inert mientras locked', () => {
    const showModal = vi.fn();
    const setAttribute = vi.fn();
    const dialog = { open: false, showModal, setAttribute } as unknown as HTMLDialogElement;
    reopenLockDialog117(dialog, true);
    expect(showModal).toHaveBeenCalledTimes(1);
    dialog.open = true;
    reopenLockDialog117(dialog, true);
    expect(showModal).toHaveBeenCalledTimes(1);
    dialog.open = false;
    reopenLockDialog117(dialog, false);
    expect(showModal).toHaveBeenCalledTimes(1);

    const attrs = new Map<string, string>();
    const node = {
      setAttribute: (name: string, value: string) => { attrs.set(name, value); },
      removeAttribute: (name: string) => { attrs.delete(name); },
    };
    applyShellInert117(node, true);
    expect(attrs.get('inert')).toBe('');
    applyShellInert117(node, false);
    expect(attrs.has('inert')).toBe(false);

    const pin = source('PinLock117.web.tsx');
    const quote = source('../shell/ConnectedQuote117.tsx');
    expect(pin).toMatch(/onClose=\{\(\) => reopenLockDialog117\(dialogRef\.current, mountedRef\.current\)\}/);
    expect(quote).toContain('applyShellInert117');
    expect(quote).toContain('<ShellSurface inert={pinLocked}>');
  });

  it('al desbloquear, ShellSurface quita inert y devuelve el foco; el diálogo de bloqueo no lo devuelve', () => {
    const quote = source('../shell/ConnectedQuote117.tsx');
    const pin = source('PinLock117.web.tsx');
    const modal = source('modalDialog117.tsx');
    expect(quote).toMatch(/function ShellSurface[\s\S]*?saveShellFocus117\(node, active\)[\s\S]*?applyShellInert117\(node, true\)/);
    expect(quote).toMatch(/function ShellSurface[\s\S]*?applyShellInert117\(node, false\)[\s\S]*?restoreShellFocus117\(node, saved\)/);
    expect(pin).toMatch(/function PinLock117[\s\S]*?useModalDialog\(false\)/);
    expect(modal).toContain('if (!restoreFocus) return;');
    expect(modal).toMatch(/useLayoutEffect\(\(\) => \{[\s\S]*?dialog\.close\(\)[\s\S]*?\}, \[restoreFocus\]\)/);
  });

  it('si el diálogo se cierra (Atrás o close watcher), se reabre, el shell sigue inerte y el foco queda dentro', () => {
    let active: unknown = null;
    let onClose: (() => void) | null = null;
    const keypad = {
      focus: vi.fn(() => { active = keypad; }),
    };
    const dialog = {
      open: false,
      showModal: vi.fn(function (this: { open: boolean }) { this.open = true; }),
      close: vi.fn(function (this: { open: boolean }) {
        if (!this.open) return;
        this.open = false;
        onClose?.();
      }),
      querySelector: (selector: string) => (selector.includes('.pin548-keypad') ? keypad : null),
    } as unknown as HTMLDialogElement;
    onClose = () => reopenLockDialog117(dialog, true);
    dialog.showModal();
    expect(dialog.open).toBe(true);
    active = 'fuera';

    dialog.close();
    expect(dialog.open).toBe(true);
    expect(keypad.focus).toHaveBeenCalled();
    expect(active).toBe(keypad);

    const attrs = new Map<string, string>();
    const shellNode = {
      setAttribute: (name: string, value: string) => { attrs.set(name, value); },
      removeAttribute: (name: string) => { attrs.delete(name); },
    };
    applyShellInert117(shellNode, true);
    expect(attrs.get('inert')).toBe('');
    const pin = source('PinLock117.web.tsx');
    expect(pin).toMatch(/onClose=\{\(\) => reopenLockDialog117\(dialogRef\.current, mountedRef\.current\)\}/);
  });

  it('con una limpieza adversa posterior, dos frames devuelven el foco al elemento guardado', () => {
    type FakeFocus = {
      id: string;
      isConnected: boolean;
      hidden: boolean;
      getAttribute(name: string): string | null;
      setAttribute(name: string, value: string): void;
      removeAttribute(name: string): void;
      addEventListener(type: string, listener: () => void): void;
      removeEventListener(type: string, listener: () => void): void;
      blur(): void;
      focus(): void;
    };
    let active: FakeFocus | null = null;
    const make = (id: string): FakeFocus => {
      const attrs = new Map<string, string>();
      const listeners = new Map<string, Set<() => void>>();
      const el: FakeFocus = {
        id,
        isConnected: true,
        hidden: false,
        getAttribute: (name) => (attrs.has(name) ? attrs.get(name) ?? null : null),
        setAttribute: (name, value) => { attrs.set(name, value); },
        removeAttribute: (name) => { attrs.delete(name); },
        addEventListener: (type, listener) => {
          const set = listeners.get(type) ?? new Set<() => void>();
          set.add(listener);
          listeners.set(type, set);
        },
        removeEventListener: (type, listener) => {
          listeners.get(type)?.delete(listener);
        },
        blur: () => {
          for (const listener of [...(listeners.get('blur') ?? [])]) listener();
        },
        focus: () => { active = el; },
      };
      return el;
    };
    const saved = make('prefs-pin');
    const title = make('prefs-title');
    const shell = {
      setAttribute: () => {},
      removeAttribute: () => {},
      contains: (node: unknown) => node === saved || node === title,
      querySelector: () => title,
    };
    active = saved;
    expect(saveShellFocus117(shell, active)).toBe(saved);

    const frames: Array<() => void> = [];
    restoreShellFocus117(shell, saved, (callback) => { frames.push(callback); });
    expect(active).toBe(saved);
    // La limpieza tardía del diálogo mueve el foco después del primer intento.
    active = make('dialog');
    expect(frames).toHaveLength(1);
    frames.shift()?.();
    expect(active).toBe(saved);
    // El segundo frame vuelve a verificar que no se quede en el diálogo.
    active = make('dialog');
    expect(frames).toHaveLength(1);
    frames.shift()?.();
    expect(active).toBe(saved);
    expect(frames).toHaveLength(0);

    // Si el elemento guardado ya no está conectado, cae al título de la pantalla actual.
    saved.isConnected = false;
    focusShellTitle117(shell);
    expect(active).toBe(title);
    expect(title.getAttribute('tabindex')).toBe('-1');
    title.blur();
    expect(title.getAttribute('tabindex')).toBeNull();
  });

  it('respaldo en cadena: h1/h2/heading dentro de la pantalla activa y raíz con tabindex temporal', () => {
    type FakeFocus = {
      id: string;
      isConnected: boolean;
      hidden: boolean;
      getAttribute(name: string): string | null;
      setAttribute(name: string, value: string): void;
      removeAttribute(name: string): void;
      addEventListener?(type: string, listener: () => void): void;
      removeEventListener?(type: string, listener: () => void): void;
      blur?(): void;
      focus(): void;
    };
    let active: FakeFocus | null = null;
    const make = (id: string): FakeFocus => {
      const attrs = new Map<string, string>();
      const listeners = new Map<string, Set<() => void>>();
      const el: FakeFocus = {
        id,
        isConnected: true,
        hidden: false,
        getAttribute: (name) => (attrs.has(name) ? attrs.get(name) ?? null : null),
        setAttribute: (name, value) => { attrs.set(name, value); },
        removeAttribute: (name) => { attrs.delete(name); },
        addEventListener: (type, listener) => {
          const set = listeners.get(type) ?? new Set<() => void>();
          set.add(listener);
          listeners.set(type, set);
        },
        removeEventListener: (type, listener) => { listeners.get(type)?.delete(listener); },
        blur: () => { for (const listener of [...(listeners.get('blur') ?? [])]) listener(); },
        focus: () => { active = el; },
      };
      return el;
    };
    const h2 = make('clients-title');
    const root = make('screen-root');
    const screen = Object.assign(root, {
      querySelector: (selector: string) => (selector.includes('h1') ? h2 : null),
      querySelectorAll: (selector: string) => (selector.includes('h1') ? [h2] : []),
    });
    const shell = {
      setAttribute: () => {},
      removeAttribute: () => {},
      querySelector: (selector: string) => (selector === '[data-workshop-screen]' ? screen : null),
      querySelectorAll: (selector: string) => (selector === '[data-workshop-screen]' ? [screen] : []),
    };

    focusShellTitle117(shell);
    expect(active).toBe(h2);
    expect(h2.getAttribute('tabindex')).toBe('-1');
    h2.blur?.();
    expect(h2.getAttribute('tabindex')).toBeNull();

    // Visibilidad: el guardado oculto no recibe foco; cae al h2 de la pantalla.
    const saved = make('guardado');
    saved.hidden = true;
    restoreShellFocus117(shell, saved, () => {});
    expect(active).toBe(h2);

    // En Inicio no hay título: la raíz de la pantalla recibe el foco con tabindex temporal.
    h2.hidden = true;
    focusShellTitle117(shell);
    expect(active).toBe(root);
    expect(root.getAttribute('tabindex')).toBe('-1');
    root.blur?.();
    expect(root.getAttribute('tabindex')).toBeNull();
  });
});

describe('restoreShellFocus117 con diálogos abiertos', () => {
  const node = (focusLog: unknown[]) => {
    const el: Record<string, unknown> = {
      isConnected: true,
      getClientRects: () => [{}],
      getAttribute: () => null,
      setAttribute: () => {},
      removeAttribute: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    el.focus = () => { focusLog.push(el); };
    return el;
  };

  it('devuelve el foco aunque un diálogo del taller siga abierto al desbloquear', () => {
    const log: unknown[] = [];
    const saved = node(log);
    const workshopDialog = {};
    const shell = {
      setAttribute: () => {},
      removeAttribute: () => {},
      contains: (other: unknown) => other === saved || other === workshopDialog,
      querySelector: () => null,
      ownerDocument: { querySelectorAll: () => [workshopDialog] },
    };
    const frames: Array<() => void> = [];
    restoreShellFocus117(shell, saved, (callback) => { frames.push(callback); });
    expect(log).toEqual([saved]);
  });

  it('espera al diálogo del PIN y, si no se cierra, devuelve el foco al agotar la espera', () => {
    const log: unknown[] = [];
    const saved = node(log);
    const pinDialog = {};
    const shell = {
      setAttribute: () => {},
      removeAttribute: () => {},
      contains: (other: unknown) => other === saved,
      querySelector: () => null,
      ownerDocument: { querySelectorAll: () => [pinDialog] },
    };
    const frames: Array<() => void> = [];
    restoreShellFocus117(shell, saved, (callback) => { frames.push(callback); });
    expect(log).toEqual([]);
    for (let i = 0; i < 60 && frames.length > 0; i += 1) frames.shift()?.();
    expect(log.length).toBeGreaterThan(0);
    expect(log[0]).toBe(saved);
  });
});
