import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyCardText117, printCard117 } from './offerCard117';

type FakeImage = {
  tagName: 'IMG';
  alt: string;
  src: string;
  style: Record<string, string>;
  onload: (() => void) | null;
  onerror: (() => void) | null;
};

function createPrintHarness() {
  const outerCreated: string[] = [];
  const frameCreated: string[] = [];
  const outerChildren: unknown[] = [];
  const frameBodyChildren: FakeImage[] = [];
  const afterPrintListeners: Array<() => void> = [];
  let frameImage: FakeImage | null = null;

  const createObjectURL = vi.fn(() => 'blob:card-117');
  const revokeObjectURL = vi.fn();
  const focus = vi.fn();
  const print = vi.fn();
  const remove = vi.fn();
  const setAttribute = vi.fn();

  const outerAppendChild = vi.fn((node: unknown) => {
    outerChildren.push(node);
    return node;
  });

  const replaceChildren = vi.fn(() => {
    frameBodyChildren.length = 0;
  });

  const frameAppendChild = vi.fn((node: FakeImage) => {
    frameBodyChildren.push(node);
    if (node.tagName === 'IMG') {
      node.onload?.();
    }
    return node;
  });

  const frameBody = {
    style: {} as Record<string, string>,
    replaceChildren,
    appendChild: frameAppendChild,
  };

  const frameDocument = {
    body: frameBody,
    createElement: vi.fn((tag: string): FakeImage => {
      frameCreated.push(tag);
      if (tag !== 'img') throw new Error(`Unexpected frame element: ${tag}`);
      const image: FakeImage = {
        tagName: 'IMG',
        alt: '',
        src: '',
        style: {},
        onload: null,
        onerror: null,
      };
      frameImage = image;
      return image;
    }),
  };

  const frameWindow = {
    addEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'afterprint') afterPrintListeners.push(listener);
    }),
    focus,
    print,
  };

  const frame = {
    style: {} as Record<string, string>,
    tabIndex: 0,
    contentWindow: frameWindow,
    contentDocument: frameDocument,
    setAttribute,
    remove,
  };

  const outerDocument = {
    body: { appendChild: outerAppendChild },
    createElement: vi.fn((tag: string) => {
      outerCreated.push(tag);
      if (tag !== 'iframe') throw new Error(`Unexpected outer element: ${tag}`);
      return frame;
    }),
  };

  const setTimeout = vi.fn(() => 117);
  const clearTimeout = vi.fn();

  vi.stubGlobal('document', outerDocument);
  vi.stubGlobal('window', {
    setTimeout,
    clearTimeout,
    getSelection: vi.fn(() => null),
  });
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

  return {
    frame,
    frameBody,
    image: () => frameImage,
    frameBodyChildren,
    outerChildren,
    outerCreated,
    frameCreated,
    createObjectURL,
    revokeObjectURL,
    focus,
    print,
    setAttribute,
    remove,
    setTimeout,
    clearTimeout,
    afterPrintListeners,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('printCard117', () => {
  it('prints only the card image inside an isolated iframe', async () => {
    const h = createPrintHarness();
    const blob = {} as Blob;

    await expect(printCard117(blob, 'Cotización', () => true)).resolves.toBe(true);

    const image = h.image();
    expect(image).not.toBeNull();
    expect(h.outerCreated).toEqual(['iframe']);
    expect(h.frameCreated).toEqual(['img']);
    expect(h.outerChildren).toEqual([h.frame]);
    expect(h.frameBodyChildren).toEqual([image]);
    expect(h.frameBodyChildren[0]?.alt).toBe('Cotización');
    expect(h.frameBodyChildren[0]?.src).toBe('blob:card-117');
    expect(h.frameBody.style.margin).toBe('0');
    expect(h.frameBody.replaceChildren).toHaveBeenCalledTimes(1);
    expect(h.frame.setAttribute).toHaveBeenCalledWith('aria-hidden', 'true');
    expect(h.frame.tabIndex).toBe(-1);
    expect(h.createObjectURL).toHaveBeenCalledWith(blob);
    expect(h.focus).toHaveBeenCalledTimes(1);
    expect(h.print).toHaveBeenCalledTimes(1);
  });

  it('removes the iframe and revokes its URL on afterprint', async () => {
    const h = createPrintHarness();

    await expect(printCard117({} as Blob, 'Tarjeta', () => true)).resolves.toBe(true);
    expect(h.setTimeout).toHaveBeenCalledWith(expect.any(Function), 60000);

    const afterPrint = h.afterPrintListeners[0];
    expect(afterPrint).toBeTypeOf('function');
    afterPrint?.();

    expect(h.clearTimeout).toHaveBeenCalledWith(117);
    expect(h.revokeObjectURL).toHaveBeenCalledWith('blob:card-117');
    expect(h.remove).toHaveBeenCalledTimes(1);
  });

  it('does not print when current is already stale', async () => {
    const h = createPrintHarness();
    const current = vi.fn(() => false);

    await expect(printCard117({} as Blob, 'Tarjeta', current)).resolves.toBe(false);

    expect(current).toHaveBeenCalledTimes(1);
    expect(h.outerCreated).toEqual([]);
    expect(h.createObjectURL).not.toHaveBeenCalled();
    expect(h.print).not.toHaveBeenCalled();
  });

  it('cleans up without printing when current turns stale after image load', async () => {
    const h = createPrintHarness();
    let calls = 0;
    const current = vi.fn(() => {
      calls += 1;
      return calls === 1;
    });

    await expect(printCard117({} as Blob, 'Tarjeta', current)).resolves.toBe(false);

    expect(h.print).not.toHaveBeenCalled();
    expect(h.focus).not.toHaveBeenCalled();
    expect(h.remove).toHaveBeenCalledTimes(1);
    expect(h.revokeObjectURL).toHaveBeenCalledWith('blob:card-117');
  });
});

describe('copyCardText117', () => {
  it('copies text through the clipboard API', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const element = { textContent: 'Hola', isConnected: true } as unknown as HTMLElement;

    await expect(copyCardText117(element)).resolves.toBe(true);

    expect(writeText).toHaveBeenCalledWith('Hola');
  });

  it('returns false and selects the element when clipboard writing rejects', async () => {
    const writeText = vi.fn(() => Promise.reject(new Error('denied')));
    const removeAllRanges = vi.fn();
    const addRange = vi.fn();
    const range = { selectNodeContents: vi.fn() };
    const selection = { removeAllRanges, addRange };
    const getSelection = vi.fn(() => selection);
    const createRange = vi.fn(() => range);
    const element = { textContent: 'Hola', isConnected: true } as unknown as HTMLElement;

    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('window', { getSelection });
    vi.stubGlobal('document', { createRange });

    await expect(copyCardText117(element)).resolves.toBe(false);

    expect(writeText).toHaveBeenCalledWith('Hola');
    expect(getSelection).toHaveBeenCalledTimes(1);
    expect(createRange).toHaveBeenCalledTimes(1);
    expect(range.selectNodeContents).toHaveBeenCalledWith(element);
    expect(removeAllRanges).toHaveBeenCalledTimes(1);
    expect(addRange).toHaveBeenCalledWith(range);
  });
});
