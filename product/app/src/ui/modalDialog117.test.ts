import { act, createElement, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AppLocked117 } from './appLock117';
import { ModalDialog117 } from './modalDialog117';
import { byTestId, change, click, propsOf, settle, webScreen } from '../test/webDom';

const screen = webScreen();

function Harness({ locked, startOpen = false, onEscape }: { locked: boolean; startOpen?: boolean; onEscape?: () => void }) {
  const [open, setOpen] = useState(startOpen);
  const [draft, setDraft] = useState('Borrador ficticio');
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  return createElement(
    AppLocked117.Provider,
    { value: locked },
    createElement('button', { ref: triggerRef, 'data-testid': 'trigger', onClick: () => setOpen(true) }, 'Abrir'),
    createElement('button', { 'data-testid': 'other', onClick: () => undefined }, 'Otro'),
    open ? createElement(
      ModalDialog117,
      {
        testId: 'sheet',
        returnFocusTo: triggerRef.current,
        initialFocus: (dialog: HTMLDialogElement) => dialog.querySelector<HTMLElement>('[data-autofocus]'),
        onEscape: () => { onEscape?.(); setOpen(false); },
        children: [
          createElement('input', {
            key: 'draft',
            'data-testid': 'draft',
            'data-autofocus': '',
            value: draft,
            onChange: (event: { currentTarget: { value: string } }) => setDraft(event.currentTarget.value),
          }),
          createElement('button', { key: 'close', 'data-testid': 'close', onClick: () => setOpen(false) }, 'Cerrar'),
        ],
      },
    ) : null,
  );
}

function NestedHarness() {
  const [childOpen, setChildOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  return createElement(
    AppLocked117.Provider,
    { value: false },
    createElement(
      ModalDialog117,
      {
        testId: 'parent-sheet',
        initialFocus: (dialog: HTMLDialogElement) => dialog.querySelector<HTMLElement>('[data-autofocus]'),
        children: [
          createElement('button', {
            key: 'trigger',
            ref: triggerRef,
            'data-testid': 'parent-trigger',
            'data-autofocus': '',
            onClick: () => setChildOpen(true),
          }, 'Olvidé mi PIN'),
          childOpen ? createElement(ModalDialog117, {
            key: 'child',
            testId: 'child-sheet',
            returnFocusTo: triggerRef.current,
            initialFocus: (dialog: HTMLDialogElement) => dialog.querySelector<HTMLElement>('[data-autofocus]'),
            onEscape: () => setChildOpen(false),
            children: createElement('button', {
              'data-testid': 'child-cancel',
              'data-autofocus': '',
              onClick: () => setChildOpen(false),
            }, 'Conservar'),
          }) : null,
        ],
      },
    ),
  );
}

describe('useModalDialog común (#648, #660)', () => {
  it('abre con showModal, enfoca dentro, Escape seguro y devuelve el foco al disparador', async () => {
    const escape = vi.fn();
    await screen.mount(() => createElement(Harness, { locked: false, startOpen: false, onEscape: escape }));
    const trigger = byTestId(screen.container, 'trigger')!;
    trigger.focus();
    await click(trigger);
    const dialog = byTestId(screen.container, 'sheet')!;
    expect(dialog.open).toBe(true);
    const input = byTestId(screen.container, 'draft')!;
    expect(screen.document.activeElement).toBe(input);
    const preventDefault = vi.fn();
    const event = { preventDefault, stopPropagation() {} };
    byTestId(screen.container, 'other')!.focus();
    await act(async () => {
      propsOf(dialog)!.onCancel(event);
      propsOf(dialog)!.onCancel(event);
    });
    await settle(4);
    expect(escape).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(2);
    expect(byTestId(screen.container, 'sheet')).toBeNull();
    expect(screen.document.activeElement).toBe(trigger);
  });

  it('cierra mientras AppLocked está activo y reabre al desbloquear sin perder el borrador', async () => {
    let locked = false;
    await screen.mount(() => createElement(Harness, { locked, startOpen: true }));
    await settle(4);
    const draft = byTestId(screen.container, 'draft')!;
    await change(draft, 'Borrador ficticio guardado');
    expect((byTestId(screen.container, 'draft') as any).value).toBe('Borrador ficticio guardado');
    locked = true;
    await screen.redraw();
    await settle(4);
    expect(byTestId(screen.container, 'sheet')?.open).toBe(false);
    locked = false;
    await screen.redraw();
    await settle(4);
    expect(byTestId(screen.container, 'sheet')?.open).toBe(true);
    expect((byTestId(screen.container, 'draft') as any).value).toBe('Borrador ficticio guardado');
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'draft'));
  });

  it('al cerrar un diálogo anidado devuelve el foco al disparador dentro del diálogo padre abierto', async () => {
    await screen.mount(() => createElement(NestedHarness));
    await settle(4);
    const parent = byTestId(screen.container, 'parent-sheet')!;
    const trigger = byTestId(screen.container, 'parent-trigger')!;
    expect(parent.open).toBe(true);
    expect(screen.document.activeElement).toBe(trigger);
    trigger.focus();
    await click(trigger);
    const child = byTestId(screen.container, 'child-sheet')!;
    expect(child.open).toBe(true);
    expect(screen.document.activeElement).toBe(byTestId(screen.container, 'child-cancel'));
    await act(async () => {
      await propsOf(child)!.onCancel({ preventDefault() {}, stopPropagation() {} });
    });
    await settle(4);
    expect(byTestId(screen.container, 'child-sheet')).toBeNull();
    expect(parent.open).toBe(true);
    expect(screen.document.activeElement).toBe(trigger);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    expect(screen.document.activeElement).toBe(trigger);
  });
});
