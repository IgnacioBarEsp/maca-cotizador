// Visual contract of the MACA screens (docs/residencia/ux/07-contrato-visual.md). The card the client receives is the
// reference: paper, the serif for names and amounts, the cream-gold panel for the price. These checks fail when a
// screen rebuilds a recipe, a price or a bouquet list from generic pieces instead of the shared ones.
import { copyFileSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { color } from './theme';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');
const styleOf = (file: string, name: string) => new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(source(file))?.[1] ?? '';
const hasHistoryContract = (text: string) => ['<Card>', '<Photo', '<Title size="title">', '<AmountPanel', '<Tag', 'Ver pedido ', 'Convertir en pedido']
  .every((piece) => text.includes(piece)) && !text.includes('<Chips') && text.includes('<PaperSegments') && text.includes('<OrderDisclosure');

const orderScreens = {
  'OrderWizard.tsx': ['<GoldRibbon', '<OrderWrite', '<PaperSegments', '<AmountPanel'],
  'OrderDetail.tsx': ['<EditorialFolio', '<RibbonStitch', '<RecipeRow', '<OrderDisclosure'],
  'OrdersScreen.tsx': ['<GoldDrawing', '<PaperSegments', '<OrderEmpty', '<AmountPanel', 'styles.shiftHours'],
  'OrderPayments.tsx': ['<PaymentRing', '<AmountPanel', '<OrderDisclosure'],
  'OrderOutcome.tsx': ['<GoldDrawing', '<OrderWrite', '<PaperSegments'],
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

function solidColorViolations(read: (file: string) => string): string[] {
  const kit = renderedKitSource('kit.tsx', read('kit.tsx'),
    ['Screen', 'BackBar', 'Tap', 'Title', 'Heading', 'Body', 'Button', 'Field', 'Toggle', 'Notice', 'NoticeMotion', 'BUTTON_COLORS', 'NOTICE_TONES', 'webThumb']);
  const ribbon = renderedKitSource('OrderKit.tsx', read('OrderKit.tsx'), ['BowRule', 'GoldRibbon', 'GoldDrawing', 'useTrace']);
  const fragments: Record<string, string> = { 'theme.ts': read('theme.ts'), 'kit.tsx': kit, 'OrderKit.tsx': ribbon };
  return Object.keys(fragments).filter((file) => alphaColor.test(fragments[file] ?? ''));
}

function withMutatedCopy(file: string, before: string, after: string, check: (read: (name: string) => string) => void) {
  const folder = mkdtempSync(join(tmpdir(), 'maca-visual-'));
  const target = join(folder, file);
  copyFileSync(join(__dirname, file), target);
  try {
    const original = readFileSync(target, 'utf8');
    expect(original).toContain(before);
    writeFileSync(target, original.replace(before, after));
    check((name) => name === file ? readFileSync(target, 'utf8') : source(name));
  } finally {
    unlinkSync(target);
    rmdirSync(folder);
  }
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

describe('contrato visual', () => {
  it.each(reorganizedScreens)('%s conserva el contrato visual de la reorganización', (file) => {
    const screen = source(file);
    expect(reorganizedViolations(screen)).toEqual([]);
    if (!['CatalogMenu.tsx', 'PriceEditor.tsx', 'SettingsScreen.tsx'].includes(file)) {
      expect(screen.match(/<(?:BowRule|GoldRibbon|GoldDrawing)\b|variant="gold"/g)).toHaveLength(1);
    }
    expect(screen).not.toMatch(/<Field\s+(?!plain\b)/);
  });

  function addPriceHasBackground(text: string): boolean {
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
    const hasBackground = (node: ts.Node): boolean => {
      if (ts.isPropertyAccessExpression(node)) {
        const value = declared.get(node.getText(file));
        return !!value && hasBackground(value);
      }
      if (ts.isPropertyAssignment(node) && node.name.getText(file).replace(/['"]/g, '') === 'backgroundColor') {
        return !/^(?:['"]transparent['"]|undefined)$/.test(node.initializer.getText(file));
      }
      return ts.forEachChild(node, hasBackground) ?? false;
    };
    const visit = (node: ts.Node): boolean => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
        if (attrs.some((attr) => ['label', 'accessibilityLabel'].includes(attr.name.getText(file))
          && attr.initializer && ts.isStringLiteral(attr.initializer) && attr.initializer.text === 'Agregar precio')) {
          return attrs.some((attr) => attr.name.getText(file) === 'style' && hasBackground(attr));
        }
      }
      return ts.forEachChild(node, visit) ?? false;
    };
    return visit(file);
  }

  function pricingViolations(text: string): string[] {
    const violations = reorganizedViolations(text);
    const gold = text.match(/<(?:BowRule|GoldRibbon|GoldDrawing)\b|variant="gold"|\bcolor\.(?:gold|goldText|softGold)\b|\btype\.price\b|#(?:C9A227|755B00|FBF2D3)\b/gi) ?? [];
    if (gold.length > 1) violations.push('más de un acento dorado');
    const dividers = text.match(/styles\.divider\b/g) ?? [];
    const guarded = text.match(/index > 0 && rows\.length >= 4 && styles\.divider\b/g) ?? [];
    if (dividers.length !== guarded.length) {
      violations.push('divisor fuera de la lista');
    }
    if (/<(?:Card|Modal)\b|backgroundColor:\s*(?:color\.paper|['"](?:white|#fff(?:fff)?)['"])/i.test(text)) violations.push('superficie de papel u hoja');
    if (/\b(?:Toca|Se usará en)\b/.test(text)) violations.push('texto de ayuda');
    if (/<Button\b[^>]*label="Agregar precio"/s.test(text) || addPriceHasBackground(text)) violations.push('alta con relleno');
    if (/\b(?:editable|factor|name):\s*\{[^}]*\bborder(?:Width|Color)\s*:/.test(text)) violations.push('borde en campo');
    return violations;
  }

  function pricingSource(read: (file: string) => string) {
    return read('SettingsScreen.tsx') + '\n' + read('PriceEditor.tsx');
  }

  it('Precios conserva la superficie plana y un acento dorado', () => {
    const screen = pricingSource(source);
    expect(pricingViolations(screen)).toEqual([]);
    expect(screen.match(/\bcolor\.(?:gold|goldText|softGold)\b/g)).toHaveLength(1);
  });

  it.each([
    ['color no sólido', 'backgroundColor: color.cream', "backgroundColor: '#2E4A635C'"],
    ['divisor fuera de la lista', 'index > 0 && rows.length', 'rows.length'],
    ['más de un acento dorado', 'borderTopColor: color.line', 'borderTopColor: color.goldText'],
    ['más de un acento dorado', 'borderTopColor: color.line', "borderTopColor: '#C9A227'"],
    ['superficie de papel u hoja', '<View style={styles.formula}>', '<Card style={styles.formula}>'],
    ['superficie de papel u hoja', "photo: { width:", 'photo: { backgroundColor: color.paper, width:'],
    ['etiqueta sobre el título', '<Title>Precios y descuentos', '<Eyebrow>Favoritos</Eyebrow><Title>Precios y descuentos'],
    ['texto de ayuda', 'te cuesta</Text>', 'Toca el factor</Text>'],
    ['superficie de papel u hoja', '<PriceEditor name={name}', '<Modal /><PriceEditor name={name}'],
    ['alta con relleno', 'plus: { minHeight:', 'plus: { backgroundColor: color.ink, minHeight:'],
    ['alta con relleno', 'style={styles.plus}', 'style={[styles.plus, { backgroundColor: color.ink }]}'],
  ])('detecta %s en una mutación de Precios', (rule, before, after) => {
    withMutatedCopy('SettingsScreen.tsx', before, after,
      (read) => expect(pricingViolations(pricingSource(read))).toContain(rule));
  });

  it.each([
    ['borde en campo', 'editable: { padding:', 'editable: { borderWidth: 1, padding:'],
    ['superficie de papel u hoja', 'row: { paddingVertical:', 'row: { backgroundColor: color.paper, paddingVertical:'],
  ])('detecta %s en las filas inline', (rule, before, after) => {
    withMutatedCopy('PriceEditor.tsx', before, after,
      (read) => expect(pricingViolations(pricingSource(read))).toContain(rule));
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
    expect(inputs).toContain('textDecorationColor: color.priceEditable');
    expect(inputs.match(/placeholderTextColor=\{color.pricePlaceholder\}/g)).toHaveLength(2);
    expect(inputs).toContain('minHeight: TARGET');
    for (const token of [color.priceEditable, color.pricePlaceholder, color.goldText]) {
      expect(contrast(token, color.cream)).toBeGreaterThanOrEqual(3);
    }
    withMutatedCopy('theme.ts', color.priceEditable, '#C3C7C8', (read) => {
      const weak = /priceEditable: '(#[0-9A-F]{6})'/.exec(read('theme.ts'))?.[1];
      expect(weak && contrast(weak, color.cream)).toBeLessThan(3);
    });
  });

  it('la pista apagada contrasta al menos 3 a 1 con la crema y el pulgar de papel', () => {
    expect(source('kit.tsx')).toMatch(/trackColor=\{\{ true: color.blue, false: color.switchOff \}\} thumbColor=\{color.paper\}/);
    expect(contrast(color.switchOff, color.cream)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.switchOff, color.paper)).toBeGreaterThanOrEqual(3);
  });

  it.each(['QuoteFlow.tsx', 'RamoScreen.tsx'])('%s arma la receta con RecipeRow y la tarjeta compartida', (file) => {
    const text = source(file);
    expect(text).toContain('<RecipeRow');
    expect(text).toContain('style={kit.recipeCard}');
    // Every stepper sits inside a recipe row, never stacked under the name with its own buttons below.
    expect(text.match(/<Stepper/g)?.length).toBe(text.match(/stepper=\{<Stepper/g)?.length);
    expect(text).not.toMatch(/<Row>\s*<Button compact variant="quiet" label="Cambiar por…"/);
  });

  it('la cotización muestra el precio final en el panel crema-dorado, con la serif, y no en un campo de formulario', () => {
    const text = source('QuoteFlow.tsx');
    expect(text).toContain('<FinalPrice');
    expect(text).not.toMatch(/<Field label="Lo que vas a cobrar"/);
    expect(styleOf('QuoteFlow.tsx', 'price')).toContain('color.softGold');
    expect(styleOf('QuoteFlow.tsx', 'priceInput')).toContain('fontAssets.serif');
  });

  it.each(['CatalogScreen.tsx', 'QuoteLists.tsx'])('%s pone los ramos en BouquetGrid, en columnas parejas', (file) => {
    const text = source(file);
    expect(text).toContain('<BouquetGrid>');
    expect(text).not.toMatch(/<View style=\{styles\.grid\}>\s*\{ramos\.map/);
  });

  it('la tarjeta de ramo llena su columna en lugar de fijar un ancho', () => {
    expect(styleOf('CatalogScreen.tsx', 'card')).not.toMatch(/\b(width|maxWidth|flexGrow)\s*:/);
  });

  it('el − y el + conservan 48 de área tocable con un círculo ligero adentro', () => {
    expect(styleOf('kit.tsx', 'stepHit')).toMatch(/width: TARGET, height: TARGET/);
    expect(styleOf('kit.tsx', 'stepButton')).toMatch(/width: 36, height: 36/);
  });

  it('la barra conserva cinco pestañas y el puente abre la conversión', () => {
    const root = source('../shell/Root.tsx');
    const tabs = root.split('const TABS:')[1]?.split('];')[0] ?? '';
    expect(Array.from(tabs.matchAll(/label: '([^']+)'/g), (match) => match[1])).toEqual(['Cotizar', 'Pedidos', 'Clientes', 'Catálogo', 'Ajustes']);
    expect(source('QuoteShareScreen.tsx')).toContain('label="Convertir en pedido"');
  });

  it('el asistente usa el precio compartido de la tarjeta y conserva el área tocable', () => {
    expect(source('OrderWizard.tsx')).toContain('<AmountPanel');
    expect(source('OrderWizard.tsx')).not.toMatch(/<Field label="Total del pedido"/);
    expect(styleOf('kit.tsx', 'amountPanel')).toContain('color.softGold');
    expect(source('kit.tsx')).toContain('<Text style={type.bigPrice}>{amount}</Text>');
    expect(styleOf('kit.tsx', 'input')).toContain('textInputTarget');
  });

  it('el historial usa tarjetas de papel con foto, nombre editorial, precio y un solo menú', () => {
    const history = source('QuoteLists.tsx').split('export function QuoteHistoryScreen')[1] ?? '';
    expect(hasHistoryContract(history)).toBe(true);
    expect(hasHistoryContract(history.replaceAll('<AmountPanel', '<Field'))).toBe(false);
    expect(hasHistoryContract(history + '<Chips options={HISTORY_FILTERS} />')).toBe(false);
    expect(source('HomeScreen.tsx')).toContain('label="Tus cotizaciones"');
  });

  it.each(['OrderWizard.tsx', 'OrdersScreen.tsx', 'OrderPayments.tsx', 'OrderReceiptScreen.tsx'])('%s usa el panel compartido para los importes', (file) => {
    const screen = source(file);
    expect(screen).toContain('<AmountPanel');
    expect(screen).not.toMatch(/<Field label="(?:Total(?: del pedido)?|Saldo|Pagado de más)"/);
  });

  it('la receta del pedido comparte sus filas con la cotización', () => {
    expect(source('OrderDetail.tsx')).toContain('style={kit.recipeCard}');
    expect(source('OrderDetail.tsx')).toContain('<RecipeRow');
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

  it('los protagonistas numéricos conservan la serif y el dibujo queda estático con movimiento reducido', () => {
    for (const [file, style] of [['OrderKit.tsx', 'folio'], ['OrderKit.tsx', 'amountInput'], ['OrderKit.tsx', 'ringValue'], ['OrdersScreen.tsx', 'day'], ['OrdersScreen.tsx', 'shiftHours']]) {
      expect(styleOf(file!, style!)).toContain('fontAssets.serif');
    }
    expect(source('theme.ts')).toMatch(/bigPrice:\s*\{\s*fontFamily: fontAssets.serif/);
    expect(source('OrderKit.tsx')).toContain('reduced ? value : withTiming');
    expect(source('OrderKit.tsx')).toContain('cancelAnimation(completion)');
  });
});
