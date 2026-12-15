// Visual contract of the MACA screens (docs/residencia/ux/07-contrato-visual.md). The card the client receives is the
// reference: paper, the serif for names and amounts, the cream-gold panel for the price. These checks fail when a
// screen rebuilds a recipe, a price or a bouquet list from generic pieces instead of the shared ones.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { color, type as typeStyles } from './theme';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');
const styleOf = (file: string, name: string) => new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(source(file))?.[1] ?? '';
const hasHistoryListFilterContract = (history: string) =>
  ['<TitleFilter', '<SearchBox', 'FILTER_TITLES', 'HISTORY_FILTERS'].every((piece) => history.includes(piece))
  && !/<(?:PaperSegments|OrderDisclosure|AmountPanel|Eyebrow|Tag|Chips|Card|OrderEmpty)\b/.test(history)
  && !history.includes('Otros estados');

const hasAgendaListFilterContract = (screen: string) =>
  ['<TitleFilter', '<SearchBox', 'DAYS', 'AGENDA_TABS', 'agendaOrders'].every((piece) => screen.includes(piece))
  && !/<(?:PaperSegments|Eyebrow|GoldDrawing|OrderEmpty|Chips|Tag|Card|AmountPanel)\b/.test(screen);

const hasBouquetSheetInPlaceContract = (text: string) =>
  ['<RecipeRow', '<Stepper', '<RecipeAddRow', '<SearchBox', 'styles.recipe', 'bouquetPriceForSize'].every((piece) => text.includes(piece))
  && !/\b(?:InsumoPicker|PriceBox|color\.softGold)\b|<(?:Chips|Eyebrow|PaperSegments|AmountPanel|Card|Tag)\b/.test(text);

const orderScreens = {
  'StoreSale.tsx': ['<OrderWrite', '<OrderPaymentMethods', 'type.bigPrice'],
  'OrderDetail.tsx': ['<Photo', '<RecipeRow', '<OrderDisclosure', 'type.bigPrice'],
  'OrdersScreen.tsx': ['<TitleFilter', '<SearchBox', 'styles.day'],
  'OrderPayments.tsx': ['<OrderWrite', '<PaperRow', '<OrderDisclosure'],
  'OrderOutcome.tsx': ['<OrderWrite', '<PaperRow'],
  'OrderReceiptScreen.tsx': ['<EditorialFolio', '<GoldDrawing', '<AmountPanel'],
};

const reorganizedScreens = [
  'AjustesScreen.tsx', 'PreferencesScreen.tsx', 'QuoteRulesScreen.tsx', 'HelpScreen.tsx', 'CatalogMenu.tsx', 'ImportScreen.tsx',
  'SettingsScreen.tsx', 'PriceEditor.tsx',
];
const alphaColor = /\b(?:rgba|hsla)\s*\(|#[\da-f]{8}\b|#[\da-f]{4}\b/i;
const reorganizedRules = [
  ['mayúsculas', /\btextTransform\s*:\s*['"`]uppercase['"`]/],
  ['etiqueta sobre el título', /\btype\s*\.\s*(?:eyebrow|label)\b|<Eyebrow\b/],
  ['color no sólido', alphaColor],
  ['interletrado negativo', /\bletterSpacing\s*:\s*-\s*(?:\d|\.\d)/],
  ['título con punto', /<(Title|Heading)\b[^>]*>\s*(?:[^<{}]*\.|\{\s*['"`][^<{}]*\.\s*['"`]\s*\})\s*<\/\1>|\btitle\s*=\s*['"][^'"]*\.\s*['"]/],
  ['píldora', /<(?:Chips|Tag|Badge)\b|\bradius\.pill\b|\bborderRadius\s*:\s*999\b/],
  ['texto cortado', /\b(?:numberOfLines|ellipsizeMode)\s*=/],
] as const;

function reorganizedViolations(text: string): string[] {
  return reorganizedRules.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}

function renderedKitSource(fileName: string, text: string, components: readonly string[]): string {
  const file = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = new Map<string, ts.Node>();
  for (const statement of file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) declarations.set(statement.name.text, statement);
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) declarations.set(declaration.name.text, declaration.initializer ?? declaration);
      }
    }
  }
  const rendered = components.map((name) => {
    const declaration = declarations.get(name);
    if (!declaration) throw new Error(fileName + ' · ' + name);
    return declaration.getText(file);
  }).join('\n');
  const referenced = new Set(Array.from(rendered.matchAll(/\bstyles\.(\w+)\b/g), ([, key]) => key));
  const styles = declarations.get('styles');
  if (!styles || !ts.isCallExpression(styles)) throw new Error(fileName + ' · styles');
  const object = styles.arguments[0];
  if (!object || !ts.isObjectLiteralExpression(object)) throw new Error(fileName + ' · StyleSheet');
  return rendered + '\n' + object.properties.filter((item) => item.name && referenced.has(item.name.getText(file)))
    .map((item) => item.getText(file)).join('\n');
}


const hasOrderDetailInPlaceContract = (text: string) => !/<(?:AmountPanel|PaperSegments|Eyebrow|Tag|Chips)\b/.test(text);

const hasOrderConversionSingleScreenContract = (text: string) =>
  !/<(?:AmountPanel|PaperSegments|Eyebrow|Tag|Chips|GoldRibbon|GoldDrawing|Card)\b|\bcolor\.softGold\b|\bSTEPS\b/.test(text);

function balanceAncestorStyles(text: string): string {
  const file = ts.createSourceFile('OrderDetail.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const styleDeclarations = new Map<string, string>();
  let balance: ts.JsxElement | undefined;
  function read(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'styles' && node.initializer && ts.isCallExpression(node.initializer)) {
      const object = node.initializer.arguments[0];
      if (object && ts.isObjectLiteralExpression(object)) {
        for (const entry of object.properties) {
          if (ts.isPropertyAssignment(entry)) styleDeclarations.set(entry.name.getText(file), entry.initializer.getText(file));
        }
      }
    }
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(file) === 'Text'
      && node.openingElement.getText(file).includes('type.bigPrice')) {
      balance = node;
    }
    ts.forEachChild(node, read);
  }
  read(file);
  if (!balance) throw new Error('Falta el saldo con type.bigPrice en OrderDetail.');

  const ancestors: string[] = [];
  for (let node = balance.parent; node && !ts.isFunctionDeclaration(node); node = node.parent) {
    if (!ts.isJsxElement(node)) continue;
    for (const attr of node.openingElement.attributes.properties) {
      if (!ts.isJsxAttribute(attr) || !['style', 'contentStyle'].includes(attr.name.getText(file))) continue;
      const initializer = attr.initializer?.getText(file) ?? '';
      let resolved = initializer.replace(/\bstyles\.(\w+)\b/g, (_, key: string) => styleDeclarations.get(key) ?? 'unresolvedStyle');
      if (initializer === '{styles.root}' && ts.isReturnStatement(node.parent.parent)) {
        resolved = resolved.replace(/\bbackgroundColor:\s*color\.cream\b/, '');
      }
      ancestors.push(resolved);
    }
  }
  return ancestors.join('\n');
}

function priceAncestorStyles(text: string): string {
  const file = ts.createSourceFile('QuoteFlow.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const styleDeclarations = new Map<string, string>();
  let price: ts.JsxSelfClosingElement | ts.JsxElement | undefined;
  function read(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'styles' && node.initializer && ts.isCallExpression(node.initializer)) {
      const object = node.initializer.arguments[0];
      if (object && ts.isObjectLiteralExpression(object)) {
        for (const entry of object.properties) {
          if (ts.isPropertyAssignment(entry)) styleDeclarations.set(entry.name.getText(file), entry.initializer.getText(file));
        }
      }
    }
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(file) === 'PriceSummary') price = node;
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(file) === 'PriceSummary') price = node;
    ts.forEachChild(node, read);
  }
  read(file);
  if (!price) throw new Error('Falta PriceSummary en el editor.');

  const ancestors: string[] = [];
  for (let node = price.parent; node && !ts.isFunctionDeclaration(node); node = node.parent) {
    if (!ts.isJsxElement(node)) continue;
    for (const attr of node.openingElement.attributes.properties) {
      if (!ts.isJsxAttribute(attr) || !['style', 'contentStyle'].includes(attr.name.getText(file))) continue;
      const initializer = attr.initializer?.getText(file) ?? '';
      let resolved = initializer.replace(/\bstyles\.(\w+)\b/g, (_, key: string) => styleDeclarations.get(key) ?? 'unresolvedStyle');
      if (initializer === '{styles.page}' && ts.isReturnStatement(node.parent.parent)) {
        resolved = resolved.replace(/\bbackgroundColor:\s*color\.cream\b/, '');
      }
      ancestors.push(resolved);
    }
  }
  return ancestors.join('\n');
}

function solidColorViolations(read: (file: string) => string): string[] {
  const kit = renderedKitSource('kit.tsx', read('kit.tsx'),
    ['Screen', 'BackBar', 'Tap', 'Title', 'Heading', 'Body', 'Button', 'Field', 'Toggle', 'Notice', 'NoticeMotion', 'BUTTON_COLORS', 'NOTICE_TONES', 'SwitchMark']);
  const ribbon = renderedKitSource('OrderKit.tsx', read('OrderKit.tsx'), ['BowRule', 'GoldRibbon', 'GoldDrawing', 'useTrace']);
  const fragments: Record<string, string> = { 'theme.ts': read('theme.ts'), 'kit.tsx': kit, 'OrderKit.tsx': ribbon };
  return Object.keys(fragments).filter((file) => alphaColor.test(fragments[file] ?? ''));
}

