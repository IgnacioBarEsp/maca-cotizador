import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import type { Editor117 } from './editor117';

type FocusTarget117 = 'editor-option-0' | 'editor-option-1' | 'editor-undo';

const FOCUS_SELECTOR117: Record<FocusTarget117, string> = {
  'editor-option-0': '[data-testid="editor-option-0"]',
  'editor-option-1': '[data-testid="editor-option-1"]',
  'editor-undo': '[data-testid="editor-undo"]',
};

interface Previous117 {
  sessionKey: string;
  workshop: string;
  proposal: string;
  count: number;
}

export function useSecondFocus117(
  draft: Editor117 | null,
  undoVisible: boolean,
  locked: boolean,
): void {
  const previousRef = useRef<Previous117 | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      previousRef.current = null;
      return undefined;
    }

    if (draft === null) {
      previousRef.current = null;
      return undefined;
    }

    const count = draft.options.length;
    const current: Previous117 = {
      sessionKey: draft.sessionKey,
      workshop: draft.workshop,
      proposal: draft.proposal,
      count,
    };
    const previous = previousRef.current;
    previousRef.current = current;

    if (
      previous === null ||
      locked ||
      previous.sessionKey !== current.sessionKey ||
      previous.workshop !== current.workshop ||
      previous.proposal !== current.proposal
    ) {
      return undefined;
    }

    let target: FocusTarget117 | null = null;
    if (previous.count === 1 && count === 2) {
      const activeIndex = draft.options.findIndex(option => option.id === draft.active);
      if (activeIndex === 0) target = 'editor-option-0';
      else if (activeIndex === 1) target = 'editor-option-1';
    } else if (previous.count === 2 && count === 1 && undoVisible) {
      target = 'editor-undo';
    }

    if (target === null) return undefined;

    const selector = FOCUS_SELECTOR117[target];
    const frame = requestAnimationFrame(() => {
      if (document.hidden) return;

      const nodes = document.querySelectorAll<HTMLElement>(selector);
      if (nodes.length !== 1) return;

      const node = nodes[0];
      if (node === undefined || !node.isConnected || node.hidden) return;
      if (node.closest('[hidden], [inert], [aria-hidden="true"]') !== null) return;

      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
      for (const dialog of Array.from(dialogs)) {
        if (!dialog.contains(node)) return;
      }

      node.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [draft, undoVisible, locked]);
}
