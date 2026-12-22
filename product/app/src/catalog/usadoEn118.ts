// «Ramos que lo usan» (#657): lectura pura sobre el catálogo real; nunca expone costos ni ramos inactivos.
import type { Model, RecipeLine } from '../../../shared/src/domain/catalog';

export type RamoUsadoEn118 = {
  id: string;
  name: string;
};

function lineasUsan118(lines: readonly RecipeLine[] | undefined, materialId: string): boolean {
  return (lines ?? []).some((line) => line.materialId === materialId);
}

/**
 * Ramos activos que usan el insumo en su receta base o en la receta propia de un tamaño.
 * Un tamaño sin receta propia hereda la base (ya comprobada); una alternativa no cuenta como uso propio.
 */
export function ramosQueUsan118(models: readonly Model[], materialId: string): RamoUsadoEn118[] {
  if (typeof materialId !== 'string' || materialId.trim() === '') return [];
  return models
    .filter((model) => model.active === true
      && (lineasUsan118(model.recipe, materialId)
        || model.variants.some((variant) => lineasUsan118(variant.recipe117, materialId))))
    .map((model) => ({ id: model.id, name: model.name }));
}