function withMutatedCopy(file: string, before: string, after: string, check: (read: (name: string) => string) => void) {
  const folder = mkdtempSync(join(tmpdir(), 'maca-visual-'));
  const target = join(folder, 'ui', file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(join(__dirname, file), target);
  try {
    const original = readFileSync(target, 'utf8');
    expect(original).toContain(before);
    writeFileSync(target, original.replace(before, after));
    check((name) => name === file ? readFileSync(target, 'utf8') : source(name));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// #201, alternatives C and B chosen by Ignacio on 8 Dec 2026: outside «Catálogo» no white boxed button and no boxed
// warning. The bouquet file confirms in the house window; the other screens answer with rows; a warning is a line.
const SCREENS = [
  ...readdirSync(__dirname).filter((name) => name.endsWith('.tsx') && name !== 'kit.tsx'),
  ...readdirSync(join(__dirname, '../shell')).filter((name) => name.endsWith('.tsx')).map((name) => `../shell/${name}`),
];

// Parsing every screen once per mutation took over 5 s on a busy machine (#249); an unchanged screen is parsed only once.
const boxedButtonsCache = new Map<string, string[]>();
function boxedButtons(file: string, text: string): string[] {
  const key = file + '\0' + text;
  const known = boxedButtonsCache.get(key) ?? findBoxedButtons(file, text);
  boxedButtonsCache.set(key, known);
  return known;
}

function findBoxedButtons(file: string, text: string): string[] {
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(tree) === 'Button') {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
      const variant = attrs.find((attr) => attr.name.getText(tree) === 'variant')?.initializer;
      const style = attrs.find((attr) => attr.name.getText(tree) === 'style')?.initializer?.getText(tree) ?? '';
      // P-53, tarea 3.6: una variante elegida por una condición vale si solo elige entre el lleno y el secundario con raya.
      const chosen = variant && !ts.isStringLiteral(variant) ? variant.getText(tree).match(/'[^']*'/g) ?? [] : [];
      const byRole = chosen.length > 0 && chosen.every((literal) => literal === "'filled'" || literal === "'ruled'");
      const value = !variant ? 'primary' : ts.isStringLiteral(variant) ? variant.text : byRole ? 'filled' : 'variable';
      // The quote preview's outline (transparent, ink border) is P3's single outline, not a white box.
      if (value === 'variable' || value === 'danger' || (value === 'secondary' && style !== '{styles.outlinePrimary}')) found.push(value);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

/**
 * P-53, tarea 3.6 (Fable por delegación de Ignacio, 15 dic, noche; ESPECIFICACION §2.7): los botones de contorno se reparten
 * por su papel y nunca hay dos llenos a la vista. Lo que convive con un lleno es secundario con raya.
 */
const ROLE_FILES = ['CatalogScreen.tsx', 'DeliverySheets.tsx', 'DeviceScreen.tsx', 'ImportScreen.tsx', 'MaxSecuritySheet.tsx',
  'NewClientSheet.tsx', 'OrderDetail.tsx', 'OrderOutcome.tsx', 'PeopleSection.tsx', 'RamoScreen.tsx', 'SeasonResultsScreen.tsx',
  'SettingsScreen.tsx', 'SpecialDateSheet.tsx', 'StaleViewNotice.tsx', 'StoreSale.tsx', 'ZonesScreen.tsx'];

function buttonRoleViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  for (const file of [...ROLE_FILES, 'kit.tsx']) if (/variant="outline"|^\s*outline: \{/m.test(read(file))) violations.push(`contorno en ${file}`);
  // «Anotar pago» y «Volver a leer» conviven con el lleno del pie de su pantalla.
  if (!read('OrderDetail.tsx').includes('<Button variant="ruled" label="Anotar pago"')) violations.push('dos llenos en el pedido');
  if (!read('StaleViewNotice.tsx').includes('<Button variant="ruled" label={look.label}')) violations.push('dos llenos con el aviso de releer');
  const people = read('PeopleSection.tsx');
  if (!people.includes('const oneRequest = pending.length === 1 && editing === null;')
    || !people.includes("variant={oneRequest ? 'filled' : 'ruled'}")
    || !people.includes("variant={pending.length === 0 ? 'filled' : 'ruled'} label={PEOPLE_COPY.save}")) violations.push('dos llenos en Personas');
  const device = read('DeviceScreen.tsx');
  if (!device.includes('const formAction = showSignIn || showSignUp || Boolean(prompt);')
    || !device.includes("variant={formAction ? 'ruled' : 'filled'} wrapLabel label={api.busy ? 'Entrando…' : words.enter}")) {
    violations.push('dos llenos en Cuenta');
  }
  // Apagado: tonal con su causa debajo, no un texto suelto bajo un botón apagado.
  if (!read('OrderOutcome.tsx').includes('label="Confirmar entrega" disabled reason="Se activa al volver a leer el pedido."')) {
    violations.push('apagado sin causa en la entrega');
  }
  return violations;
}

function houseActionViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  for (const file of SCREENS) {
    if (boxedButtons(file, read(file)).length > 0) violations.push(`caja blanca en ${file}`);
  }
  // P-51: la tarjeta no dibuja botones de la casa; su acción es el primario del pie del sistema.
  if (/<(?:Button|Tap)\b/.test(read('QuoteShareScreen.tsx'))) violations.push('contorno de la vista previa');
  const kit = read('kit.tsx');
  const variants = kit.split('type ButtonVariant =')[1]?.split(';')[0] ?? '';
  if (/'danger'/.test(variants) || /^\s*danger:\s*\{\s*bg:/m.test(kit)) violations.push('variante danger');
  const line = /^\s*noticeLine:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
  const tones = kit.split('const NOTICE_TONES = {')[1]?.split('} as const;')[0] ?? '';
  if (!/warn:\s*\{\s*text: color\.goldText\s*\}/.test(tones) || /background|border|padding/i.test(tones) || !line || /background|border|padding/i.test(line)) {
    violations.push('aviso con fondo');
  }
  const row = /^\s*actionRow:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
  if (!/minHeight: TARGET/.test(row) || !/borderTopWidth: 1, borderTopColor: color\.line/.test(row) || /backgroundColor|borderRadius|borderWidth/.test(row)) {
    violations.push('fila de la casa');
  }
  if (!/^\s*actionRows:\s*\{\s*borderBottomWidth: 1, borderBottomColor: color\.line\s*\}/m.test(kit)) violations.push('fila de la casa');
  const window = kit.split('export function ConfirmWindow')[1]?.split('\nexport ')[0] ?? '';
  if (!window.includes('<Modal') || !window.includes('measureInWindow') || !window.includes('onRequestClose={onClose}')
    || !window.includes('<Pressable onPress={onClose}') || (window.match(/transformOrigin: `\$\{originX\}px/g) ?? []).length < 2) {
    violations.push('ventana anclada');
  }
  if (/<(?:Button|Card|Notice)\b/.test(window)) violations.push('caja en la ventana');
  const ramo = read('RamoScreen.tsx');
  if ((ramo.match(/<ConfirmWindow\b/g) ?? []).length < 2 || !ramo.includes("label: 'Descartar cambios', danger: true")
    || !ramo.includes('label: `Sí, borrar «${model.name}»`, danger: true')) violations.push('confirmaciones de la ficha en la ventana');
  if (!ramo.includes("{ label: 'Borrar ramo', danger: true,") || !ramo.includes('<TextAction label="Quitar" tone="danger"')) {
    violations.push('texto rojo en la ficha');
  }
  // Ronda 2, alternativa A: Cuenta va sobre el crema. P-21: el título de la sección es el nombre de la cuenta, o «Sin
  // cuenta». P-53, tarea 3.6 (Fable por delegación de Ignacio), sustituye al contorno de P3: su única acción es el lleno B3,
  // dibujado por el botón del sistema, y el kit ya no tiene contorno ni opacidad para un botón apagado.
  const device = read('DeviceScreen.tsx');
  if (!/<View style=\{styles\.account\}>\s*\{linked \? \(\s*<>\s*<Heading>/.test(device)) violations.push('cuenta sin tarjeta');
  if (!device.includes(`<Button variant="filled" label={api.busy ? 'Entrando…' : 'Entrar con mi cuenta'}`)
    || /^\s*outline: \{/m.test(kit) || !kit.includes("level={variant === 'filled' ? 'primario' : 'secundario'}")) violations.push('lleno en Tu cuenta');
  // #204, P-54: la hoja del insumo confirma salir sin guardar y borrar en la hoja de confirmación del sistema, con su
  // botón destructivo (lo irreversible siempre se confirma, E7).
  const insumo = read('InsumoScreen.tsx');
  if ((insumo.match(/<ConfirmSheet\b/g) ?? []).length < 2 || !insumo.includes('confirmLabel="Descartar cambios"')
    || !insumo.includes('confirmLabel={`Sí, borrar «${material.name}»`}')) violations.push('confirmaciones del insumo en su hoja');
  return violations;
}

// #204, «2 A · 3 A · 4 B» chosen by Ignacio on 8 Dec 2026: every notice is a line with no background, the sections sit on
// the cream with no paper card, and a state is one more word of its line, never a pill.
function houseNoticeViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  const kit = read('kit.tsx');
  const tones = kit.split('const NOTICE_TONES = {')[1]?.split('} as const;')[0] ?? '';
  const expected = ['info: { text: color.ink }', 'ok: { text: color.sageText }', 'warn: { text: color.goldText }', 'error: { text: color.danger }'];
  if (!expected.every((tone) => tones.includes(tone)) || /background|border|padding/i.test(tones)) violations.push('avisos en línea');
  const notice = kit.split('export function Notice(')[1]?.split('\nexport ')[0] ?? '';
  if (/styles\.notice\b|backgroundColor/.test(notice) || /^\s*notice:\s*\{/m.test(kit)) violations.push('avisos en línea');
  // Review m1: whatever the style is called, the notice is one bare View around one line of text with no box of its own.
  const noticeLine = /^\s*noticeLine:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
  if ((notice.match(/<View\b/g) ?? []).length !== 1 || !notice.includes('<View accessibilityLiveRegion="polite" accessibilityRole=')
    || !notice.includes('<Text style={[styles.noticeLine, { color: palette.text }]}>{children}</Text>') || !noticeLine
    || /background|border|padding|shadow|elevation/i.test(noticeLine)) violations.push('avisos en línea');
  if (!notice.includes("accessibilityRole={tone === 'error' ? 'alert' : undefined}")) violations.push('alerta del error');
  if (/export function (?:Card|Tag)\b/.test(kit) || /^\s*(?:card|tag|recipeCard):\s*\{/m.test(kit)) violations.push('tarjeta o píldora en el kit');
  const state = /^\s*stateText:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
  const stateBody = kit.split('export function StateText(')[1]?.split('\n}\n')[0] ?? '';
  if (!kit.includes('export function StateText') || !state || /background|border|padding/i.test(state)
    || !stateBody.includes('return <Text style={[styles.stateText, { color: STATE_TONES[tone] }]}>{children}</Text>;')) violations.push('estado como palabra');
  for (const file of SCREENS) {
    if (/<(?:Card|Tag)\b/.test(read(file))) violations.push(`tarjeta o píldora en ${file}`);
  }
  for (const [file, name] of [['DeviceScreen.tsx', 'section'], ['OrderPayments.tsx', 'section'], ['../shell/Root.tsx', 'forget']] as const) {
    const style = new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(read(file))?.[1] ?? '';
    if (!style || /background|border|shadow|elevation|padding/i.test(style)) violations.push(`sección sobre el crema en ${file}`);
  }
  const detail = read('OrderDetail.tsx');
  if (!detail.includes('<RecipeRow key={index} plain')
    || !/^\s*recipePlainLine: \{ paddingLeft: 0, paddingRight: 0 \},/m.test(kit)) violations.push('receta del pedido en renglones');
  // Footer round, C (chosen by Ignacio on 9 Dec 2026): house rows, red for what cancels; the first row closes the recipe.
  if (!detail.includes(`<ActionRow label="Comprobante del pedido" disabled={busy || stale} onPress={() => select('receipt')} />`)
    || !detail.includes('<ActionRow label="Cancelar pedido" tone="danger"')
    || !detail.includes('<ActionRows>{receiptRow}{correctionRow}{cancelRow}</ActionRows>')
    || /^\s*cancelRow:\s*\{|<Button variant="quiet" label="(?:Comprobante del pedido|Volver a un estado anterior)"/m.test(detail)) violations.push('pie del pedido en filas');
  if (!detail.includes("order.practice ? 'Práctica' : null") || !read('OrdersScreen.tsx').includes('if (order.practice) return null;')) {
    violations.push('Práctica en la línea');
  }
  const lists = read('QuoteLists.tsx');
  if (!lists.includes('<PickerCard key={model.id}') || !lists.includes('<CatalogRamoCard {...props} width={useGridWidth()} />')
    || !read('CatalogScreen.tsx').includes('export function CatalogRamoCard')) violations.push('tarjeta de Catálogo B en «Desde un ramo»');
  return violations;
}

// #190, alternative A: at 200 % text no word of the bottom tabs, the ways to quote, the preview total or the Catálogo
// title breaks. Tabs and price grow at most to 1.2× on one line; ways and total stack from LARGE_TEXT; the title caps at it.
function largeTextViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  const scale = read('textScale.ts');
  if (!/export const LARGE_TEXT = 1\.5;/.test(scale) || !/export const ONE_LINE_MAX_SCALE = 1\.2;/.test(scale)) violations.push('valores de la A');
  const styleIn = (text: string, name: string) => new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(text)?.[1] ?? '';
  const kit = read('kit.tsx');
  const nav = kit.split('export function BottomNav')[1]?.split('export function')[0] ?? '';
  if (!nav.includes('<Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.navText')
    || !styleIn(kit, 'navText').includes('fontSize: cappedSize(11, ONE_LINE_MAX_SCALE)')) violations.push('pestañas en una línea');
  const home = read('HomeScreen.tsx');
  if (!home.includes('const stacked = useTextScale() >= LARGE_TEXT;')
    || !home.includes('style={[styles.heroWay, stacked && styles.stackedWay]}')
    || !home.includes('style={[styles.soonWay, stacked && styles.stackedWay]}')
    || !styleIn(home, 'stackedWay').includes("flexDirection: 'column'")) violations.push('modos apilados');
  // P-51: el total vive en el pie del sistema, que se apila solo al 200 %, y el precio del documento crece hasta 1.3×.
  const share = read('QuoteShareScreen.tsx');
  if (!share.includes('<ActionFooter figure={shared?.finalPrice}')) violations.push('total apilado');
  const card = read('quoteCardParts.tsx');
  if (!card.includes('<Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.hero, styles.center')) violations.push('precio en una línea');
  const catalog = read('CatalogScreen.tsx');
  if (!catalog.includes('<Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.screenTitle, styles.title')) violations.push('título de Catálogo en una línea');
  const ways = home.split('{ways.map(')[1]?.split('{pending.length > 0')[0] ?? '';
  const total = card.split('testID="bloque-precio"')[1]?.split('<View style={styles.shop}>')[0] ?? '';
  if (!ways || !total) violations.push('piezas de #190');
  for (const [file, text] of [['HomeScreen.tsx', ways], ['quoteCardParts.tsx', total], ['kit.tsx', nav]] as const) {
    if (/\b(?:numberOfLines|ellipsizeMode|adjustsFontSizeToFit)\s*=/.test(text)) violations.push(`texto cortado en ${file}`);
  }
  return violations;
}

function contrast(a: string, b: string): number {
  const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = Number.parseInt(hex.slice(1 + 2 * index, 3 + 2 * index), 16) / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const levels = [luminance(a), luminance(b)].sort((left, right) => right - left);
  return (levels[0]! + 0.05) / (levels[1]! + 0.05);
}

function usesOriginalOrderPieces(text: string, expected: string[]) {
  return expected.every((part) => text.includes(part))
    && !/<(?:Chips|Field|Icon|Empty)\b|\b(?:iconCircle|iconBubble)\b/.test(text);
}

function clientRelationshipViolations(text: string): string[] {
  const violations = reorganizedViolations(text);
  const ordered = [
    'styles.profileName', '<RelationshipBow', 'onPress={onToggleChannel}', 'field="phone"', 'accessibilityLabel="Escribir"',
    'accessibilityLabel="Llamar"', 'accessibilityLabel="Cotizar"', 'styles.ribbon}', 'styles.conversion}', 'field="notes"', 'history.map',
  ];
  const profile = text.split('export function ClientProfile')[1]?.split('const styles')[0] ?? '';
  if (/<Icon\b[^>]*\bname=["']plus["']|<ChevronRow\b|\bVer\s+(?:sus|los|tus)\b|\bpreviewRows\(/.test(profile)) {
    violations.push('acciones retiradas de la ficha');
  }
  let position = -1;
  for (const part of ordered) {
    const next = profile.indexOf(part, position + 1);
    if (next === -1) {
      violations.push('orden de la ficha');
      break;
    }
    position = next;
  }
  if (!['listName', 'profileName', 'historyName'].every((style) =>
    new RegExp(`^\\s*${style}:\\s*\\{[^}]*fontFamily: fontAssets\\.serif`, 'm').test(text))) violations.push('serif');
  // What is edited in place (A-07, #208; P-53, rule 7): read with the kit's pencil and no underline; while writing, the
  // field's own 1 px line, never 1.5 px.
  if (/borderBottomWidth: 1\.5|textDecorationLine/.test(text)
    || !text.includes('<View pointerEvents="none" style={[editableInputLine, styles.writingLine, { top: height - inset + 3 }]} />')
    || !/<EditableValue accessibilityRole=\{field === 'name' \? 'header' : undefined\} style=\{typography\}/.test(text)
    || !profile.includes('<EditableValue style={styles.detail}>{channelLabel}</EditableValue>')) {
    violations.push('subrayado de edición');
  }
  // P-05 (#250): every input of the file is itself the 48 px target, and the note the florist wrote reads in sans (08).
  if (!text.includes('const height = Math.max(text, TARGET);')
    || !text.includes('style={[typography, styles.inlineInput, { height, paddingVertical: inset },')) violations.push('campo de 48');
  if (!/^\s*note: \{ \.\.\.type\.body,/m.test(text)) violations.push('nota en sans');
  if ((text.match(/<GoldDrawing kind="bow"/g) ?? []).length !== 1
    || (profile.match(/<RelationshipBow\b/g) ?? []).length !== 1
    || !profile.includes("{atHome && <RelationshipBow />}") || !profile.includes("const atHome = level === 'Clienta de casa'")
    || (text.match(/<RelationshipBow\b/g) ?? []).length !== 2
    || /variant="gold"|<(?:BowRule|GoldRibbon)\b|color\.(?:logoGold\w*|softGold|goldInk|gold)\b/.test(text)
    || (text.match(/color\.goldText\b/g) ?? []).length !== 1) violations.push('moño único');
  if (/\b(?:formatMoney|paymentSummary|balance|folio|statusNames|isExpired|state|status)\b|<(?:Card|AmountPanel|PaperRow)\b|Sus ramos|Editar ficha/.test(text)) {
    violations.push('datos o controles fuera de Clientes');
  }
  if (!/ribbonFill:\s*\{[^}]*backgroundColor: color\.ink/.test(text)
    || !text.includes('history.length >= 4 && index < history.length - 1 && styles.divider')) violations.push('listón y divisores');
  const datum = /^\s*datum:\s*\{([^}]*)\}/m.exec(text)?.[1] ?? '';
  const historyType = /^\s*historyType:\s*\{([^}]*)\}/m.exec(text)?.[1] ?? '';
  if ([datum, historyType].some((style) => !/\bflexShrink:\s*0\b/.test(style) || /\bmaxWidth\b/.test(style))
    || !text.includes('style={[styles.historyDetail, styles.historyType]}>{label}')) violations.push('dato de una línea');
  if (!/^\s*listName:\s*\{[^}]*\bflex:\s*1\b[^}]*\bminWidth:\s*0\b/m.test(text)
    || !text.includes("native: { numberOfLines: 2, ellipsizeMode: 'clip' as const }")
    || !text.includes("web: { maxHeight: scalableSize(listNameLineHeight * 2), overflow: 'hidden' as const }")
    || !text.includes('<Text style={[styles.listName, stacked && styles.stackedName]} {...nativeListNameLimit}>')) violations.push('nombre hasta dos líneas');
  return violations;
}

/**
 * P-53, rule 7 of 08 (replaces A-07's reading underline): a value edited in place is read with the pencil at the end and no
 * underline, because the thin line under a text means only «secondary button». The kit owns it and no screen draws its
 * own. While writing, the field keeps its 1 px line (rol Campo, delta §6).
 */
function editableLineViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  const kit = read('kit.tsx');
  const value = kit.split('export function EditableValue')[1]?.split('\nexport ')[0] ?? '';
  const recipe = /^\s*recipeEditableText:\s*\{([^}]*)\}/m.exec(kit)?.[1] ?? '';
  if (/export const editableLine\b|textDecorationLine|textUnderlineOffset|underlineLines|editableNativeLine/.test(value + recipe)
    || /export const editableLine\b|editableNativeLine/.test(kit)) {
    violations.push('subrayado de lectura');
  }
  if (!value.includes('<Icon name="pencil" size={14} />')) violations.push('lápiz al final');
  if (!kit.includes('export const editableInputLine: TextStyle = { borderBottomWidth: 1, borderBottomColor: color.clientEditable };')) {
    violations.push('línea de escritura');
  }
  for (const file of ['ClientRelationships.tsx', 'RamoScreen.tsx', 'InsumoScreen.tsx', 'QuoteFlow.tsx', 'OrderWizard.tsx']) {
    if (/textDecorationColor: color\.clientEditable|borderBottomWidth: 1\.5, borderBottomColor: color\.clientEditable/.test(read(file))) {
      violations.push(`subrayado propio en ${file}`);
    }
  }
  // P-54: el nombre del insumo es un campo del sistema en su hoja; solo la ficha del ramo conserva el subrayado de la casa.
  for (const file of ['RamoScreen.tsx']) {
    if (!read(file).includes('<EditableValue maxFontSizeMultiplier={TITLE_MAX_SCALE} style={styles.nameText}>{name}</EditableValue>')) violations.push(`nombre sin subrayado en ${file}`);
  }
  if (!read('InsumoScreen.tsx').includes('<SystemField label="Nombre del insumo" value={name}')) violations.push('nombre sin campo en InsumoScreen.tsx');
  return violations;
}

/** Wave 1 of the app's soul (#208): one date form, whole figures and text that starts at x = 20. */
const DATE_SCREENS = ['OrderDetail.tsx', 'OrderWizard.tsx', 'OrderPayments.tsx', 'OrderOutcome.tsx', 'OrderReceiptScreen.tsx', 'OrdersScreen.tsx',
  'QuoteLists.tsx', 'QuoteShareScreen.tsx', 'HomeScreen.tsx', 'ClientRelationships.tsx', '../order/agenda.ts', '../order/receipt.ts', '../quote/share.ts',
  '../quote/clientRelationship.ts'];
function waveOneViolations(read: (name: string) => string): string[] {
  const violations: string[] = [];
  for (const file of DATE_SCREENS) {
    // A stored date or instant printed as it is, inside a tag: «{String(entry.fields.effectiveDate)}» or «{order.deliveryDate}» (#249).
    const raw = />\s*\{(?:String\()?[\w.!?]*(?:Date|At|validUntil)\)?\}/;
    if (raw.test(read(file)) || /\.toLocale(?:Date|Time)?String\(|\b(?:dateStyle|timeStyle)\b/.test(read(file))) violations.push(`fecha suelta en ${file}`);
  }
  for (const file of ['PriceEditor.tsx', 'PriceCalculator.tsx']) {
    if (!read(file).includes("keepTogether(gain < 0 ? 'pierdes ' + pricingMoney(-gain) : 'ganas ' + pricingMoney(gain))")) violations.push(`cifra sola en ${file}`);
  }
  if (!read('HomeScreen.tsx').includes("<Title>{keepTogether('¿Qué cotizamos hoy?')}</Title>")) violations.push('título partido en Cotizar');
  if (!read('catalogView.ts').includes('keepTogether(`Paquete de ${material.unitsPerPackage}`)')) violations.push('unidad sola en Insumos');
  const orderKit = read('OrderKit.tsx');
  if (/disclosureTap:\s*\{[^}]*padding(?:Horizontal|Left)?:/.test(orderKit) || !/paperRowPlain:\s*\{[^}]*paddingHorizontal: 0/.test(orderKit)
    || !/footer:\s*\{[^}]*paddingHorizontal:\s*space\.xl\b/.test(read('OrderDetail.tsx'))) violations.push('margen de 20');
  if (!read('../shell/Root.tsx').includes("'Tu clave protege tus precios. Si la olvidas, este navegador se borra.'")) violations.push('A-14 bienvenida');
  const ramo = read('RamoScreen.tsx');
  if (!ramo.includes('nameColumn: { minWidth: 0 }') || !/nameInput: \{[^}]*minWidth: 0/.test(ramo)) violations.push('A-15 nombre que no empuja');
  if (!ramo.includes('titleRow: { gap: space.xs }') || !ramo.includes('{sizes.length > 0 && (')) violations.push('A-16 línea del precio');
  if (!ramo.includes('const [bouquetId] = useState(() => model?.id ?? Crypto.randomUUID());')
    || !ramo.includes('saveModel(model ? deps : { ...deps, newId: () => bouquetId }')) violations.push('A-17 ramo nuevo con su id');
  if (!read('HelpScreen.tsx').includes('<Body>{storageLine}</Body>')) violations.push('A-26 dónde viven los datos');
  return violations;
}

function clientFormViolations(text: string) {
  return /\bClientForm\b|<(?:Field|Chips|Card)\b|(?:Editar|Nueva|Guardar) ficha|kind:\s*['"]edit['"]/.test(text);
}

describe('contrato visual', () => {
  it('Clientes conserva la ficha aprobada y su subrayado se distingue sobre crema', () => {
    expect(clientRelationshipViolations(source('ClientRelationships.tsx'))).toEqual([]);
    expect(source('ClientsScreen.tsx')).toContain('<ClientList title="Clientes"');
    expect(source('ClientRelationships.tsx')).toMatch(/<Text maxFontSizeMultiplier=\{LARGE_TEXT\} accessibilityRole="header" style=\{styles\.listTitle\}>\{title\}<\/Text>\s*\{add\}/);
    expect(source('SettingsScreen.tsx')).toMatch(/<ChevronRow label=\{.*Ver tus.*\}[\s\S]*<ChevronRow label="Calcular porcentaje"/);
    expect(clientFormViolations(source('ClientsScreen.tsx') + source('ClientRelationships.tsx'))).toBe(false);
    expect(contrast(color.clientEditable, color.cream)).toBeGreaterThanOrEqual(3);
    for (const ink of [color.ink, color.muted, color.goldText]) expect(contrast(ink, color.cream)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['serif', 'listName: { fontFamily: fontAssets.serif', 'listName: { fontFamily: fontAssets.sans'],
    ['moño único', '<RelationshipBow />', '<RelationshipBow /><RelationshipBow />'],
    ['subrayado de edición', 'style={[editableInputLine, styles.writingLine,', 'style={[styles.writingLine,'],
    ['campo de 48', 'Math.max(text, TARGET)', 'text + 4'],
    ['nota en sans', 'note: { ...type.body,', 'note: { ...type.heading,'],
    ['subrayado de edición', 'writingLine: { position:', 'writingLine: { borderBottomWidth: 1.5, position:'],
    ['subrayado de edición', '<EditableValue style={styles.detail}>{channelLabel}</EditableValue>', "<Text style={[styles.detail, { textDecorationLine: 'underline' }]}>{channelLabel}</Text>"],
    ['orden de la ficha', 'styles.ribbon} aria-hidden', 'styles.conversion} aria-hidden'],
    ['acciones retiradas de la ficha', '<Tap accessibilityLabel="Cotizar"', '<Icon name="plus" /><Tap accessibilityLabel="Cotizar"'],
    ['acciones retiradas de la ficha', '{history.map', '<ChevronRow label="Ver sus 9 ramos" onPress={() => {}} />{history.map'],
    ['datos o controles fuera de Clientes', '{listDatum}</Text>', '{formatMoney(price)}</Text>'],
    ['datos o controles fuera de Clientes', '{listDatum}</Text>', '{paymentSummary(order.total)}</Text>'],
    ['datos o controles fuera de Clientes', '{listDatum}</Text>', '{order.folio} {order.state}</Text>'],
    ['datos o controles fuera de Clientes', '{listDatum}</Text>', '{quote.status}</Text>'],
    ['datos o controles fuera de Clientes', '<RelationshipBow />', '<Card><RelationshipBow /></Card>'],
    ['píldora', '{atHome && <RelationshipBow />}', '{atHome && <Badge />}'],
    ['etiqueta sobre el título', '<RelationshipBow />', '<Eyebrow>Contacto</Eyebrow><RelationshipBow />'],
    ['color no sólido', 'divider: { borderBottomWidth: 1, borderBottomColor: color.line }', "divider: { borderBottomWidth: 1, borderBottomColor: 'rgba(46,74,99,0.5)' }"],
    ['interletrado negativo', 'listName: { fontFamily:', 'listName: { letterSpacing: -1, fontFamily:'],
    ['título con punto', '{value || example}</EditableValue>', '<Title>Clientes.</Title></EditableValue>'],
    ['texto cortado', '<Text style={[styles.listName,', '<Text numberOfLines={1} style={[styles.listName,'],
    ['dato de una línea', "gap: space.xs, flexShrink: 0 },", "gap: space.xs, maxWidth: '52%', flexShrink: 1 },"],
    ['dato de una línea', 'historyType: { flexShrink: 0 }', 'historyType: { flexShrink: 1 }'],
    ['nombre hasta dos líneas', 'numberOfLines: 2, ellipsizeMode:', 'numberOfLines: 3, ellipsizeMode:'],
    ['nombre hasta dos líneas', "ellipsizeMode: 'clip' as const", "ellipsizeMode: 'tail' as const"],
    ['nombre hasta dos líneas', 'scalableSize(listNameLineHeight * 2)', 'scalableSize(listNameLineHeight * 3)'],
  ])('Clientes detecta %s en una copia modificada', (rule, before, after) => {
    withMutatedCopy('ClientRelationships.tsx', before, after, (read) =>
      expect(clientRelationshipViolations(read('ClientRelationships.tsx'))).toContain(rule));
  });

  it.each(['<ClientForm />', '<Field label="Nombre" />', "type Next = { kind: 'edit' }", '<Title>Guardar ficha</Title>'])(
    'Clientes rechaza la pantalla de formulario %s', (mutation) => {
      expect(clientFormViolations(source('ClientsScreen.tsx') + mutation)).toBe(true);
    },
  );

  it.each(reorganizedScreens)('%s conserva el contrato visual de la reorganización', (file) => {
    const screen = source(file);
    expect(reorganizedViolations(screen)).toEqual([]);
    // P-04 A (#245): la carga desde Excel es una pantalla de una decisión, sin cinta (la cinta no es para formularios).
    if (file === 'ImportScreen.tsx') expect(screen).not.toMatch(/<(?:BowRule|GoldRibbon|GoldDrawing)\b|variant="gold"|\bIMPORT_STEPS\b/);
    else if (!['CatalogMenu.tsx', 'PriceEditor.tsx', 'SettingsScreen.tsx'].includes(file)) {
      expect(screen.match(/<(?:BowRule|GoldRibbon|GoldDrawing)\b|variant="gold"/g)).toHaveLength(1);
    }
    expect(screen).not.toMatch(/<Field\s+(?!plain\b)/);
  });


  function renderedBackgrounds(text: string, selected: boolean): { tag: string; label?: string; colors: string[] }[] {
    const file = ts.createSourceFile('pricing.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const declared = new Map<string, ts.Expression>();
    const visitStyles = (node: ts.Node) => {
      if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'styles' && node.initializer
        && ts.isCallExpression(node.initializer) && ts.isObjectLiteralExpression(node.initializer.arguments[0]!)) {
        for (const prop of node.initializer.arguments[0].properties) {
          if (ts.isPropertyAssignment(prop)) declared.set('styles.' + prop.name.getText(file), prop.initializer);
        }
      }
      ts.forEachChild(node, visitStyles);
    };
    visitStyles(file);

    const backgrounds = (node: ts.Node): string[] => {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
        if (node.left.getText(file) === 'selected') return selected ? backgrounds(node.right) : [];
        if (node.left.getText(file) === '!selected') return selected ? [] : backgrounds(node.right);
      }
      if (ts.isConditionalExpression(node) && node.condition.getText(file) === 'selected') {
        return backgrounds(selected ? node.whenTrue : node.whenFalse);
      }
      if (ts.isPropertyAccessExpression(node)) {
        const value = declared.get(node.getText(file));
        return value ? backgrounds(value) : [];
      }
      if (ts.isPropertyAssignment(node) && node.name.getText(file).replace(/['"]/g, '') === 'backgroundColor') {
        return [node.initializer.getText(file).replace(/['"]/g, '')];
      }
      return node.getChildren(file).flatMap(backgrounds);
    };
    const result: { tag: string; label?: string; colors: string[] }[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
        const label = attrs.find((attr) => ['label', 'accessibilityLabel'].includes(attr.name.getText(file)))?.initializer;
        const style = attrs.find((attr) => attr.name.getText(file) === 'style');
        result.push({ tag: node.tagName.getText(file), label: label && ts.isStringLiteral(label) ? label.text : undefined,
          colors: style ? backgrounds(style) : [] });
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
    return result;
  }

  function pricingViolations(read: (file: string) => string): string[] {
    const files = ['SettingsScreen.tsx', 'PriceEditor.tsx', 'PriceRuler.tsx'].map(read);
    const combined = files.join('\n');
    const violations = reorganizedViolations(combined);
    const rest = files.flatMap((file) => renderedBackgrounds(file, false));
    const selected = files.flatMap((file) => renderedBackgrounds(file, true));
    const backgrounds = selected.flatMap((item) => item.colors);
    const isGold = (c: string) => /^(?:color\.(?:priceSelected|gold|goldText|softGold)|#(?:F1E5C3|C9A227|755B00|FBF2D3))$/i.test(c);
    if (rest.some((item) => item.colors.some(isGold))) violations.push('dorado sin selección');
    if (backgrounds.filter(isGold).length !== 1) violations.push('cantidad de acentos dorados');
    if (selected.some(({ tag, colors }) => /^(?:Card|Modal)$/.test(tag)
      || colors.some((c) => /^(?:color\.paper|white|#fff(?:fff)?|#fffdf9)$/i.test(c)))) violations.push('superficie de papel u hoja');
    if (selected.some(({ tag, label, colors }) => label === 'Agregar precio' && (
      tag === 'Button' || colors.some((c) => !['transparent', 'undefined'].includes(c))
    ))) violations.push('alta con relleno');
    if (/\b(?:Toca|Se usará en|Desliza para|Arrastra para)\b/.test(combined)) violations.push('texto de ayuda');
    if (/priceFormula\(|styles\.(?:formula|equation)\b|×\s*\d+(?:\.\d+)?\s*=/i.test(combined)) violations.push('cuenta superior');
    return violations;
  }

  it('Precios conserva la superficie plana, la selección dorada y los divisores E1', () => {
    expect(pricingViolations(source)).toEqual([]);
    expect(styleOf('PriceEditor.tsx', 'row')).toMatch(/borderBottomColor: color\.line, borderBottomWidth: StyleSheet\.hairlineWidth/);
  });

  it.each([
    ['SettingsScreen.tsx', 'color no sólido', 'backgroundColor: color.cream', "backgroundColor: '#2E4A635C'"],
    ['SettingsScreen.tsx', 'superficie de papel u hoja', '<View style={styles.pick}>', '<View style={[styles.pick, { backgroundColor: color.paper }]}>'],
    ['SettingsScreen.tsx', 'superficie de papel u hoja', '<View style={styles.table}>', '<Card style={styles.table}>'],
    ['SettingsScreen.tsx', 'etiqueta sobre el título', '<Title>Precios y descuentos', '<Eyebrow>Favoritos</Eyebrow><Title>Precios y descuentos'],
    ['SettingsScreen.tsx', 'texto de ayuda', 'Ramo de demostración · te cuesta', 'Arrastra para editar'],
    ['SettingsScreen.tsx', 'alta con relleno', 'plus: { minHeight:', 'plus: { backgroundColor: color.ink, minHeight:'],
    ['SettingsScreen.tsx', 'alta con relleno', 'style={styles.plus}', 'style={[styles.plus, { backgroundColor: color.ink }]}'],
    ['SettingsScreen.tsx', 'cuenta superior', '<View style={styles.table}>', '<Text>$200 × 2.60 = $520</Text><View style={styles.table}>'],
    ['PriceEditor.tsx', 'dorado sin selección', 'selected && styles.selected', 'styles.selected'],
    ['PriceEditor.tsx', 'dorado sin selección', 'style={styles.cost}', 'style={[styles.cost, {backgroundColor: color.priceSelected}]}'],
    ['PriceEditor.tsx', 'cantidad de acentos dorados', 'style={styles.cost}', 'style={[styles.cost, selected && {backgroundColor: "#C9A227"}]}'],
  ])('detecta %s en una mutación efectiva de %s', (file, rule, before, after) => {
    withMutatedCopy(file, before, after, (read) => expect(pricingViolations(read)).toContain(rule));
  });

  it.each([
    ['mayúsculas', 'flex: 1, backgroundColor', "flex: 1, textTransform: 'uppercase', backgroundColor"],
    ['etiqueta sobre el título', '<Text style={type.small}>Taller MACA', '<Text style={type.eyebrow}>Taller MACA'],
    ['etiqueta sobre el título', '<Text style={type.small}>Taller MACA', '<Text style={type.label}>Taller MACA'],
    ['color no sólido', 'backgroundColor: color.cream', "backgroundColor: 'rgba(46,74,99,0.6)'"],
    ['interletrado negativo', 'flex: 1, backgroundColor', 'flex: 1, letterSpacing: -0.5, backgroundColor'],
    ['título con punto', '<Title>Ajustes</Title>', '<Title size="title">Ajustes.</Title>'],
    ['título con punto', '<Title>Ajustes</Title>', '<Heading>{"Ajustes."}</Heading>'],
    ['píldora', '<Text style={type.small}>Taller MACA</Text>', '<Badge>Taller MACA</Badge>'],
    ['texto cortado', '<Text style={type.small}>Taller MACA', '<Text numberOfLines={1} style={type.small}>Taller MACA'],
  ])('la prueba detecta %s en una copia modificada de Ajustes', (rule, before, after) => {
    withMutatedCopy('AjustesScreen.tsx', before, after,
      (read) => expect(reorganizedViolations(read('AjustesScreen.tsx'))).toEqual([rule]));
  });

  it('usa colores sólidos en los tokens y las piezas del kit que llegan a las pantallas nuevas', () => {
    expect(solidColorViolations(source)).toEqual([]);
  });

  it.each([
    ['theme.ts', "lineStrong: '#BEC7CC'", "lineStrong: 'rgba(74,109,140,0.32)'"],
    ['theme.ts', "lineStrong: '#BEC7CC'", "lineStrong: '#2E4A635C'"],
    ['kit.tsx', 'border: color.lineStrong', "border: 'rgba(74,109,140,0.32)'"],
    ['OrderKit.tsx', 'stroke={color.line}', 'stroke="rgba(74,109,140,0.32)"'],
  ])('detecta un color con opacidad en una copia modificada de %s', (file, before, after) => {
    withMutatedCopy(file, before, after, (read) => expect(solidColorViolations(read)).toEqual([file]));
  });

  it('los subrayados y valores de ejemplo contrastan con la crema', () => {
    const inputs = source('PriceEditor.tsx');
    // P-39 round 2 (rules 6 and 7): only the name she renames is underlined, with the pencil at its end; «Quitar» is not.
    expect(source('PriceRuler.tsx')).not.toContain('textDecorationLine');
    expect(inputs).toMatch(/selected && editable && <View pointerEvents="none"><Icon name="pencil" size=\{pencil\}/);
    expect(inputs.match(/placeholderTextColor=\{color.pricePlaceholder\}/g)).toHaveLength(1);
    expect(inputs).toContain('minHeight: TARGET');
    for (const token of [color.priceEditable, color.pricePlaceholder]) {
      expect(contrast(token, color.cream)).toBeGreaterThanOrEqual(3);
    }
    withMutatedCopy('theme.ts', `priceEditable: '${color.priceEditable}'`, "priceEditable: '#C3C7C8'", (read) => {
      const weak = /priceEditable: '(#[0-9A-F]{6})'/.exec(read('theme.ts'))?.[1];
      expect(weak && contrast(weak, color.cream)).toBeLessThan(3);
    });
  });

  it('el subrayado del nombre seleccionado contrasta al menos 3:1 con el dorado', () => {
    const selectedUnderline = (read: (name: string) => string) => {
      const field = /nameInput:\s*\{([^}]+)\}/.exec(read('PriceEditor.tsx'))?.[1];
      const token = /textDecorationColor: color\.(\w+)/.exec(field ?? '')?.[1] as keyof typeof color | undefined;
      return token ? contrast(color[token], color.priceSelected) : 0;
    };
    expect(selectedUnderline(source)).toBeGreaterThanOrEqual(3);
    withMutatedCopy('PriceEditor.tsx', 'textDecorationColor: color.priceEditableSelected', 'textDecorationColor: color.priceEditable',
      (read) => expect(selectedUnderline(read)).toBeLessThan(3));
  });

  it('el interruptor apagado se ve apagado: pista vacía con contorno de 3 a 1 y pulgar lleno, no solo color', () => {
    const kit = source('kit.tsx');
    expect(kit).toMatch(/<SwitchMark value=\{value\} tone=\{compact \? color.ink : color.blue\} \/>/);
    expect(kit).toMatch(/switchTrackOff: \{ borderColor: color.switchOff, alignItems: 'flex-start' \}/);
    expect(kit).toMatch(/switchThumbOff: \{[^}]*backgroundColor: color.switchOff \}/);
    expect(kit).not.toMatch(/<Switch\b/);
    expect(contrast(color.switchOff, color.cream)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.switchOff, color.paper)).toBeGreaterThanOrEqual(3);
  });

  // P-50 (lote 4) reemplaza en el editor la receta de RecipeRow sin tarjeta: allí la receta va en la tarjeta de superficie
  // del sistema base, con el selector en cada renglón (prueba de abajo). La ficha del ramo sigue igual.
  it.each(['RamoScreen.tsx'])('%s arma la receta con RecipeRow sin tarjeta alrededor', (file) => {
    const text = source(file);
    expect(text).toContain('<RecipeRow');
    expect(text).toContain('style={styles.recipe}');
    // Every stepper sits inside a recipe row, never stacked under the name with its own buttons below.
    expect(text.match(/<Stepper/g)?.length).toBe(text.match(/stepper=\{<Stepper/g)?.length);
    expect(text).not.toMatch(/<Row>\s*<Button compact variant="quiet" label="Cambiar por…"/);
  });

  it('la ficha del ramo edita receta y tamaños en el lugar sin InsumoPicker, chips ni eyebrows', () => {
    const sheet = source('RamoScreen.tsx');
    expect(hasBouquetSheetInPlaceContract(sheet)).toBe(true);
    for (const forbidden of ['InsumoPicker', '<Chips', '<Eyebrow', '<PaperSegments', '<AmountPanel', '<Card', 'color.softGold']) {
      expect(hasBouquetSheetInPlaceContract(sheet + `${forbidden} />`)).toBe(false);
    }
  });


  it('la ola 1 deja una sola forma de fecha, cifras enteras y el margen de 20 (A-03 a A-05)', () => {
    expect(waveOneViolations(source)).toEqual([]);
  });

  it.each([
    ['fecha suelta en OrderDetail.tsx', 'OrderDetail.tsx', 'export function OrderDetail(', "const legacy = new Date().toLocaleDateString('es-MX');\nexport function OrderDetail("],
    ['fecha suelta en QuoteLists.tsx', 'QuoteLists.tsx', 'export function BouquetPicker(', "const legacy = { dateStyle: 'short' };\nexport function BouquetPicker("],
    ['fecha suelta en OrderPayments.tsx', 'OrderPayments.tsx', '{formatShopDate(String(entry.fields.effectiveDate), today)}', '{String(entry.fields.effectiveDate)}'],
    ['fecha suelta en OrderPayments.tsx', 'OrderPayments.tsx', '{formatShopDate(recoveredInfo.effectiveDate, today)}', '{recoveredInfo.effectiveDate}'],
    ['cifra sola en PriceEditor.tsx', 'PriceEditor.tsx', "{keepTogether(gain < 0 ? 'pierdes '", "{(gain < 0 ? 'pierdes '"],
    ['título partido en Cotizar', 'HomeScreen.tsx', "<Title>{keepTogether('¿Qué cotizamos hoy?')}</Title>", '<Title>¿Qué cotizamos hoy?</Title>'],
    ['margen de 20', 'OrderKit.tsx', 'minHeight: TARGET, gap: space.sm },', 'minHeight: TARGET, gap: space.sm, paddingHorizontal: space.xs },'],
    ['unidad sola en Insumos', 'catalogView.ts', 'keepTogether(`Paquete de ${material.unitsPerPackage}`)', '`Paquete de ${material.unitsPerPackage}`'],
    ['margen de 20', 'OrderDetail.tsx', 'paddingHorizontal: space.xl, paddingVertical: space.sm', 'paddingHorizontal: space.xs, paddingVertical: space.sm'],
    ['A-14 bienvenida', '../shell/Root.tsx', "'Tu clave protege tus precios. Si la olvidas, este navegador se borra.'", "'Crea una clave de 10 letras o más.'"],
    ['A-15 nombre que no empuja', 'RamoScreen.tsx', 'nameColumn: { minWidth: 0 }', 'nameColumn: { minWidth: 160 }'],
    ['A-16 línea del precio', 'RamoScreen.tsx', 'titleRow: { gap: space.xs }', "titleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }"],
    ['A-16 línea del precio', 'RamoScreen.tsx', '{sizes.length > 0 && (', '{true && ('],
    ['A-17 ramo nuevo con su id', 'RamoScreen.tsx', '{ ...deps, newId: () => bouquetId }', '{ ...deps }'],
    ['A-26 dónde viven los datos', 'HelpScreen.tsx', '<Body>{storageLine}</Body>', '<Body>{storageLabel}</Body>'],
  ])('la ola 1 detecta %s en una copia modificada', (rule, file, before, after) => {
    withMutatedCopy(file, before, after, (read) => expect(waveOneViolations(read)).toContain(rule));
  });

  it('P-53 (regla 7): lo editable se lee por el lápiz, sin subrayado; al escribir, el campo conserva su línea de 1 px', () => {
    expect(editableLineViolations(source)).toEqual([]);
  });

  it.each([
    ['subrayado de lectura', 'kit.tsx', 'maxFontSizeMultiplier={maxFontSizeMultiplier} style={style}>', "maxFontSizeMultiplier={maxFontSizeMultiplier} style={[style, { textDecorationLine: 'underline' }]}>"],
    ['subrayado de lectura', 'kit.tsx', 'recipeEditableText: { flexShrink: 1 },', "recipeEditableText: { flexShrink: 1, textDecorationLine: 'underline' },"],
    ['lápiz al final', 'kit.tsx', '<Icon name="pencil" size={14} />\n      </View>\n    </View>\n  );\n}\n\n/** An action written', '</View>\n    </View>\n  );\n}\n\n/** An action written'],
    ['línea de escritura', 'kit.tsx', '{ borderBottomWidth: 1, borderBottomColor: color.clientEditable }', '{ borderBottomWidth: 1.5, borderBottomColor: color.clientEditable }'],
    ['subrayado propio en RamoScreen.tsx', 'RamoScreen.tsx', 'nameText: { ...displayTitle },', "nameText: { ...displayTitle, textDecorationLine: 'underline', textDecorationColor: color.clientEditable },"],
    ['nombre sin subrayado en RamoScreen.tsx', 'RamoScreen.tsx', '<EditableValue maxFontSizeMultiplier={TITLE_MAX_SCALE} style={styles.nameText}>{name}</EditableValue>', '<Text style={styles.nameText}>{name}</Text>'],
    ['nombre sin campo en InsumoScreen.tsx', 'InsumoScreen.tsx', '<SystemField label="Nombre del insumo" value={name}', '<Text>{name}</Text><SystemField label="Nombre" value={name}'],
  ])('el subrayado detecta %s en una copia modificada', (rule, file, before, after) => {
    withMutatedCopy(file, before, after, (read) => expect(editableLineViolations(read)).toContain(rule));
  });

  it('los rótulos van en minúsculas con mayúscula inicial: type.label ya no existe (A-08)', () => {
    expect(Object.keys(typeStyles)).not.toContain('label');
    for (const file of ['kit.tsx', 'QuoteShareScreen.tsx', 'OrderKit.tsx', 'DeviceScreen.tsx']) expect(source(file)).not.toMatch(/type\.label/);
  });

  // P-50 (lote 4, variante A de Fable) reemplaza P-37 A en el editor: el editor vive sobre el sistema base, «Ver para
  // enviar» es el primario del pie junto al precio y la ganancia, y la receta va en su tarjeta con el selector por renglón.
  // P-53 (regla 7): los nombres editables de la casa se leen por su lápiz, sin subrayado.
  it('el editor usa el sistema base: barra con «Mostrador», precio héroe, tarifas en chips, receta en tarjeta y pie de acción (P-50)', () => {
    const editor = source('QuoteFlow.tsx');
    expect(editor).toMatch(/<SystemProvider scheme=\{EDITOR_SCHEME\}>/);
    expect(editor).toContain('<EditorTopBar');
    expect(editor).toMatch(/<AmountField[^>]+label="Precio de la cotización"/);
    expect(editor).toContain('<TariffChips');
    expect(editor).toMatch(/<RecipeCard>[\s\S]*<RecipeLine[\s\S]*<AddLineButton[\s\S]*<\/RecipeCard>/);
    expect(editor).toMatch(/<ActionFooter[\s\S]*?label: 'Ver para enviar'/);
    for (const old of ['<BackBar', '<Title>', '<Tap ', '<Toggle', '<RecipeRow', '<FinalPrice', '<PriceChoices', "from './theme'"]) expect(editor).not.toContain(old);
    // P-53 (regla 7): el nombre editable de la receta se lee por su lápiz, sin subrayado.
    expect(source('kit.tsx')).toMatch(/recipeEditableText:\s*\{\s*flexShrink: 1\s*\}/);
    expect(contrast(color.clientEditable, color.cream)).toBeGreaterThanOrEqual(3);
  });

  // Lote 4 (orquestador, 15 dic): Fable rediseña el aspecto de píldoras, fondos de color y botones en el sistema base. Para
  // que llegue solo al editor, el editor no escribe a mano colores, radios ni fuentes, y no dibuja chips, botones ni bandas
  // de color propios: usa Chip, SystemButton y Notice, y pide una variante como prop cuando le falta.
  it('P-50: el editor no dibuja estilos propios: colores, radios y fuentes salen del sistema', () => {
    const handWritten = /#[0-9a-fA-F]{3,8}\b|rgba?\(|borderRadius:\s*\d|fontFamily\s*:|fontSize\s*:\s*\d|fontWeight\s*:|families\.|chipLook\(|toneColors\(|c\.pizarraSoft/;
    for (const file of ['QuoteFlow.tsx', 'quoteEditorParts.tsx']) expect(source(file)).not.toMatch(handWritten);
    const parts = source('quoteEditorParts.tsx');
    expect(parts).toMatch(/<Chip role="switch"/);
    expect(parts).toMatch(/<Chip key=\{chip\.key\} role="radio"/);
    expect(parts.match(/<Notice /g)?.length).toBe(2);
    expect(parts).not.toMatch(/accessibilityRole="(?:radio|switch)"/);
    for (const literal of ['borderRadius: 10', 'fontFamily: families.sansBold', "backgroundColor: '#E6EDF3'"]) {
      withMutatedCopy('quoteEditorParts.tsx', '  summary: {', `  summary: { ${literal},`, (read) => expect(read('quoteEditorParts.tsx')).toMatch(handWritten));
    }
  });

  it('P-51: la tarjeta no dibuja estilos propios y su documento sale siempre en papel de Día', () => {
    const handWritten = /['"]#[0-9a-fA-F]{3,8}\b|rgba?\(|borderRadius:\s*\d|fontFamily\s*:|fontSize\s*:\s*\d|fontWeight\s*:|families\.|toneColors\(|from '\.\/theme'/;
    for (const file of ['QuoteShareScreen.tsx', 'quoteCardParts.tsx']) expect(source(file)).not.toMatch(handWritten);
    const screen = source('QuoteShareScreen.tsx');
    // De la casa solo queda el gesto «atrás» del teléfono.
    expect(screen).toContain("import { useBack } from './kit';");
    expect(screen).toContain('<SystemProvider scheme={EDITOR_SCHEME}>');
    expect(screen).toMatch(/<ActionFooter figure=\{shared\?\.finalPrice\}[\s\S]*?action=\{footerAction\}/);
    expect(screen).toMatch(/<SystemSheet open=\{sheet === 'menu'\} title="Acciones de la cotización"/);
    expect(screen).toContain('<ConfirmSheet open={sheet === \'cancel\'}');
    expect(source('quoteCardParts.tsx')).toContain('<SystemProvider scheme="dia"><DocumentBody');
    for (const literal of ['borderRadius: 12', 'fontFamily: families.serif', "backgroundColor: '#FFFDF9'"]) {
      withMutatedCopy('quoteCardParts.tsx', '  price: {', `  price: { ${literal},`, (read) => expect(read('quoteCardParts.tsx')).toMatch(handWritten));
    }
    // Los anchos de borde también son estilo escrito a mano (QA, n1 del #406). La única excepción es el documento de la
    // clienta (`DocumentBody`): las dos líneas del bloque de precio son parte de la imagen que se exporta, no de la app.
    const borderWidths = (text: string) => text.split('\n').filter((line) => /border\w*Width\s*:/.test(line));
    const documentOnly = (text: string) => borderWidths(text).every((line) => line.trimStart().startsWith('price: {'));
    expect(borderWidths(source('QuoteShareScreen.tsx'))).toEqual([]);
    expect(documentOnly(source('quoteCardParts.tsx'))).toBe(true);
    withMutatedCopy('quoteCardParts.tsx', '  document: {', '  document: { borderWidth: 1,', (read) => expect(documentOnly(read('quoteCardParts.tsx'))).toBe(false));
    withMutatedCopy('quoteCardParts.tsx', '<SystemProvider scheme="dia"><DocumentBody', '<SystemProvider scheme={EDITOR_SCHEME}><DocumentBody',
      (read) => expect(read('quoteCardParts.tsx')).not.toContain('<SystemProvider scheme="dia"><DocumentBody'));
  });

  // Revisión de QA del PR A (M3): tampoco arma filas, tarjetas ni botones propios con tokens del sistema, porque un cambio
  // de Fable en ListRow, Surface o SystemButton no llegaría. Las partes no tocan Pressable, fondos ni bordes, y las
  // medidas salen de la escala (`spacing`, `heights`), nunca un número suelto ni un radio calculado.
  it('P-50: las partes del editor usan filas, superficies y botones del sistema, con medidas de la escala', () => {
    const ownPieces = /<Pressable\b|backgroundColor|border\w*\s*:|radii\.\w+\s*-/;
    const offScale = /\b(?:gap|columnGap|rowGap|padding\w*|margin\w*|minHeight)\s*:\s*[1-9]/;
    const check = (read: (name: string) => string) => {
      expect(read('quoteEditorParts.tsx')).not.toMatch(ownPieces);
      for (const file of ['QuoteFlow.tsx', 'quoteEditorParts.tsx']) expect(read(file)).not.toMatch(offScale);
      const parts = read('quoteEditorParts.tsx');
      expect(parts).toMatch(/<ListRow testID="identidad"[^>]*leading=\{photo\} liftLeading/);
      expect(parts).toMatch(/<ListRow testID="renglon-receta"[\s\S]*?trailing=/);
      expect(parts).toMatch(/<SystemButton level="terciario" icon=\{Plus\} label="Agregar flor o insumo"/);
      // P-53 (4B): la receta, «Precios de temporada» y la ficha del ramo, entre filetes.
      expect(parts.match(/<Surface\b/g)?.length).toBe(3);
    };
    check(source);
    const mutations: [string, string, string][] = [
      ['quoteEditorParts.tsx', '  summary: {', '  summary: { backgroundColor: c.surface,'],
      ['quoteEditorParts.tsx', '  summary: {', '  summary: { borderTopWidth: 1,'],
      ['quoteEditorParts.tsx', '  summary: {', '  summary: { paddingVertical: 10,'],
      ['QuoteFlow.tsx', '  price: {', '  price: { marginTop: 6,'],
      ['quoteEditorParts.tsx', '<SystemButton level="terciario" icon={Plus}', '<Pressable onPress={onPress}><SystemButton level="terciario" icon={Plus}'],
    ];
    for (const [file, from, to] of mutations) withMutatedCopy(file, from, to, (read) => expect(() => check(read)).toThrow());
  });

  it('P-50: el precio es el campo héroe y la línea «Te cuesta · ganas» va sin recuadro', () => {
    const file = 'QuoteFlow.tsx';
    const check = (read: (name: string) => string) => {
      const editor = read(file);
      expect(editor).toMatch(/<AmountField[^>]+label="Precio de la cotización"/);
      expect(priceAncestorStyles(editor)).not.toMatch(/unresolvedStyle|(?:background\w*|border\w*)\s*:/);
    };
    check(source);
    expect(styleOf('quoteEditorParts.tsx', 'summary')).not.toMatch(/background|border/);
    expect(styleOf('system/AmountField.tsx', 'input')).toBeTruthy();
    const summary = /<PriceSummary[\s\S]*?\/>/.exec(source(file))?.[0];
    expect(summary).toBeTruthy();
    for (const panel of ['backgroundColor: c.surface', 'borderWidth: 1']) {
      withMutatedCopy(file, '  price: {', '  price: { ' + panel + ',', (read) => expect(() => check(read)).toThrow());
      withMutatedCopy(file, summary!, '<View style={{ ' + panel + ' }}>' + summary + '</View>', (read) => expect(() => check(read)).toThrow());
    }
  });

  it('QuoteLists pone los ramos en BouquetGrid, en columnas parejas', () => {
    const text = source('QuoteLists.tsx');
    // #204, review m7: the picker takes Catálogo B's columns, so large text gives one card per row on a phone.
    expect(text).toContain('<BouquetGrid columnsFor={(width) => catalogColumns(width, fontScale)}>');
    expect(text).toContain('const fontScale = useTextScale();');
    expect(text).not.toMatch(/<View style=\{styles\.grid\}>\s*\{ramos\.map/);
  });

  // P-54 (lote 5, #413) reemplaza Catálogo B y P-04 A en Catálogo: Ramos e Insumos sobre el sistema base, sin estilos
  // propios, con Día fijo hasta el lote 7. Las piezas de la casa que retiró (Segmented, Card, Tag, Chips sueltos,
  // dorados) no vuelven; las pestañas, la cuadrícula medida y lo accesible se conservan.
  it('P-54: Catálogo e Insumo no dibujan estilos propios y usan las piezas del sistema', () => {
    const handWritten = /['"]#[0-9a-fA-F]{3,8}\b|rgba?\(|borderRadius:\s*\d|fontFamily\s*:|fontSize\s*:\s*\d|fontWeight\s*:|families\.|toneColors\(|from '\.\/theme'/;
    for (const file of ['CatalogScreen.tsx', 'InsumoScreen.tsx', 'catalogView.ts']) expect(source(file)).not.toMatch(handWritten);
    const borderWidths = (text: string) => text.split('\n').filter((line) => /border\w*Width\s*:/.test(line));
    expect(borderWidths(source('CatalogScreen.tsx'))).toEqual([]);
    expect(borderWidths(source('InsumoScreen.tsx'))).toEqual([]);
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toContain('<SystemProvider scheme={EDITOR_SCHEME}>');
    expect(catalog).not.toMatch(/from '\.\/kit'|<(?:Segmented|Card|CatalogMenu|Tag|Badge|Chips|Eyebrow|BowRule|GoldRibbon)\b/);
    expect(catalog).toMatch(/<Tabs items=\{TABS\} value=\{tab\}/);
    expect(catalog).toContain('<Fab icon={Plus} label={activeMeta.fab} accessibilityLabel={activeMeta.addLabel}');
    expect(catalog).toContain('<SystemSheet open={archivedShown} title="Archivados"');
    // Fable (veredicto del #414): Insumos y su bloque final van en filas sueltas sobre el papel, sin tarjeta (4B de P-53).
    expect(catalog).not.toMatch(/<Surface\b/);
    expect(catalog).toContain('<SystemSwitch label="Mostrar lo que no está disponible" value={showHidden} onChange={setShowHidden} divider />');
    expect(catalog).toMatch(/<PhotoCard [^>]*uri=\{uri\} pending=\{pending\}/);
    // La cuadrícula sigue medida: columnas parejas con el hueco del sistema, sin ancho fijo en la tarjeta.
    expect(source('catalogView.ts')).toContain('Math.floor((innerWidth - spacing.s12 * (columns - 1)) / columns)');
    const insumo = source('InsumoScreen.tsx');
    expect(insumo).toMatch(/<SystemSheet open=\{open && step === 'form'\} title=\{material \? 'Editar insumo' : 'Nuevo insumo'\}/);
    expect(insumo).not.toMatch(/from '\.\/kit'|<(?:Screen|BackBar|ConfirmWindow|PhotoPicker|Button|Field|Toggle)\b/);
    // «Se mide por» y «Tipo» son grupos de radio del sistema (aria-checked lo pone Chip).
    expect(insumo.match(/accessibilityRole="radiogroup"/g)?.length).toBeGreaterThanOrEqual(2);
    for (const literal of ['borderRadius: 12', 'fontFamily: families.serif', "backgroundColor: '#FFFDF9'", 'fontWeight: \'600\'']) {
      withMutatedCopy('CatalogScreen.tsx', '  title: {', `  title: { ${literal},`, (read) => expect(read('CatalogScreen.tsx')).toMatch(handWritten));
      withMutatedCopy('InsumoScreen.tsx', 'const styles = StyleSheet.create({', `const styles = StyleSheet.create({ x: { ${literal} },`, (read) => expect(read('InsumoScreen.tsx')).toMatch(handWritten));
    }
    withMutatedCopy('CatalogScreen.tsx', '<SystemProvider scheme={EDITOR_SCHEME}>', '<SystemProvider>', (read) => expect(read('CatalogScreen.tsx')).not.toContain('<SystemProvider scheme={EDITOR_SCHEME}>'));
  });

  // P-53, tarea 3.6: el contorno de P-04 y P-33 pasa al lleno B3; cada estado de la carga sigue con una sola acción.
  it('P-04 A: la carga es una pantalla con un solo lleno por estado, «Nuevo» es palabra de tinta y «Cotizar a partir de este ramo» es el lleno al pie (P-33)', () => {
    const screen = source('ImportScreen.tsx');
    expect(screen.match(/<Button variant="filled"/g)).toHaveLength(3);
    expect(screen).not.toMatch(/<Button(?![^>]*variant="filled")/);
    expect(screen).toContain('fontSize: cappedSize(type.bigPrice.fontSize, LARGE_TEXT)');
    // P-54: «Nuevo» es la palabra de estado de la fila (ListRow `status`, tinta), nunca una píldora.
    const catalog = source('CatalogScreen.tsx');
    expect(catalog).toMatch(/<ListRow title=\{row\.title\} status=\{row\.status\}/);
    expect(source('catalogView.ts')).toContain("fresh ? 'Nuevo'");
    expect(catalog).not.toMatch(/<(?:Tag|Chips|Badge)\b/);
    const ramo = source('RamoScreen.tsx');
    expect(ramo).toContain('<Button variant="filled" label="Cotizar a partir de este ramo"');
    expect(ramo).toContain('footer={footer}');
    expect(ramo).not.toContain('Cotizar este ramo');
    // P-33: ⋮ only for the rare actions of the whole screen, never for quoting or saving.
    expect(ramo).toContain("<Icon name=\"menu\" size={22} />");
    expect(ramo).not.toMatch(/Otras opciones/);
  });

  it('P-05 B: buscar encuentra o crea, y la clienta nueva va en una hoja de dos datos con un solo lleno (P-53, 3.6)', () => {
    const list = source('ClientRelationships.tsx');
    expect(list).toContain('placeholder="Nombre o teléfono"');
    const screen = source('ClientsScreen.tsx').split('export function ClientsScreen')[1] ?? '';
    expect(screen).toContain('createName={clientToAdd(clients, query)}');
    expect(screen).not.toContain('saveClient(');
    const sheet = source('NewClientSheet.tsx');
    expect(reorganizedViolations(sheet)).toEqual([]);
    expect(sheet.match(/<SheetField\b/g)).toHaveLength(2);
    expect(sheet.match(/<Button variant="filled"/g)).toHaveLength(2);
    expect(sheet).toMatch(/\{owner\s*\? <Button variant="filled" label="Usar esa ficha"[^\n]*\s*: <Button variant="filled"/);
    expect(sheet).not.toMatch(/<Button(?! variant="filled")|color\.(?:gold|paper)\b/);
    // The only button lives outside the scroll, so the keyboard never hides it.
    expect(sheet.indexOf('</ScrollView>')).toBeLessThan(sheet.indexOf('<Button'));
    expect(styleOf('NewClientSheet.tsx', 'input')).toContain('...textInputTarget');
    // Minimum personal data: never the phone or the note of somebody else's file.
    expect(sheet).not.toMatch(/(?:owner|client)\.(?:phone|notes)|phoneForDisplay/);
  });

  it('el borde del buscador de Catálogo contrasta al menos 3:1 con crema y papel', () => {
    // P-54: Catálogo usa el buscador del sistema; el borde de la casa sigue contrastando donde aún se usa.
    expect(source('CatalogScreen.tsx')).toContain('<SystemSearch value={query}');
    expect(styleOf('kit.tsx', 'searchCompact')).toContain('borderColor: color.clientEditable');
    expect(contrast(color.clientEditable, color.cream)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.clientEditable, color.paper)).toBeGreaterThanOrEqual(3);
  });

  it('la ficha del insumo va en el lugar, su foto se toca y abre la ventana que nace de la cámara, sin cajas blancas, y un insumo sin foto se dibuja suelto (#120)', () => {
    // P-54: la ficha del insumo es una hoja del sistema (prototipo p6-insumos). Lo que el prototipo no dibuja (tipo,
    // ganancia, sinónimos, nota, foto y borrar) sigue en «Más detalles», al final de la misma hoja.
    const sheetViolations = (text: string): string[] => {
      const violations: string[] = [];
      for (const label of ['Nombre del insumo', 'Se mide por', 'Piezas por paquete', 'Precio del paquete', 'Precio por pieza',
        'Precio en temporada (opcional)', 'Disponible ahora', 'Más detalles', 'Tipo', 'Se cobra con ganancia', 'También le dicen', 'Nota',
        'Elegir de la galería', 'Quitar foto', 'Borrar']) {
        if (!text.includes(`'${label}'`) && !text.includes(`"${label}"`)) violations.push(`fila ${label}`);
      }
      if (!text.includes("label={photoKey ? 'Tomar otra foto' : 'Tomar foto'}")) violations.push('foto que se toma');
      if (!text.includes("label={material ? 'Guardar cambios' : 'Guardar insumo'}")) violations.push('guardar con su nombre');
      if (/bouquetFor\(/.test(text)) violations.push('ramo envuelto');
      if (/<(Button|Chips|Choice|Field|Card|Tag)\b/.test(text)) violations.push('caja blanca o formulario');
      return violations;
    };
    const optionViolations = (text: string): string[] => {
      const block = text.split('export const PhotoPicker')[1]?.split('\nexport ')[0] ?? '';
      const violations: string[] = [];
      for (const label of ['Tomar foto', 'Elegir de tus fotos', 'Quitar la foto']) {
        if (!block.includes(`"${label}"`)) violations.push(`opción ${label}`);
      }
      for (const icon of ['camera', 'image', 'minus']) {
        if (!block.includes(`<Icon name="${icon}"`)) violations.push(`ícono ${icon}`);
      }
      if (!block.includes('style={styles.photoCamera}')) violations.push('cámara en la esquina');
      if (!block.includes('<Modal') || !block.includes('measureInWindow')) violations.push('ventana de la casa anclada');
      // Both placements, under and above the camera, grow from its center.
      if ((block.match(/transformOrigin: `\$\{originX\}px/g) ?? []).length < 2) violations.push('nace de la cámara');
      if (/<Button\b/.test(block)) violations.push('caja blanca');
      return violations;
    };
    expect(sheetViolations(source('InsumoScreen.tsx'))).toEqual([]);
    expect(optionViolations(source('kit.tsx'))).toEqual([]);
    expect(styleOf('kit.tsx', 'photoMenu')).toContain('backgroundColor: color.paper');
    expect(styleOf('kit.tsx', 'photoCamera')).toContain('borderColor: color.clientEditable');
    expect(source('RamoScreen.tsx')).toContain('<PhotoPicker');
    // P-54: la fila del insumo no lleva cuadro inicial ni ramo envuelto; un ramo sin foto dice «Sin foto».
    expect(source('CatalogScreen.tsx')).not.toContain('bouquetFor(');
    for (const [rule, before, after] of [
      ['foto que se toma', "label={photoKey ? 'Tomar otra foto' : 'Tomar foto'}", "label=\"Foto\""],
      ['fila Más detalles', "'Más detalles'", "'Opciones'"],
      ['ramo envuelto', 'const styles = StyleSheet.create({', 'const art = bouquetFor(name);\nconst styles = StyleSheet.create({'],
      ['caja blanca o formulario', '<SystemButton level="terciario" inline label="Elegir de la galería"', '<Button label="Elegir de la galería"'],
    ] as const) {
      withMutatedCopy('InsumoScreen.tsx', before, after, (read) => {
        expect(sheetViolations(read('InsumoScreen.tsx'))).toContain(rule);
      });
    }
    withMutatedCopy('kit.tsx', '<Icon name="image" size={22} />', '<Button compact variant="secondary" label="Galería" onPress={onPick} />', (read) => {
      expect(optionViolations(read('kit.tsx'))).toEqual(expect.arrayContaining(['ícono image', 'caja blanca']));
    });
    withMutatedCopy('kit.tsx', 'transformOrigin: `${originX}px ${-PHOTO_MENU_GAP', 'transformOrigen: `${originX}px ${-PHOTO_MENU_GAP', (read) => {
      expect(optionViolations(read('kit.tsx'))).toContain('nace de la cámara');
    });
  });

  it('con el texto al 200 % ninguna palabra se parte: pestañas en una línea, modos y total apilados (#190)', () => {
    expect(largeTextViolations(source)).toEqual([]);
    for (const [file, before, after, rule] of [
      ['textScale.ts', 'ONE_LINE_MAX_SCALE = 1.2;', 'ONE_LINE_MAX_SCALE = 2;', 'valores de la A'],
      ['kit.tsx', '<Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style', '<Text style', 'pestañas en una línea'],
      ['kit.tsx', 'fontSize: cappedSize(11, ONE_LINE_MAX_SCALE)', 'fontSize: scalableSize(11)', 'pestañas en una línea'],
      ['kit.tsx', '{item.label}</Text>', '{item.label}</Text><Text numberOfLines={1}>…</Text>', 'texto cortado en kit.tsx'],
      ['HomeScreen.tsx', "stackedWay: { flexDirection: 'column'", "stackedWay: { flexDirection: 'row'", 'modos apilados'],
      ['HomeScreen.tsx', 'style={[styles.soonWay, stacked && styles.stackedWay]}', 'style={styles.soonWay}', 'modos apilados'],
      ['HomeScreen.tsx', '<Text style={styles.heroTitle}>', '<Text numberOfLines={1} style={styles.heroTitle}>', 'texto cortado en HomeScreen.tsx'],
      ['QuoteShareScreen.tsx', '<ActionFooter figure={shared?.finalPrice}', '<View figure={shared?.finalPrice}', 'total apilado'],
      ['quoteCardParts.tsx', '<Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.hero', '<Text style={[t.hero', 'precio en una línea'],
      ['quoteCardParts.tsx', '{shared.finalPrice}</Text>', '{shared.finalPrice}</Text><Text numberOfLines={1}>…</Text>', 'texto cortado en quoteCardParts.tsx'],
      ['CatalogScreen.tsx', '<Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[t.screenTitle, styles.title', '<Text style={[t.screenTitle, styles.title', 'título de Catálogo en una línea'],
    ] as const) {
      withMutatedCopy(file, before, after, (read) => expect(largeTextViolations(read)).toContain(rule));
    }
  });

  // Legitimately heavy: each mutation copies a source file to a temp folder and re-reads every screen (~0.5 s alone), so
  // under the whole suite on threads it passed the 5 s default. The explicit limit keeps the whole check, not a lighter one.
  it('P-53, 3.6: el contorno se reparte por papel y nunca hay dos llenos a la vista', () => {
    const read = (name: string) => readFileSync(join(__dirname, name), 'utf8');
    expect(buttonRoleViolations(read)).toEqual([]);
    for (const [file, before, after, rule] of [
      ['OrderDetail.tsx', '<Button variant="ruled" label="Anotar pago"', '<Button variant="filled" label="Anotar pago"', 'dos llenos en el pedido'],
      ['StaleViewNotice.tsx', '<Button variant="ruled" label={look.label}', '<Button variant="filled" label={look.label}', 'dos llenos con el aviso de releer'],
      ['PeopleSection.tsx', 'const oneRequest = pending.length === 1 && editing === null;', 'const oneRequest = pending.length >= 1;', 'dos llenos en Personas'],
      ['PeopleSection.tsx', "variant={pending.length === 0 ? 'filled' : 'ruled'}", "variant=\"filled\"", 'dos llenos en Personas'],
      ['DeviceScreen.tsx', "variant={formAction ? 'ruled' : 'filled'}", 'variant="filled"', 'dos llenos en Cuenta'],
      ['ZonesScreen.tsx', 'variant="filled"', 'variant="outline"', 'contorno en ZonesScreen.tsx'],
      ['OrderOutcome.tsx', ' disabled reason="Se activa al volver a leer el pedido."', ' disabled', 'apagado sin causa en la entrega'],
    ] as const) {
      withMutatedCopy(file, before, after, (mutated) => expect(buttonRoleViolations(mutated)).toContain(rule));
    }
  });

  it('fuera de Catálogo no vuelven las cajas blancas: ventana de la casa en la ficha del ramo, filas y aviso en línea (#201)', () => {
    expect(houseActionViolations(source)).toEqual([]);
    expect(SCREENS).toContain('../shell/Root.tsx');
    for (const [file, before, after, rule] of [
      ['DeviceScreen.tsx', '<ActionRow icon="cloud" label="Guardar todo ahora"', '<Button variant="secondary" icon="cloud" label="Guardar todo ahora"', 'caja blanca en DeviceScreen.tsx'],
      ['OrderOutcome.tsx', '<ActionRow label="Confirmar cancelación" tone="danger"', '<Button label="Confirmar cancelación" variant="danger"', 'caja blanca en OrderOutcome.tsx'],
      ['SettingsScreen.tsx', '{!selected?.isPromo && <Button label=', "{!selected?.isPromo && <Button variant={selected ? 'primary' : 'secondary'} label=", 'caja blanca en SettingsScreen.tsx'],
      ['QuoteShareScreen.tsx', '      <ActionFooter figure', '      <Button label="Compartir" onPress={send} />\n      <ActionFooter figure', 'contorno de la vista previa'],
      ['kit.tsx', "type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'quiet' | 'filled' | 'ruled';", "type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'danger' | 'quiet' | 'filled' | 'ruled';", 'variante danger'],
      ['kit.tsx', 'warn: { text: color.goldText }', 'warn: { backgroundColor: color.softGold, text: color.goldText }', 'aviso con fondo'],
      ['kit.tsx', 'noticeLine: { ...type.small,', 'noticeLine: { borderRadius: radius.md, paddingHorizontal: 14, ...type.small,', 'aviso con fondo'],
      ['kit.tsx', 'actionRow: { minHeight: TARGET,', 'actionRow: { backgroundColor: color.paper, borderRadius: radius.md, minHeight: TARGET,', 'fila de la casa'],
      ['kit.tsx', 'actionRows: { borderBottomWidth: 1, borderBottomColor: color.line }', 'actionRows: { gap: space.sm }', 'fila de la casa'],
      ['kit.tsx', 'anchorOf.current()?.measureInWindow(', 'anchorOf.current()?.measure(', 'ventana anclada'],
      ['kit.tsx', 'transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>\n      <View style={styles.photoLayer}>\n        <Pressable onPress={onClose}',
        'transparent animationType="none" statusBarTranslucent navigationBarTranslucent>\n      <View style={styles.photoLayer}>\n        <Pressable onPress={onClose}', 'ventana anclada'],
      ['kit.tsx', '<Text style={[styles.photoMenuText, choice.danger && styles.photoMenuDanger]}>{choice.label}</Text>',
        '<Button compact variant="quiet" label={choice.label} onPress={choice.onPress} />', 'caja en la ventana'],
      ['RamoScreen.tsx', "label: 'Descartar cambios', danger: true", "label: 'Salir sin guardar', danger: true", 'confirmaciones de la ficha en la ventana'],
      ['RamoScreen.tsx', "{ label: 'Borrar ramo', danger: true,", "{ label: 'Borrar ramo',", 'texto rojo en la ficha'],
      ['RamoScreen.tsx', '<TextAction label="Quitar" tone="danger"', '<Button compact variant="danger" label="Quitar"', 'caja blanca en RamoScreen.tsx'],
      ['DeviceScreen.tsx', '<View style={styles.account}>', '<Card>', 'cuenta sin tarjeta'],
      ['DeviceScreen.tsx', '<Button variant="filled" label={api.busy', '<Button label={api.busy', 'lleno en Tu cuenta'],
      ['kit.tsx', "level={variant === 'filled' ? 'primario' : 'secundario'}", 'level="terciario"', 'lleno en Tu cuenta'],
      ['kit.tsx', "  quiet: { bg: 'transparent', fg: color.blue },\n};", "  quiet: { bg: 'transparent', fg: color.blue },\n  outline: { bg: 'transparent', fg: color.ink, border: color.ink },\n};", 'lleno en Tu cuenta'],
      ['InsumoScreen.tsx', "<ConfirmSheet open={open && step === 'salir'}", "<LeaveBar open={open && step === 'salir'}", 'confirmaciones del insumo en su hoja'],
      ['InsumoScreen.tsx', 'confirmLabel={`Sí, borrar «${material.name}»`}', 'confirmLabel="Borrar"', 'confirmaciones del insumo en su hoja'],
    ] as const) {
      withMutatedCopy(file, before, after, (read) => expect(houseActionViolations(read)).toContain(rule));
    }
  }, 30_000);

  // Legitimately heavy: each mutation copies a source file to a temp folder and re-reads every screen (~0.5 s alone), so
  // under the whole suite on threads it passed the 5 s default. The explicit limit keeps the whole check, not a lighter one.
  it('avisos en línea, secciones sobre el crema y estados en el renglón, sin tarjetas ni píldoras (#204)', () => {
    expect(houseNoticeViolations(source)).toEqual([]);
    for (const [file, before, after, rule] of [
      ['kit.tsx', 'info: { text: color.ink }', 'info: { backgroundColor: color.softBlue, text: color.ink }', 'avisos en línea'],
      ['kit.tsx', 'error: { text: color.danger }', 'error: { backgroundColor: color.softDanger, text: color.danger }', 'avisos en línea'],
      ['kit.tsx', '<View accessibilityLiveRegion="polite"', '<View style={styles.notice} accessibilityLiveRegion="polite"', 'avisos en línea'],
      ['kit.tsx', "accessibilityRole={tone === 'error' ? 'alert' : undefined}", 'accessibilityRole={undefined}', 'alerta del error'],
      ['kit.tsx', '<View accessibilityLiveRegion="polite"', '<View style={styles.noticeBox} accessibilityLiveRegion="polite"', 'avisos en línea'],
      ['kit.tsx', '<Text style={[styles.noticeLine, { color: palette.text }]}>{children}</Text>', '<View style={styles.noticeBox}><Text style={[styles.noticeLine, { color: palette.text }]}>{children}</Text></View>', 'avisos en línea'],
      ['kit.tsx', 'noticeLine: { ...type.small, fontFamily: fontAssets.sansSemibold },', 'noticeLine: { ...type.small, fontFamily: fontAssets.sansSemibold, backgroundColor: color.softDanger, padding: 12 },', 'avisos en línea'],
      ['kit.tsx', 'return <Text style={[styles.stateText, { color: STATE_TONES[tone] }]}>{children}</Text>;', 'return <View style={styles.statePill}><Text style={[styles.stateText, { color: STATE_TONES[tone] }]}>{children}</Text></View>;', 'estado como palabra'],
      ['kit.tsx', 'export function StateText', 'export function Tag({ children }: { children: ReactNode }) { return <View>{children}</View>; }\n\nexport function StateText', 'tarjeta o píldora en el kit'],
      ['kit.tsx', 'stateText: { ...type.small, fontFamily: fontAssets.sansSemibold }', 'stateText: { ...type.small, fontFamily: fontAssets.sansSemibold, backgroundColor: color.softGold, borderRadius: radius.sm }', 'estado como palabra'],
      ['DeviceScreen.tsx', '<View style={styles.section}>', '<Card>', 'tarjeta o píldora en DeviceScreen.tsx'],
      ['DeviceScreen.tsx', 'section: { gap: space.md },', 'section: { gap: space.md, backgroundColor: color.paper, padding: space.lg },', 'sección sobre el crema en DeviceScreen.tsx'],
      ['OrderPayments.tsx', 'return <View style={styles.section}>', 'return <Card>', 'tarjeta o píldora en OrderPayments.tsx'],
      ['OrderDetail.tsx', '<ActionRows>{receiptRow}{correctionRow}{cancelRow}</ActionRows>', '<View>{receiptRow}{correctionRow}{cancelRow}</View>', 'pie del pedido en filas'],
      ['OrderDetail.tsx', '<ActionRow label="Cancelar pedido" tone="danger"', '<ActionRow label="Cancelar pedido"', 'pie del pedido en filas'],
      ['OrderDetail.tsx', `<ActionRow label="Comprobante del pedido"`, `<Button variant="quiet" label="Comprobante del pedido"`, 'pie del pedido en filas'],
      ['OrderDetail.tsx', '<RecipeRow key={index} plain', '<RecipeRow key={index}', 'receta del pedido en renglones'],
      ['OrderDetail.tsx', "order.practice ? 'Práctica' : null", 'null', 'Práctica en la línea'],
      ['OrdersScreen.tsx', 'if (order.practice) return null;', 'if (order.practice) return <Tag tone="neutral">Práctica</Tag>;', 'tarjeta o píldora en OrdersScreen.tsx'],
      ['QuoteLists.tsx', '<PickerCard key={model.id}', '<RamoCard key={model.id}', 'tarjeta de Catálogo B en «Desde un ramo»'],
      ['QuoteLists.tsx', 'state={stateOf(displayQuoteState(quote, now))}', 'state={stateOf(displayQuoteState(quote, now))} /><Tag tone="neutral">Vencida</Tag><View', 'tarjeta o píldora en QuoteLists.tsx'],
    ] as const) {
      withMutatedCopy(file, before, after, (read) => expect(houseNoticeViolations(read)).toContain(rule));
    }
  }, 30_000);

  it('el − y el + conservan 48 de área tocable con un círculo ligero adentro', () => {
    expect(styleOf('kit.tsx', 'stepHit')).toMatch(/width: TARGET, height: TARGET/);
    expect(styleOf('kit.tsx', 'stepButton')).toMatch(/width: 36, height: 36/);
  });

  it('la barra conserva cinco pestañas y el puente abre la conversión', () => {
    const root = source('../shell/Root.tsx');
    const tabs = root.split('const TABS:')[1]?.split('];')[0] ?? '';
    expect(Array.from(tabs.matchAll(/label: '([^']+)'/g), (match) => match[1])).toEqual(['Cotizar', 'Pedidos', 'Clientes', 'Catálogo', 'Ajustes']);
    expect(source('QuoteShareScreen.tsx')).toContain("{ label: 'Apartar pedido', onPress: step(convert), disabled: busy }");
  });

  // P-52 (lote 4, variante A de Fable) reemplaza P-02 y el punto 6 del lote 1 en «Apartar»: una sola pantalla sobre el sistema
  // base, la fecha en chips y una sola salida llena en el pie que cambia de nombre con el dinero.
  it('P-02 muestra la venta en tienda en una pantalla sin pasos ni panel de importe', () => {
    const sale = source('StoreSale.tsx');
    expect(hasOrderConversionSingleScreenContract(sale)).toBe(true);
    expect(sale).toContain('variant="filled" wrapLabel');
    expect(sale).not.toContain('<Photo');
    for (const regression of ['<GoldRibbon progress={1} />', '<PaperSegments', '<AmountPanel', 'color.softGold']) {
      expect(hasOrderConversionSingleScreenContract(sale + regression)).toBe(false);
    }
  });

  it('P-52: apartar es una pantalla del sistema con el pie estándar y sin estilos propios', () => {
    const handWritten = /['"]#[0-9a-fA-F]{3,8}\b|rgba?\(|borderRadius:\s*\d|fontFamily\s*:|fontSize\s*:\s*\d|fontWeight\s*:|families\.|toneColors\(|from '\.\/theme'/;
    for (const file of ['OrderWizard.tsx', 'orderReserveView.ts']) expect(source(file)).not.toMatch(handWritten);
    const screen = source('OrderWizard.tsx');
    expect(screen).toContain("import { useBack } from './kit';");
    expect(screen).toContain('<SystemProvider scheme={EDITOR_SCHEME}>');
    expect(screen).toContain('<ActionFooter label={footer.label} figure={footer.figure} money={footer.money}');
    expect(screen.match(/<ActionFooter\b/g)).toHaveLength(1);
    expect(screen).not.toMatch(/<SystemButton label="(?:Apartar|Confirmar)/);
    // Lo elegido es pizarra con palomita (Chip con rol radio), nunca tinta llena (Fable, punto 1).
    expect(screen).not.toMatch(/level="primario"/);
    expect(screen).toMatch(/<Chip key=\{date\} role="radio"/);
    expect(screen.indexOf('label="Fecha de entrega · obligatoria"')).toBeLessThan(screen.indexOf('label="Anticipo para apartar"'));
    expect(screen).toContain('<ConfirmSheet open={sheet === \'leave\'}');
    // Como el editor tras la revisión de QA del PR A (M3): sin Pressable, fondos ni bordes propios (el resumen va en Surface)
    // y medidas de la escala.
    const ownPieces = /<Pressable\b|border\w*\s*:|radii\.\w+\s*-|\b(?:gap|columnGap|rowGap|padding\w*|margin\w*|minHeight)\s*:\s*[1-9]/;
    expect(screen).not.toMatch(ownPieces);
    expect(screen).toMatch(/<Surface>\s*<View style={styles.summary} testID="resumen-apartar"/);
    withMutatedCopy('OrderWizard.tsx', '  summary: {', '  summary: { borderTopWidth: 1,', (read) => expect(read('OrderWizard.tsx')).toMatch(ownPieces));
    withMutatedCopy('OrderWizard.tsx', '  identity: {', "  identity: { borderRadius: 12,", (read) => expect(read('OrderWizard.tsx')).toMatch(handWritten));
  });

  it('el historial y la agenda usan el título como filtro en el lugar, sin segmentos, eyebrows ni tarjetas repetidas', () => {
    const history = source('QuoteLists.tsx').split('export function QuoteHistoryScreen')[1] ?? '';
    const agenda = source('OrdersScreen.tsx').split('export function OrdersScreen')[1] ?? '';
    expect(hasHistoryListFilterContract(history)).toBe(true);
    expect(hasAgendaListFilterContract(agenda)).toBe(true);
    expect(source('QuoteLists.tsx')).not.toMatch(/\bcolor\.gold(?:Text)?\b/);
    // P-41 (rule 5): gold in the agenda only says «Pagado», through the `paid` style.
    const agendaRows = source('OrdersScreen.tsx').split('export function AgendaResults')[1] ?? '';
    expect(agendaRows.replace("  paid: { color: color.goldText },", '')).not.toMatch(/\bcolor\.gold(?:Text)?\b/);
    expect(agendaRows).toContain('style={[styles.rowPrice, paid && styles.paid]}');
    for (const forbidden of ['<PaperSegments', '<Eyebrow', '<OrderDisclosure', '<Chips', '<Card', '<AmountPanel']) {
      expect(hasHistoryListFilterContract(history + `${forbidden} />`)).toBe(false);
    }
    for (const forbidden of ['<PaperSegments', '<Eyebrow', '<GoldDrawing', '<OrderEmpty', '<Chips', '<Card']) {
      expect(hasAgendaListFilterContract(agenda + `${forbidden} />`)).toBe(false);
    }
    expect(hasHistoryListFilterContract(history + 'Otros estados')).toBe(false);
    expect(source('HomeScreen.tsx')).toContain("title: 'Ver cotizaciones'");
    expect(source('HomeScreen.tsx')).not.toContain('Ver todas');
    expect(source('HomeScreen.tsx')).not.toMatch(/<(?:Eyebrow|Tag|Card)\b/);
    expect(source('../shell/Root.tsx')).not.toContain('<BrandBar');
  });

  it.each(['OrdersScreen.tsx', 'OrderReceiptScreen.tsx'])('%s usa el panel compartido para los importes', (file) => {
    const screen = source(file);
    expect(screen).toContain('<AmountPanel');
    expect(screen).not.toMatch(/<Field label="(?:Total(?: del pedido)?|Saldo|Pagado de más)"/);
  });

  it.each(['OrderDetail.tsx', 'OrderPayments.tsx', 'OrderOutcome.tsx'])('%s evita los controles segmentados y el recuadro de saldo', (file) => {
    const screen = source(file);
    expect(hasOrderDetailInPlaceContract(screen)).toBe(true);
    for (const forbidden of ['<AmountPanel', '<PaperSegments', '<Eyebrow', '<Tag', '<Chips']) {
      expect(hasOrderDetailInPlaceContract(screen + `${forbidden} />`)).toBe(false);
    }
  });

  it('el saldo del detalle va directo sobre el fondo sin recuadro ni borde exterior', () => {
    const detail = source('OrderDetail.tsx');
    expect(balanceAncestorStyles(detail)).not.toMatch(/\b(?:backgroundColor|borderWidth|borderColor|borderRadius)\b/);
    withMutatedCopy('OrderDetail.tsx', "<View style={styles.group}>\n          {state === 'cancelado' && stale ? <>",
      "<View style={{ backgroundColor: color.softGold }}>\n          {state === 'cancelado' && stale ? <>", (read) => {
        expect(balanceAncestorStyles(read('OrderDetail.tsx'))).toMatch(/\bbackgroundColor\b/);
      });
  });

  it('las etiquetas «Ramo» y «Envío» del comprobante van con la letra de «Total», no más fuertes (#281)', () => {
    // La suma lleva a un resultado: los sumandos no pueden nombrarse más grandes ni más oscuros que «Total».
    const kit = source('kit.tsx');
    expect(kit).toMatch(/plain \? <>\s*<View style=\{styles\.amountPlainRow\}>\s*<Text style=\{type\.small\}>\{label\}<\/Text>/);
    expect(kit).toContain('<Text style={[muted ? type.small : type.body');
    const row = source('OrderReceiptScreen.tsx').split('style={styles.sumRow}>')[1]?.split('</View>')[0] ?? '';
    expect(row).toContain('<Body muted>{label}</Body>');
    expect(row).toContain('<Body>{amount}</Body>');
  });

  it('la receta del pedido comparte sus filas con la cotización', () => {
    expect(source('OrderDetail.tsx')).toContain('<RecipeRow key={index} plain');
    expect(source('OrderDetail.tsx')).toContain('<ActionRows>{receiptRow}{correctionRow}{cancelRow}</ActionRows>');
  });

  it('el PNG del comprobante se genera desde la tarjeta de la proyección pública', () => {
    const receipt = source('OrderReceiptScreen.tsx');
    expect(receipt).toContain('prepareQuoteImage(card.current');
    expect(receipt).toContain('receiptText(receipt)');
    expect(receipt).toContain('<View ref={card}');
    expect(styleOf('OrderReceiptScreen.tsx', 'card')).toContain('color.paper');
    const card = receipt.split('<View ref={card}')[1]?.split('{photo &&')[0] ?? '';
    expect(card).toContain('receipt.total');
    expect(card).not.toMatch(/order\.(?:fields|lines)|order\.clientId/);
  });

  it.each(Object.entries(orderScreens))('%s usa las piezas de MACA en vez de círculos, chips o campos apilados', (file, pieces) => {
    const screen = source(file);
    expect(usesOriginalOrderPieces(screen, pieces)).toBe(true);
    expect(usesOriginalOrderPieces(screen + '<View style={styles.iconCircle}><Icon name="check" /></View>', pieces)).toBe(false);
    expect(usesOriginalOrderPieces(screen + '<Chips options={["a", "b", "c", "d"]} />', pieces)).toBe(false);
    expect(usesOriginalOrderPieces(screen + '<Field label="Dato" /><Field label="Otro dato" />', pieces)).toBe(false);
    expect(usesOriginalOrderPieces(screen.replaceAll(pieces[0]!, '<View'), pieces)).toBe(false);
  });

  it('la forma de pago compartida sigue dibujando cada opción con PaperRow', () => {
    const methods = source('OrderKit.tsx').split('export function OrderPaymentMethods')[1]?.split('\nexport function ')[0] ?? '';
    expect(methods).toContain('<PaperRow');
    expect(methods).toContain('accessibilityRole="radiogroup"');
  });

  it('los protagonistas numéricos conservan la serif y el dibujo queda estático con movimiento reducido', () => {
    for (const [file, style] of [['OrderKit.tsx', 'folio'], ['OrderKit.tsx', 'amountInput'], ['OrderKit.tsx', 'ringValue'], ['OrdersScreen.tsx', 'day']]) {
      expect(styleOf(file!, style!)).toContain('fontAssets.serif');
    }
    expect(source('theme.ts')).toMatch(/bigPrice:\s*\{\s*fontFamily: fontAssets.serif/);
    expect(source('OrderKit.tsx')).toContain('reduced ? value : withTiming');
    expect(source('OrderKit.tsx')).toContain('cancelAnimation(completion)');
  });
});
