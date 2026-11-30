// Visual contract of the MACA screens (docs/residencia/ux/07-contrato-visual.md). The card the client receives is the
// reference: paper, the serif for names and amounts, the cream-gold panel for the price. These checks fail when a
// screen rebuilds a recipe, a price or a bouquet list from generic pieces instead of the shared ones.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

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
];
const reorganizedRules = [
  ['mayúsculas', /\btextTransform\s*:\s*['"`]uppercase['"`]/],
  ['etiqueta sobre el título', /\btype\s*\.\s*(?:eyebrow|label)\b|<Eyebrow\b/],
  ['color no sólido', /\brgba\s*\(/i],
  ['interletrado negativo', /\bletterSpacing\s*:\s*-\s*(?:\d|\.\d)/],
  ['título con punto', /<(Title|Heading)\b[^>]*>\s*(?:[^<{}]*\.|\{\s*['"`][^<{}]*\.\s*['"`]\s*\})\s*<\/\1>|\btitle\s*=\s*['"][^'"]*\.\s*['"]/],
  ['píldora', /<(?:Chips|Tag)\b|\bradius\.pill\b/],
  ['texto cortado', /\b(?:numberOfLines|ellipsizeMode)\s*=/],
] as const;

function reorganizedViolations(text: string): string[] {
  return reorganizedRules.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}

function usesOriginalOrderPieces(text: string, expected: string[]) {
  return expected.every((part) => text.includes(part))
    && !/<(?:Chips|Field|Icon|Empty)\b|\b(?:iconCircle|iconBubble)\b/.test(text);
}

describe('contrato visual', () => {
  it.each(reorganizedScreens)('%s conserva el contrato visual de la reorganización', (file) => {
    expect(reorganizedViolations(source(file))).toEqual([]);
  });

  it.each([
    ['mayúsculas', "textTransform: 'uppercase'"],
    ['etiqueta sobre el título', '<Text style={type.eyebrow}>Ayuda</Text>'],
    ['etiqueta sobre el título', '<Text style={type.label}>Ayuda</Text>'],
    ['color no sólido', "color: 'rgba(46,74,99,0.6)'"],
    ['interletrado negativo', 'letterSpacing: -0.5'],
    ['título con punto', '<Title size="title">Preferencias.</Title>'],
    ['título con punto', '<Heading>{"Ayuda."}</Heading>'],
    ['píldora', '<Tag tone="gold">Aviso</Tag>'],
    ['texto cortado', '<Text numberOfLines={1}>Texto largo</Text>'],
  ])('la prueba detecta %s en una pantalla válida con la regla rota', (rule, broken) => {
    expect(reorganizedViolations(source('AjustesScreen.tsx') + '\n' + broken)).toEqual([rule]);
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
