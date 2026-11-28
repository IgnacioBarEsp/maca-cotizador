// Visual contract of the MACA screens (docs/residencia/ux/07-contrato-visual.md). The card the client receives is the
// reference: paper, the serif for names and amounts, the cream-gold panel for the price. These checks fail when a
// screen rebuilds a recipe, a price or a bouquet list from generic pieces instead of the shared ones.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');
const styleOf = (file: string, name: string) => new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(source(file))?.[1] ?? '';

describe('contrato visual', () => {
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
});
