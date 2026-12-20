// Solo para pruebas: un DOM falso mínimo para montar pantallas con react-dom sin navegador. Los dobles de los componentes no
// dibujan nodos; solo hace falta que react-dom tenga dónde colgar el árbol.
import { act, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll } from 'vitest';

type Root = { render(node: ReactNode): void; unmount(): void };

function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: null, parentNode: null,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    removeChild(child: Record<string, any>) { const at = node.childNodes.indexOf(child); if (at >= 0) node.childNodes.splice(at, 1); child.parentNode = null; return child; },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: () => Object.assign(makeNode(3), { ownerDocument: fakeDoc }),
  createComment: () => Object.assign(makeNode(8), { ownerDocument: fakeDoc }),
};

/** Instala el DOM falso en el archivo de pruebas que lo llama. `beforePass` corre antes de cada pasada de dibujo. */
export function fakeScreen(beforePass: () => void) {
  const globals = globalThis as Record<string, unknown>;
  const names = ['IS_REACT_ACT_ENVIRONMENT', 'document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame'];
  const previous = Object.fromEntries(names.map((name) => [name, globals[name]]));
  let createRoot: (target: unknown) => Root;
  let root: Root | null = null;
  let element: () => ReactNode = () => null;

  const unmount = async () => { if (root) await act(async () => root?.unmount()); root = null; };
  // Dos pasadas: la segunda dibuja, desde cero, lo que cambió un efecto.
  const redraw = async () => { for (let pass = 0; pass < 2; pass += 1) await act(async () => { beforePass(); root?.render(element()); }); };

  beforeAll(async () => {
    globals.IS_REACT_ACT_ENVIRONMENT = true;
    globals.document = fakeDoc;
    globals.window = {
      document: fakeDoc,
      HTMLIFrameElement: function FakeIframe() {},
      addEventListener() {}, removeEventListener() {},
    };
    globals.requestAnimationFrame = (fn: () => void) => setTimeout(fn, 0);
    globals.cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
    const clientModule: string = 'react-dom/client';
    ({ createRoot } = await import(clientModule));
  });
  afterEach(unmount);
  afterAll(() => { Object.assign(globals, previous); });

  return {
    unmount, redraw,
    async mount(next: () => ReactNode) {
      await unmount();
      element = next;
      root = createRoot(Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc }));
      await redraw();
    },
  };
}
