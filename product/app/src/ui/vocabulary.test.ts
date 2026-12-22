// Florist language (plan de experiencia §3): every text the user can see is checked against the words of the system
// that the glossary replaces. The test reads the sources, so a new screen cannot bring those words back unnoticed.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import ts from 'typescript';

const ROOT = join(__dirname, '..', '..');
const SOURCES = [
  ...readdirSync(join(ROOT, 'src', 'ui')).filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.')).map((file) => join('src', 'ui', file)),
  ...readdirSync(join(ROOT, 'src', 'shell')).filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.')).map((file) => join('src', 'shell', file)),
  ...readdirSync(join(ROOT, 'src', 'quote')).filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.')).map((file) => join('src', 'quote', file)),
  ...readdirSync(join(ROOT, 'src', 'order')).filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.')).map((file) => join('src', 'order', file)),
  join('src', 'catalog', 'repository.ts'),
  join('src', 'catalog', 'bin555.ts'),
  join('src', 'catalog', 'images.ts'),
  join('src', 'catalog', 'package.ts'),
  join('..', 'shared', 'src', 'domain', 'catalog-package.ts'),
  join('src', 'platform', 'photo.ts'),
  join('src', 'platform', 'haptics.ts'),
  join('src', 'platform', 'haptics.native.ts'),
  join('src', 'platform', 'share.ts'),
  join('src', 'platform', 'share-result.ts'),
  join('src', 'platform', 'share.native.ts'),
  join('src', 'platform', 'store.ts'),
  join('src', 'platform', 'store.native.ts'),
  join('src', 'platform', 'notifications.ts'),
  join('src', 'platform', 'notifications.native.ts'),
  join('src', 'platform', 'import-files.native.ts'),
  join('..', 'shared', 'src', 'domain', 'order.ts'),
  join('src', 'storage', 'sqlite-store.ts'),
  join('src', 'storage', 'indexeddb-store.ts'),
  join('..', 'shared', 'src', 'protocol', 'engine.ts'),
  join('src', 'sync', 'identity.ts'),
  join('src', 'storage', 'web-crypto.ts'),
  join('..', 'shared', 'src', 'domain', 'catalog-import.ts'),
];

/** Glossary «no se usa» → «se usa» (plan de experiencia, plan 3). */
const BANNED: { word: RegExp; instead: string }[] = [
  // The old «Más» tab. «Más detalles» of the supply sheet is the row approved in round 3 of that sheet (#120).
  { word: /\bMás\b(?! detalles)/, instead: 'Ajustes u otro nombre que describa la acción' },
  { word: /mis precios/i, instead: 'Precios' },
  { word: /este teléfono y tu cuenta/i, instead: 'Cuenta' },
  { word: /\bmateriales?\b/i, instead: 'flores e insumos' },
  { word: /\bmodelos?\b/i, instead: 'ramos' },
  { word: /\bfactor(es)?\b/i, instead: 'precio al 100 %' },
  { word: /multiplicador/i, instead: '«tu costo ×»' },
  { word: /sincroniz/i, instead: '«Todo guardado»' },
  { word: /\bvincul|víncul/i, instead: '«entrar con tu cuenta»' },
  { word: /dispositivo/i, instead: '«este teléfono»' },
  { word: /\bregistros?\b/i, instead: 'el nombre de lo que se guarda' },
  { word: /almacenamiento/i, instead: '«que todo guarde bien»' },
  { word: /unidad de receta/i, instead: '«se cuenta por»' },
  { word: /frase de acceso/i, instead: '«tu clave secreta»' },
  { word: /\bservidor\b/i, instead: '«tu cuenta»' },
  { word: /\boutbox\b|duplicate operation id|expo_public_[a-z_]+/i, instead: 'una acción clara para continuar' },
  // A-10 (#208): one name for the state and its button, the real title on the way back, and the house quotes.
  { word: /en preparación|pasar a producción/i, instead: '«Armando» y «Empezar a armar»' },
  { word: /editar cotización/i, instead: '«Ajustar la cotización», el título de esa pantalla' },
  { word: /[“”]/, instead: 'las comillas «»' },
];

/** Text the user can read: string literals, template literals and JSX text; code tokens and TypeScript generics do not count. */
function visibleTexts(source: string, path = 'source.tsx'): string[] {
  const kind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const parsed = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
  const texts: string[] = [];
  const push = (raw: string): void => {
    // Interpolations are code: ${factor.label} is not a word the user reads.
    const text = raw.replace(/\$\{[^}]*\}/g, ' ');
    // Code tokens such as 'material' (an entity name) or 'bad_fields' are not shown to anybody.
    if (/^[a-z0-9_:./-]*$/.test(text) && !BANNED.some(({ word }) => word.test(text) && /outbox|expo_public/i.test(text))) return;
    texts.push(text);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isImportEqualsDeclaration(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      push(node.text);
      return;
    }
    if (ts.isTemplateExpression(node)) {
      let raw = node.head.text;
      for (const span of node.templateSpans) raw += ` ${span.literal.text}`;
      push(raw);
      return;
    }
    if (ts.isJsxText(node)) {
      const text = node.text.replace(/\s+/g, ' ').trim();
      if (text) texts.push(text);
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  return texts;
}

const WELCOME_PERMITTED_TEXTS: readonly string[] = [
  'Sin cuenta, todo queda en este teléfono.',
  'El taller requiere iniciar sesión.',
];

/** Textos literales de v1.17 (#548): «Como en este dispositivo» y los avisos de PIN con ese término. */
const PREFS117_PERMITTED_TEXTS: readonly string[] = [
  'Como en este dispositivo',
  'Depende del modo del dispositivo.',
  'En este dispositivo',
  '¿Quitar el bloqueo con PIN de este dispositivo?',
];
/** Etiqueta literal del estado en «Seguimiento de pedidos» de v1.17 (#560), la misma que lee la página pública. */
const TRACK117_PERMITTED_TEXTS: readonly string[] = ['En preparación'];
const PINLOCK117_PERMITTED_TEXTS: readonly string[] = [
  'Solo en este dispositivo',
  'Se cerrará la sesión en este dispositivo y se quitará el PIN. Los cambios sin enviar quedan guardados en este dispositivo para cuando vuelva a entrar. Los datos del taller no se borran.',
];
/** Textos de navegación v1.18 de Ayuda (#654): «Más» es el nombre vigente de la pestaña/destino. */
const HELP118_PERMITTED_TEXTS: readonly string[] = [
  'Más',
  'Mi página reúne tus ramos, fotos, reseñas y publicaciones. Se edita desde Más; la vista previa es local y no publica nada.',
  'Se edita desde Más, en «Mi página». La vista previa es local, muestra el borrador dentro de Mi página y no publica cambios.',
  'Cotizar: fotos, presupuesto y receta. Agenda: entregas, pagos, comprobantes y compras. Clientes: historial y notas. En Más: Compras, Flores e insumos, Administrar ramos (recetas), Mi página, Reglas y precios, Avisos, Ajustes y Ayuda.',
  'En Más, el grupo «El taller» reúne Compras, Flores e insumos y Administrar ramos (recetas y tamaños). En Compras puedes marcar insumos y abrir el desglose. Clientes guarda historial y notas. En Tu tienda y tus ventas están Mi página, Fechas y promociones, Ventas por temporada y Reglas y precios; Avisos está en Pedidos y cotizaciones. En Ajustes están la apariencia, la Agenda, el sonido, el PIN y el modo de descontar flores e insumos. Volver conserva la búsqueda.',
];
/** Textos exactos del HTML v1.17 aprobado para Ajustes del taller (#557). */
const SETTINGS117_PERMITTED_TEXTS: readonly string[] = [
  'Como mi dispositivo',
  'Como en este dispositivo',
  'Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.',
  'Los registros pasan a la Papelera. Podrás recuperar este lote mientras siga allí.',
  'Solo vuelven a la lista los registros del último lote que sigan en la Papelera.',
];

/** Textos literales de v1.17 de la Papelera (#555), copiados del SDD connect-workshop-bin-web-v117. */
const BIN555_PERMITTED_TEXTS: readonly string[] = [
  'Se conservan pedidos, pagos y cotizaciones. Puedes recuperar   en Más → Papelera.',
  'En Más → Papelera.',
];
/** Canon v1.18 (P-134) approved label for the catalog filter. */
const HOME_CATALOG117_PERMITTED_TEXTS: readonly string[] = ['Más vendidos'];
/** Canon v1.18 (P-134) approved label of the row menu action in the single gesture engine. */
const GESTOS118_PERMITTED_TEXTS: readonly string[] = ['Más'];

function bannedTexts(file: string, texts: readonly string[]): string[] {
  const isBin555 = file === join('src', 'ui', 'MoveToBin555.web.tsx');
  const isWelcome = file === join('src', 'ui', 'Welcome117.tsx');
  const isMoreMenu117 = file === join('src', 'ui', 'moreMenu117.ts');
  const isMore117 = file === join('src', 'ui', 'More117.tsx');
  const isWorkshopNav117 = file === join('src', 'ui', 'workshopNav117.ts');
  const isEditorScreen117 = file === join('src', 'ui', 'EditorScreen117.tsx');
  const isPrefs117 = file === join('src', 'ui', 'Preferences117.web.tsx');
  const isHelp117 = file === join('src', 'ui', 'Help117.web.tsx');
  const isPinLock117 = file === join('src', 'ui', 'PinLock117.web.tsx');
  const isSettings117 = file === join('src', 'order', 'settings117.ts');
  const isTrack117 = file === join('src', 'order', 'track117.ts');
  const isRules117 = file === join('src', 'ui', 'Rules117.web.tsx');
  const isGestos118 = file === join('src', 'ui', 'gestosWeb118.ts');
  const isWorkshopNavWeb118 = file === join('src', 'ui', 'WorkshopHeader117.web.tsx') || file === join('src', 'ui', 'WorkshopDock117.web.tsx');
  const isQuoteWebActions118 = file === join('src', 'ui', 'QuoteWorkspace117.web.tsx') || file === join('src', 'ui', 'EditorScreen117.web.tsx') || file === join('src', 'ui', 'SentQuoteScene118.web.tsx');
  return texts.flatMap((text) =>
    BANNED.filter((rule) =>
      rule.word.test(text) &&
      !(isWelcome && rule.word.source === 'dispositivo' && WELCOME_PERMITTED_TEXTS.includes(text)) &&
      !(isPrefs117 && rule.word.source === 'dispositivo' && PREFS117_PERMITTED_TEXTS.includes(text)) &&
      !(isPinLock117 && rule.word.source === 'dispositivo' && PINLOCK117_PERMITTED_TEXTS.includes(text)) &&
      !(isSettings117 && SETTINGS117_PERMITTED_TEXTS.includes(text)) &&
      !(isTrack117 && rule.word.source === 'en preparación|pasar a producción' && TRACK117_PERMITTED_TEXTS.includes(text)) &&
      !(isMoreMenu117 && rule.word.source === '\\bregistros?\\b' && text === 'Recuperar registros y pedidos cancelados') &&
      !((isMore117 || isWorkshopNav117) && rule.word.source === '\\bMás\\b(?! detalles)' && text === 'Más') &&
      !(isEditorScreen117 && rule.word.source === '\\bMás\\b(?! detalles)' && text === 'Más opciones de cotización') &&
      !(isRules117 && rule.word.source === '\\bMás\\b(?! detalles)' && text === 'Volver a Más') &&
      !(isHelp117 && rule.word.source === '\\bMás\\b(?! detalles)' && HELP118_PERMITTED_TEXTS.includes(text)) &&
      !(isBin555 && rule.word.source === '\\bMás\\b(?! detalles)' && BIN555_PERMITTED_TEXTS.includes(text)) &&
      !(isGestos118 && rule.word.source === '\\bMás\\b(?! detalles)' && GESTOS118_PERMITTED_TEXTS.includes(text)) &&
      !(isWorkshopNavWeb118 && rule.word.source === '\\bMás\\b(?! detalles)' && text === 'Más') &&
      !(isQuoteWebActions118 && rule.word.source === '\\bMás\\b(?! detalles)' && text === 'Más acciones') &&
      !(file === join('src', 'ui', 'HomeCatalog117.tsx') && rule.word.source === '\\bMás\\b(?! detalles)' && HOME_CATALOG117_PERMITTED_TEXTS.includes(text))
    ).map((rule) => `«${text.trim().slice(0, 80)}» → usa ${rule.instead}`));
}

describe('lenguaje de florería en lo que ve la usuaria', () => {
  for (const file of SOURCES) {
    it(`${file} no usa palabras de sistema`, () => {
      const source = readFileSync(join(ROOT, file), 'utf8');
      const copy = file.endsWith('sqlite-store.ts') || file.endsWith('indexeddb-store.ts')
        ? source.split('\n').filter((line) => line.includes('throw new Error')).join('\n') : source;
      const texts = visibleTexts(copy, file);
      if (file === join('src', 'ui', 'Welcome117.tsx')) {
        for (const allowed of WELCOME_PERMITTED_TEXTS) {
          expect(texts.filter((text) => text === allowed)).toHaveLength(1);
        }
      }
      if (file === join('src', 'ui', 'EditorScreen117.tsx')) {
        expect(texts.filter((text) => text === 'Más opciones de cotización')).toHaveLength(1);
      }
      const found = bannedTexts(file, texts);
      expect(found).toEqual([]);
    });
  }

  it('la prueba sí detecta una palabra prohibida', () => {
    const texts = visibleTexts(`const a = <Text>Elige un material</Text>; setMessage('Vincula el dispositivo'); kind === 'material';`);
    expect(texts).toContain('Elige un material');
    expect(texts).toContain('Vincula el dispositivo');
    expect(texts).not.toContain('material');
  });

  it('solo permite «Más opciones de cotización» exacto en EditorScreen117.tsx', () => {
    const editor = join('src', 'ui', 'EditorScreen117.tsx');
    expect(bannedTexts(editor, ['Más opciones de cotización'])).toEqual([]);
    expect(bannedTexts(join('src', 'ui', 'More117.tsx'), ['Más opciones de cotización'])).toHaveLength(1);
    expect(bannedTexts(editor, ['Más opciones de cotización extra'])).toHaveLength(1);
    expect(bannedTexts(editor, ['Vincula', 'dispositivo'])).toHaveLength(2);
  });

  it('solo permite «Más» canónico exacto en el menú de gestosWeb118.ts', () => {
    const gestos = join('src', 'ui', 'gestosWeb118.ts');
    const other = join('src', 'ui', 'Other.tsx');
    expect(bannedTexts(gestos, ['Más'])).toEqual([]);
    expect(bannedTexts(gestos, ['Más extra'])).toHaveLength(1);
    expect(bannedTexts(other, ['Más'])).toHaveLength(1);
  });

  it('no confunde genéricos de TypeScript con texto JSX', () => {
    const texts = visibleTexts([
      "const [a, setA] = useState<{ intent: string } | null>(null);",
      "const platformOrdersEnabled = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED === 'true';",
      "const [b, setB] = useState<{ item: string }>({ item: 'x' });",
      "return <Text>Reintentar</Text>;",
    ].join('\n'));
    expect(texts).toContain('Reintentar');
    expect(texts.some((text) => text.includes('platformOrdersEnabled'))).toBe(false);
  });

  it('solo permite «Volver a Más» exacto en Rules117.web.tsx', () => {
    const rules = join('src', 'ui', 'Rules117.web.tsx');
    expect(bannedTexts(rules, ['Volver a Más'])).toEqual([]);
    expect(bannedTexts(join('src', 'ui', 'Other.tsx'), ['Volver a Más'])).toHaveLength(1);
    expect(bannedTexts(rules, ['Volver a Más extra'])).toHaveLength(1);
  });

  it('no permite textos aprobados modificados ni en otros archivos', () => {
    const welcome = join('src', 'ui', 'Welcome117.tsx');
    const other = join('src', 'ui', 'Other.tsx');
    for (const text of WELCOME_PERMITTED_TEXTS) {
      expect(bannedTexts(welcome, [`${text} extra`])).toEqual([]);
    }
    expect(bannedTexts(welcome, ['Con tu cuenta puedes entrar desde otros dispositivos.'])).toHaveLength(1);
    expect(bannedTexts(other, ['Este dispositivo guarda todo.'])).toHaveLength(1);
  });

  it('permite solo los textos exactos de HTML v1.17 en sus archivos', () => {
    const moreMenu = join('src', 'ui', 'moreMenu117.ts');
    const more = join('src', 'ui', 'More117.tsx');
    const workshopNav = join('src', 'ui', 'workshopNav117.ts');
    const other = join('src', 'ui', 'Other.tsx');
    const registro = 'Recuperar registros y pedidos cancelados';
    expect(bannedTexts(moreMenu, [registro])).toHaveLength(0);
    expect(bannedTexts(moreMenu, [`${registro} extra`])).toHaveLength(1);
    expect(bannedTexts(other, [registro])).toHaveLength(1);
    expect(bannedTexts(more, ['Más'])).toHaveLength(0);
    expect(bannedTexts(more, ['Más extra'])).toHaveLength(1);
    expect(bannedTexts(workshopNav, ['Más'])).toHaveLength(0);
    expect(bannedTexts(workshopNav, ['Más extra'])).toHaveLength(1);
    expect(bannedTexts(workshopNav, ['Extra Más'])).toHaveLength(1);
    expect(bannedTexts(other, ['Más'])).toHaveLength(1);
    const settings117 = join('src', 'order', 'settings117.ts');
    expect(bannedTexts(settings117, SETTINGS117_PERMITTED_TEXTS)).toEqual([]);
    expect(bannedTexts(settings117, [`${SETTINGS117_PERMITTED_TEXTS[0]} extra`])).toHaveLength(1);
    expect(bannedTexts(other, ['Como mi dispositivo'])).toHaveLength(1);
  });

  it('detecta los nombres antiguos en títulos, etiquetas y avisos', () => {
    const texts = visibleTexts('<Title>Más</Title><BackBar label="Más opciones" /><Notice>Revisa «Mis precios» en «Este teléfono y tu cuenta».</Notice>');
    expect(texts.flatMap((text) => BANNED.slice(0, 3).filter(({ word }) => word.test(text)))).toHaveLength(4);
  });

  it('detecta vocabulario de sistema en avisos y acciones de pedido', () => {
    const texts = visibleTexts("const title = 'Sincronizar pedidos'; const body = 'Abre el registro en el dispositivo';");
    const rejected = texts.filter((text) => BANNED.some(({ word }) => word.test(text)));
    expect(rejected).toEqual(['Sincronizar pedidos', 'Abre el registro en el dispositivo']);
  });

  it('detecta los nombres viejos del pedido, el regreso sin el título real y las comillas inglesas (A-10)', () => {
    const texts = visibleTexts(`<Button label='Pasar a producción' /><BackBar label="Editar cotización" /><Notice>Se guardó “Ramo”.</Notice><Text>En preparación</Text>`);
    expect(texts.filter((text) => BANNED.some(({ word }) => word.test(text))))
      .toEqual(['Pasar a producción', 'Editar cotización', 'Se guardó “Ramo”.', 'En preparación']);
  });

  it('detecta los errores técnicos originales aunque estén en minúsculas', () => {
    const texts = visibleTexts("setMessage('outbox'); setMessage('duplicate operation id'); setMessage('EXPO_PUBLIC_FIREBASE_API_KEY');");
    expect(texts.filter((text) => BANNED.some(({ word }) => word.test(text))))
      .toEqual(['outbox', 'duplicate operation id', 'EXPO_PUBLIC_FIREBASE_API_KEY']);
  });
});
