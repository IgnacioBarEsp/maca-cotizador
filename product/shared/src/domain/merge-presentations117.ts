// Plan puro para unir dos fichas de material (#613). No escribe catálogo, saldos, pedidos ni historia.
// La ficha destino sobrevive con su compra base y decoración; la compra base real del origen y sus
// presentaciones previas se copian como presentaciones de destino, y solo se reescriben las referencias
// de recetas de catálogo y de variantes/tamaños. Los IDs nuevos se derivan de los IDs de origen, sin hash.

import type { Material, MaterialColor, Model, RecipeLine, Variant } from './catalog';
import { JSON_FIELD_MAX_BYTES, LIST_MAX_ITEMS, SHORT_TEXT_MAX } from './dictionary';
import {
  isPendingPresentation,
  isValidPresentation,
  MAX_UNITS_PER_PACKAGE,
  RECIPE_UNITS,
  seasonPriceForUnits,
  seasonPriceForUnitsResult,
  type MaterialPresentation,
} from './material-presentations';

export type MergeDiagnosticCode =
  | 'invalid_id'
  | 'same_material'
  | 'invalid_kind'
  | 'kind_mismatch'
  | 'invalid_factor'
  | 'factor_mismatch'
  | 'invalid_base_purchase'
  | 'invalid_season'
  | 'season_not_representable'
  | 'invalid_color_id'
  | 'duplicate_color_id'
  | 'invalid_presentation_id'
  | 'duplicate_presentation_id'
  | 'invalid_presentation'
  | 'missing_color'
  | 'ambiguous_color'
  | 'missing_presentation'
  | 'ambiguous_alternative'
  | 'alternative_not_equivalent'
  | 'active_mismatch'
  | 'too_many_colors'
  | 'colors_json_too_large'
  | 'too_many_presentations'
  | 'presentations_json_too_large'
  | 'recipe_json_too_large'
  | 'variants_json_too_large';

export interface MergeDiagnostic {
  code: MergeDiagnosticCode;
  message: string;
  materialId?: string;
  presentationId?: string;
  colorId?: string;
  field?: string;
  modelId?: string;
  variantId?: string;
  lineIndex?: number;
}

export interface MergeOriginReference {
  materialId: string;
  presentationId?: string;
  colorId?: string;
}

export interface MergeOriginMapping {
  from: MergeOriginReference;
  to: MergeOriginReference;
}

export interface RewrittenRecipeLine {
  modelId: string;
  variantId?: string;
  lineIndex: number;
  before: RecipeLine;
  after: RecipeLine;
}

export interface MaterialMergePlan {
  sourceMaterialId: string;
  targetMaterialId: string;
  /** Ficha destino resultante; la ficha origen desaparece al aplicar el plan. */
  target: Material;
  /** Catálogo con las referencias reescritas; el resto de modelos y líneas queda igual. */
  models: Model[];
  /** Mapeo de cada compra/color de origen a su destino inequívoco. */
  originMap: MergeOriginMapping[];
  /** Evidencia mínima de cada línea reescrita para previsualizar. */
  rewrittenLines: RewrittenRecipeLine[];
  /** Copia exacta de la entrada para revertir después. */
  before: {
    source: Material;
    target: Material;
    models: Model[];
  };
  /** Resultado a aplicar, equivalente a target/models. */
  after: {
    target: Material;
    models: Model[];
  };
}

export interface MaterialMergeInput {
  source: Material;
  target: Material;
  models: readonly Model[];
}

export type MaterialMergeResult =
  | { ok: true; plan: MaterialMergePlan }
  | { ok: false; diagnostics: MergeDiagnostic[] };

/**
 * Resuelve una referencia de origen que combina compra (implícita o presentación) y color contra
 * `originMap`, componiendo la entrada de compra con la entrada de color. El planner guarda ambas
 * por separado; #609 usa este helper al aplicar el plan a líneas guardadas con compra+color.
 */
export function resolveOriginReference(
  originMap: readonly MergeOriginMapping[],
  from: MergeOriginReference,
): MergeOriginReference | null {
  const purchase = originMap.find((mapping) => {
    if (mapping.from.materialId !== from.materialId) return false;
    if (from.presentationId != null) return mapping.from.presentationId === from.presentationId;
    return mapping.from.presentationId == null && mapping.from.colorId == null;
  });
  if (!purchase) return null;
  if (purchase.from.colorId != null) {
    if (from.colorId != null && from.colorId !== purchase.from.colorId) return null;
    return { ...purchase.to };
  }
  if (from.colorId == null) return { ...purchase.to };
  const color = originMap.find((mapping) =>
    mapping.from.materialId === from.materialId
    && mapping.from.presentationId == null
    && mapping.from.colorId === from.colorId
    && mapping.to.materialId === purchase.to.materialId
    && mapping.to.colorId != null);
  const mappedColorId = color?.to.colorId;
  if (mappedColorId == null) return null;
  return {
    materialId: purchase.to.materialId,
    ...(purchase.to.presentationId == null ? {} : { presentationId: purchase.to.presentationId }),
    colorId: mappedColorId,
  };
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const ID_MAX_LENGTH = 64;
const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

function isValidCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isValidLocalDate(value: unknown): value is string {
  if (typeof value !== 'string' || !LOCAL_DATE_PATTERN.test(value)) return false;
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.toISOString().slice(0, 10) === value;
}

/** Reserva un ID válido y único: primero el preferido, luego sufijos numéricos deterministas. */
function allocateId(preferred: string, used: Set<string>): string {
  const normalized = preferred.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, ID_MAX_LENGTH);
  const safePreferred = normalized.length > 0 ? normalized : 'id';
  const direct = safePreferred;
  if (!used.has(direct)) {
    used.add(direct);
    return direct;
  }
  for (let suffix = 2; ; suffix += 1) {
    const tail = `-${suffix}`;
    const candidate = `${safePreferred.slice(0, ID_MAX_LENGTH - tail.length)}${tail}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
}

function clonePresentation(presentation: MaterialPresentation): MaterialPresentation {
  return { ...presentation };
}

function cloneColor(color: MaterialColor): MaterialColor {
  return { ...color };
}

function cloneLine(line: RecipeLine): RecipeLine {
  return { ...line, alternatives: [...line.alternatives] };
}

function cloneVariant(variant: Variant): Variant {
  const copy: Variant = { ...variant };
  if (variant.recipe117 !== undefined) copy.recipe117 = variant.recipe117.map(cloneLine);
  return copy;
}

function cloneModel(model: Model): Model {
  return {
    ...model,
    recipe: model.recipe.map(cloneLine),
    variants: model.variants.map(cloneVariant),
  };
}

function cloneMaterial(material: Material): Material {
  const copy: Material = {
    ...material,
    synonyms: [...material.synonyms],
  };
  if (material.presentations !== undefined) copy.presentations = material.presentations.map(clonePresentation);
  if (material.colors !== undefined) copy.colors = material.colors.map(cloneColor);
  return copy;
}

function presentationIssue(presentation: MaterialPresentation): string | null {
  if (!isValidId(presentation.id)) return 'id';
  if (typeof presentation.label !== 'string' || presentation.label.trim().length === 0 || presentation.label.length > SHORT_TEXT_MAX) {
    return 'label';
  }
  if (
    !Number.isInteger(presentation.unitsPerPackage)
    || presentation.unitsPerPackage < 1
    || presentation.unitsPerPackage > MAX_UNITS_PER_PACKAGE
  ) {
    return 'unitsPerPackage';
  }
  if (presentation.recipeUnit !== undefined && !(RECIPE_UNITS as readonly string[]).includes(presentation.recipeUnit)) {
    return 'recipeUnit';
  }
  if (
    presentation.size !== undefined
    && (typeof presentation.size !== 'string' || presentation.size.trim().length === 0 || presentation.size.length > SHORT_TEXT_MAX)
  ) {
    return 'size';
  }
  if (presentation.colorId !== undefined && !isValidId(presentation.colorId)) return 'colorId';
  if (typeof presentation.active !== 'boolean') return 'active';
  if (isPendingPresentation(presentation)) {
    return presentation.seasonPriceCents == null ? null : 'seasonPriceCents';
  }
  if (!isValidPresentation(presentation)) {
    return presentation.seasonPriceCents != null && !isValidCents(presentation.seasonPriceCents)
      ? 'seasonPriceCents'
      : 'packagePriceCents';
  }
  return null;
}

function baseIssue(material: Material): string | null {
  if (typeof material.name !== 'string' || material.name.trim().length === 0 || material.name.length > SHORT_TEXT_MAX) {
    return 'name';
  }
  if (
    !Number.isInteger(material.unitsPerPackage)
    || material.unitsPerPackage < 1
    || material.unitsPerPackage > MAX_UNITS_PER_PACKAGE
  ) {
    return 'unitsPerPackage';
  }
  if (!isValidCents(material.packagePriceCents)) return 'packagePriceCents';
  if (material.seasonPriceCents != null && !isValidCents(material.seasonPriceCents)) return 'seasonPriceCents';
  if (!(RECIPE_UNITS as readonly string[]).includes(material.recipeUnit)) return 'recipeUnit';
  if (typeof material.active !== 'boolean') return 'active';
  if (!isValidPresentation({
    unitsPerPackage: material.unitsPerPackage,
    packagePriceCents: material.packagePriceCents,
    seasonPriceCents: material.seasonPriceCents,
    recipeUnit: material.recipeUnit,
  })) {
    return 'presentation';
  }
  return null;
}

/** Diferencias observables de la compra base que una alternativa (solo materialId) hereda al sustituirse. */
function alternativeBaseDifferences(source: Material, target: Material): string[] {
  const differences: string[] = [];
  if (source.recipeUnit !== target.recipeUnit) {
    differences.push(`unidad (${source.recipeUnit} → ${target.recipeUnit})`);
  }
  if (source.packagePriceCents !== target.packagePriceCents) {
    differences.push(`costo (${source.packagePriceCents} → ${target.packagePriceCents})`);
  }
  if (source.unitsPerPackage !== target.unitsPerPackage) {
    differences.push(`cantidad (${source.unitsPerPackage} → ${target.unitsPerPackage})`);
  }
  const sourceSeasonPrice = source.seasonPriceCents ?? null;
  const targetSeasonPrice = target.seasonPriceCents ?? null;
  const sourceSeasonUntil = source.seasonUntil117 ?? null;
  const targetSeasonUntil = target.seasonUntil117 ?? null;
  const sourceSeasonClock = (source as Material & { seasonActive117?: boolean }).seasonActive117;
  const targetSeasonClock = (target as Material & { seasonActive117?: boolean }).seasonActive117;
  if (
    sourceSeasonPrice !== targetSeasonPrice
    || sourceSeasonUntil !== targetSeasonUntil
    || sourceSeasonClock !== targetSeasonClock
  ) {
    differences.push(
      `temporada (precio ${String(sourceSeasonPrice)} vs ${String(targetSeasonPrice)}, fecha ${String(sourceSeasonUntil)} vs ${String(targetSeasonUntil)}, reloj ${String(sourceSeasonClock)} vs ${String(targetSeasonClock)})`,
    );
  }
  if (source.active !== target.active) {
    differences.push(`disponibilidad (${source.active ? 'activo' : 'inactivo'} → ${target.active ? 'activo' : 'inactivo'})`);
  }
  return differences;
}

/** Valida que las referencias que se van a conservar o reescribir en recetas sean IDs válidos. */
function validateRecipeLineIds(
  line: RecipeLine,
  scope: RewriteScope,
  diagnostics: MergeDiagnostic[],
): void {
  if (!isValidId(line.materialId)) {
    diagnostics.push({
      code: 'invalid_id',
      materialId: String(line.materialId),
      field: 'materialId',
      message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} usa un materialId inválido: ${String(line.materialId)}`,
      ...lineScope(scope),
    });
  }
  if (line.presentationId != null && !isValidId(line.presentationId)) {
    diagnostics.push({
      code: 'invalid_id',
      materialId: line.materialId,
      presentationId: String(line.presentationId),
      field: 'presentationId',
      message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} usa un presentationId inválido: ${String(line.presentationId)}`,
      ...lineScope(scope),
    });
  }
  if (line.colorId != null && !isValidId(line.colorId)) {
    diagnostics.push({
      code: 'invalid_id',
      materialId: line.materialId,
      colorId: String(line.colorId),
      field: 'colorId',
      message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} usa un colorId inválido: ${String(line.colorId)}`,
      ...lineScope(scope),
    });
  }
  line.alternatives.forEach((alternative, index) => {
    if (!isValidId(alternative)) {
      diagnostics.push({
        code: 'invalid_id',
        materialId: line.materialId,
        field: `alternatives[${index}]`,
        message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} usa una alternativa con id inválido: ${String(alternative)}`,
        ...lineScope(scope),
      });
    }
  });
}

function validateModelIds(models: readonly Model[], diagnostics: MergeDiagnostic[]): void {
  models.forEach((model, modelIndex) => {
    if (!isValidId(model.id)) {
      diagnostics.push({
        code: 'invalid_id',
        modelId: String(model.id),
        field: `models[${modelIndex}].id`,
        message: `El modelo ${modelIndex + 1} tiene un id inválido: ${String(model.id)}`,
      });
    }
    model.recipe.forEach((line, lineIndex) => {
      validateRecipeLineIds(line, { modelId: model.id, lineIndex }, diagnostics);
    });
    model.variants.forEach((variant, variantIndex) => {
      if (!isValidId(variant.id)) {
        diagnostics.push({
          code: 'invalid_id',
          modelId: model.id,
          variantId: String(variant.id),
          field: `models[${modelIndex}].variants[${variantIndex}].id`,
          message: `La variante ${variantIndex + 1} de ${model.id} tiene un id inválido: ${String(variant.id)}`,
        });
      }
      variant.recipe117?.forEach((line, lineIndex) => {
        validateRecipeLineIds(line, { modelId: model.id, variantId: variant.id, lineIndex }, diagnostics);
      });
    });
  });
}

function validateCatalogList(
  list: readonly unknown[],
  kind: 'colors' | 'presentations',
  materialId: string,
  diagnostics: MergeDiagnostic[],
): void {
  const maxItemsCode = kind === 'colors' ? 'too_many_colors' : 'too_many_presentations';
  const maxBytesCode = kind === 'colors' ? 'colors_json_too_large' : 'presentations_json_too_large';
  if (list.length > LIST_MAX_ITEMS) {
    diagnostics.push({
      code: maxItemsCode,
      materialId,
      field: kind,
      message: `La lista final de ${kind} de ${materialId} tendría ${list.length} elementos y el catálogo admite como máximo ${LIST_MAX_ITEMS}; quita elementos antes de unir`,
    });
  }
  const bytes = new TextEncoder().encode(JSON.stringify(list)).length;
  if (bytes > JSON_FIELD_MAX_BYTES) {
    diagnostics.push({
      code: maxBytesCode,
      materialId,
      field: kind,
      message: `El JSON final de ${kind} de ${materialId} ocupa ${bytes} bytes y supera el máximo de ${JSON_FIELD_MAX_BYTES} bytes (16 KB) del diccionario; acorta o quita elementos antes de unir`,
    });
  }
}

/**
 * Valida los campos JSON de receta y variantes después de reescribir referencias, con el mismo
 * límite de bytes del diccionario. #609: al aplicar el plan queda además la comprobación del
 * tamaño del registro completo (`RECORD_MAX_BYTES`) con `validateRecord`.
 */
function validateRewrittenModelFields(models: readonly Model[], diagnostics: MergeDiagnostic[]): void {
  for (const model of models) {
    const recipeBytes = new TextEncoder().encode(JSON.stringify(model.recipe)).length;
    if (recipeBytes > JSON_FIELD_MAX_BYTES) {
      diagnostics.push({
        code: 'recipe_json_too_large',
        modelId: model.id,
        field: 'recipe',
        message: `El JSON de recipe de ${model.id} tras reescribir referencias ocupa ${recipeBytes} bytes y supera el máximo de ${JSON_FIELD_MAX_BYTES} bytes (16 KB) del diccionario; acorta o simplifica la receta antes de unir`,
      });
    }
    const variantsBytes = new TextEncoder().encode(JSON.stringify(model.variants)).length;
    if (variantsBytes > JSON_FIELD_MAX_BYTES) {
      diagnostics.push({
        code: 'variants_json_too_large',
        modelId: model.id,
        field: 'variants',
        message: `El JSON de variants de ${model.id} tras reescribir referencias ocupa ${variantsBytes} bytes y supera el máximo de ${JSON_FIELD_MAX_BYTES} bytes (16 KB) del diccionario; acorta o simplifica las variantes antes de unir`,
      });
    }
  }
}

/**
 * El reloj de temporada propio del origen solo existe si tiene fecha; la compra raíz y las
 * presentaciones `base:true` lo usan. Una presentación `base:true` deriva su temporada de la raíz
 * con `seasonPriceForUnits`: su `seasonPriceCents` embebido es obsoleto y no decide este diagnóstico.
 */
function sourceBaseLockedToOwnDateSeason(source: Material): boolean {
  if (source.seasonUntil117 == null) return false;
  if (typeof source.seasonPriceCents === 'number') return true;
  return (source.presentations ?? []).some(
    (presentation) => presentation.base === true
      && seasonPriceForUnits(source.seasonPriceCents, source.unitsPerPackage, presentation.unitsPerPackage) !== null,
  );
}

/**
 * Una presentación `base:true` (#608) puede llamarse «Actual» y tener costo regular/unidad/paquete
 * distinto de la compra raíz o estar pendiente. Solo se puede colapsar con la compra raíz cuando
 * reproduce exactamente esa compra (precio regular, unidades, unidad efectiva y sin color forzado).
 */
function actualMirrorsRootPurchase(material: Material, presentation: MaterialPresentation): boolean {
  if (presentation.base !== true) return false;
  if (presentation.packagePriceCents === null) return false;
  if (presentation.packagePriceCents !== material.packagePriceCents) return false;
  if (presentation.unitsPerPackage !== material.unitsPerPackage) return false;
  if ((presentation.recipeUnit ?? material.recipeUnit) !== material.recipeUnit) return false;
  if (presentation.active !== material.active) return false;
  if (presentation.colorId != null) return false;
  return true;
}

/** Temporada efectiva que tendría una presentación `base:true` si se copia sin ese marcador. */
function effectiveSeasonForCopiedBase(source: Material, presentation: MaterialPresentation): number | null {
  if (presentation.packagePriceCents === null) return null;
  return seasonPriceForUnits(source.seasonPriceCents, source.unitsPerPackage, presentation.unitsPerPackage);
}

/** Una temporada de paquete derivada de una presentación `base:true` debe caber como entero seguro. */
function diagnoseUnrepresentableBaseSeasons(material: Material, diagnostics: MergeDiagnostic[]): void {
  if (baseIssue(material) !== null) return;
  for (const presentation of material.presentations ?? []) {
    if (presentation.base !== true) continue;
    if (presentationIssue(presentation) !== null) continue;
    if (presentation.packagePriceCents === null) continue;
    const derivedSeason = seasonPriceForUnitsResult(
      material.seasonPriceCents,
      material.unitsPerPackage,
      presentation.unitsPerPackage,
    );
    if (!derivedSeason.representable) {
      diagnostics.push({
        code: 'season_not_representable',
        materialId: material.id,
        presentationId: String(presentation.id),
        field: 'seasonPriceCents',
        message: `La temporada calculada para la presentación ${String(presentation.id)} de ${material.id} (${presentation.unitsPerPackage} unidades) supera el entero seguro de centavos y no se puede conservar como precio de temporada. No se cambió ningún precio: ajusta manualmente el precio de temporada o las unidades del paquete antes de unir.`,
      });
    }
  }
}

function validateColors(
  colors: readonly MaterialColor[] | undefined,
  materialId: string,
  diagnostics: MergeDiagnostic[],
): void {
  if (!colors) return;
  const seen = new Set<string>();
  colors.forEach((color, index) => {
    if (!isValidId(color.id)) {
      diagnostics.push({
        code: 'invalid_color_id',
        materialId,
        field: `colors[${index}].id`,
        message: `El color ${index + 1} de ${materialId} tiene un id inválido: ${String(color.id)}`,
      });
    } else if (seen.has(color.id)) {
      diagnostics.push({
        code: 'duplicate_color_id',
        materialId,
        colorId: color.id,
        field: 'colors',
        message: `El color ${color.id} está repetido en ${materialId}`,
      });
    } else {
      seen.add(color.id);
    }
  });
}

function validatePresentations(
  presentations: readonly MaterialPresentation[] | undefined,
  material: Material,
  diagnostics: MergeDiagnostic[],
): void {
  if (!presentations) return;
  const seen = new Set<string>();
  const colorIds = new Set((material.colors ?? []).map((color) => color.id));
  presentations.forEach((presentation, index) => {
    if (!isValidId(presentation.id)) {
      diagnostics.push({
        code: 'invalid_presentation_id',
        materialId: material.id,
        field: `presentations[${index}].id`,
        message: `La presentación ${index + 1} de ${material.id} tiene un id inválido: ${String(presentation.id)}`,
      });
    } else if (seen.has(presentation.id)) {
      diagnostics.push({
        code: 'duplicate_presentation_id',
        materialId: material.id,
        presentationId: presentation.id,
        field: 'presentations',
        message: `La presentación ${presentation.id} está repetida en ${material.id}`,
      });
    } else {
      seen.add(presentation.id);
    }
    const issue = presentationIssue(presentation);
    if (issue !== null) {
      diagnostics.push({
        code: issue === 'seasonPriceCents' ? 'invalid_season' : 'invalid_presentation',
        materialId: material.id,
        presentationId: String(presentation.id),
        field: issue,
        message: `La presentación ${String(presentation.id)} de ${material.id} no es válida: ${issue}`,
      });
    }
    if (
      presentation.colorId !== undefined
      && isValidId(presentation.colorId)
      && !colorIds.has(presentation.colorId)
    ) {
      diagnostics.push({
        code: 'missing_color',
        materialId: material.id,
        presentationId: String(presentation.id),
        colorId: presentation.colorId,
        field: 'colorId',
        message: `La presentación ${String(presentation.id)} de ${material.id} usa el color ${presentation.colorId}, que no existe en su ficha`,
      });
    }
  });
}

interface RewriteScope {
  modelId: string;
  variantId?: string;
  lineIndex: number;
}

interface RewriteState {
  diagnostics: MergeDiagnostic[];
  rewrittenLines: RewrittenRecipeLine[];
  sourceColorMap: Map<string, string>;
  targetColorIds: Set<string>;
  sourcePresentationMap: Map<string, string>;
  sourcePresentationById: Map<string, MaterialPresentation>;
  targetPresentationById: Map<string, MaterialPresentation>;
  sourceBasePresentationId: string;
  /** Ausente cuando el destino conserva su compra raíz implícita sin colapsarla con un Actual distinto. */
  targetBasePresentationId: string | undefined;
  alternativeBaseDifferences: string[];
}

function lineScope(scope: RewriteScope): Pick<MergeDiagnostic, 'modelId' | 'variantId' | 'lineIndex'> {
  return {
    modelId: scope.modelId,
    lineIndex: scope.lineIndex,
    ...(scope.variantId === undefined ? {} : { variantId: scope.variantId }),
  };
}

function rewriteRecipeLine(
  line: RecipeLine,
  state: RewriteState,
  source: Material,
  target: Material,
  scope: RewriteScope,
): RecipeLine {
  const isSource = line.materialId === source.id;
  const isTarget = line.materialId === target.id;
  const materialId = isSource ? target.id : line.materialId;
  let replacementPresentationId: string | undefined;
  let replacementColorId: string | undefined;

  if (isSource) {
    if (line.presentationId == null) {
      replacementPresentationId = state.sourceBasePresentationId;
    } else {
      const mappedPresentation = state.sourcePresentationMap.get(line.presentationId);
      if (mappedPresentation === undefined) {
        state.diagnostics.push({
          code: 'missing_presentation',
          materialId: source.id,
          presentationId: line.presentationId,
          field: 'presentationId',
          message: `La receta ${scope.modelId} usa la presentación ${line.presentationId} de ${source.id}, que no existe en la ficha origen`,
          ...lineScope(scope),
        });
        replacementPresentationId = line.presentationId;
      } else {
        replacementPresentationId = mappedPresentation;
        const sourcePresentation = state.sourcePresentationById.get(line.presentationId);
        if (sourcePresentation?.colorId != null && line.colorId !== sourcePresentation.colorId) {
          state.diagnostics.push({
            code: 'ambiguous_color',
            materialId: source.id,
            presentationId: line.presentationId,
            colorId: sourcePresentation.colorId,
            field: 'colorId',
            message: `La receta ${scope.modelId} usa la presentación ${line.presentationId} con color ${sourcePresentation.colorId} pero declara ${line.colorId ?? 'ningún color'}: no se puede conservar sin elegir un color`,
            ...lineScope(scope),
          });
        }
      }
    }
    if (line.colorId != null) {
      const mappedColor = state.sourceColorMap.get(line.colorId);
      if (mappedColor === undefined) {
        const targetHasColor = state.targetColorIds.has(line.colorId);
        state.diagnostics.push({
          code: targetHasColor ? 'ambiguous_color' : 'missing_color',
          materialId: source.id,
          ...(replacementPresentationId === undefined ? {} : { presentationId: replacementPresentationId }),
          colorId: line.colorId,
          field: 'colorId',
          message: targetHasColor
            ? `La receta ${scope.modelId} usa el color ${line.colorId}, que no existe en la ficha origen pero sí en la destino: no se puede elegir uno`
            : `La receta ${scope.modelId} usa el color ${line.colorId}, que no existe en la ficha origen ${source.id}`,
          ...lineScope(scope),
        });
      } else {
        replacementColorId = mappedColor;
      }
    }
  } else if (isTarget) {
    if (line.presentationId == null) {
      if (state.targetBasePresentationId !== undefined) {
        replacementPresentationId = state.targetBasePresentationId;
      }
    } else if (!state.targetPresentationById.has(line.presentationId)) {
      const sourceHasSameId = state.sourcePresentationById.has(line.presentationId);
      state.diagnostics.push({
        code: 'missing_presentation',
        materialId: target.id,
        presentationId: line.presentationId,
        field: 'presentationId',
        message: sourceHasSameId
          ? `La receta ${scope.modelId} usa en destino la presentación ${line.presentationId} de ${target.id}, que no existe en la ficha destino; aunque ${source.id} tenga una presentación con ese mismo id, unir no la reasigna en silencio: corrige la referencia de destino antes de unir`
          : `La receta ${scope.modelId} usa en destino la presentación ${line.presentationId} de ${target.id}, que no existe en la ficha destino`,
        ...lineScope(scope),
      });
    }
    if (line.colorId != null && !state.targetColorIds.has(line.colorId)) {
      const sourceHasColor = state.sourceColorMap.has(line.colorId);
      state.diagnostics.push({
        code: sourceHasColor ? 'ambiguous_color' : 'missing_color',
        materialId: target.id,
        colorId: line.colorId,
        field: 'colorId',
        message: sourceHasColor
          ? `La receta ${scope.modelId} usa en destino el color ${line.colorId}, ausente en la ficha destino y presente en la origen: no se puede elegir uno`
          : `La receta ${scope.modelId} usa en destino el color ${line.colorId}, que no existe en la ficha destino ${target.id}`,
        ...lineScope(scope),
      });
    }
  }

  const mappedAlternatives = line.alternatives.map((alternative) => alternative === source.id ? target.id : alternative);
  const includesSourceAlternative = line.alternatives.includes(source.id);
  const involvesSource = isSource || includesSourceAlternative;
  if (involvesSource) {
    const hasDuplicate = mappedAlternatives.some((alternative, index) => mappedAlternatives.indexOf(alternative) !== index);
    const isSelfAlternative = mappedAlternatives.includes(materialId);
    if (hasDuplicate || isSelfAlternative) {
      state.diagnostics.push({
        code: 'ambiguous_alternative',
        materialId: line.materialId,
        field: 'alternatives',
        message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} tiene alternativas [${line.alternatives.join(', ')}] que al unir ${source.id} en ${target.id} quedan ambiguas como [${mappedAlternatives.join(', ')}]`,
        ...lineScope(scope),
      });
    } else if (includesSourceAlternative && state.alternativeBaseDifferences.length > 0) {
      state.diagnostics.push({
        code: 'alternative_not_equivalent',
        materialId: source.id,
        field: 'alternatives',
        message: `La línea ${scope.lineIndex + 1} de ${scope.modelId} usa ${source.id} como alternativa, pero su compra base no equivale a la de ${target.id}: ${state.alternativeBaseDifferences.join('; ')}. Reemplazarla por ${target.id} cambiaría la unidad, el costo, la cantidad, la temporada o la disponibilidad de la alternativa. Iguala la compra base de ambas fichas o quita ${source.id} de alternatives antes de unir`,
        ...lineScope(scope),
      });
    }
  }

  const next: RecipeLine = { ...line, materialId, alternatives: mappedAlternatives };
  if (replacementPresentationId !== undefined) next.presentationId = replacementPresentationId;
  if (replacementColorId !== undefined) next.colorId = replacementColorId;

  const changed = next.materialId !== line.materialId
    || (next.presentationId ?? null) !== (line.presentationId ?? null)
    || (next.colorId ?? null) !== (line.colorId ?? null)
    || next.alternatives.length !== line.alternatives.length
    || next.alternatives.some((alternative, index) => alternative !== line.alternatives[index]);
  if (changed) {
    state.rewrittenLines.push({
      modelId: scope.modelId,
      ...(scope.variantId === undefined ? {} : { variantId: scope.variantId }),
      lineIndex: scope.lineIndex,
      before: cloneLine(line),
      after: cloneLine(next),
    });
  }
  return next;
}

export function planMaterialMerge(input: MaterialMergeInput): MaterialMergeResult {
  const { source, target, models } = input;
  const diagnostics: MergeDiagnostic[] = [];

  if (!isValidId(source.id)) {
    diagnostics.push({
      code: 'invalid_id',
      materialId: String(source.id),
      field: 'id',
      message: `El id de la ficha origen no es válido: ${String(source.id)}`,
    });
  }
  if (!isValidId(target.id)) {
    diagnostics.push({
      code: 'invalid_id',
      materialId: String(target.id),
      field: 'id',
      message: `El id de la ficha destino no es válido: ${String(target.id)}`,
    });
  }
  if (source.id === target.id) {
    diagnostics.push({
      code: 'same_material',
      materialId: source.id,
      field: 'id',
      message: `Origen y destino son la misma ficha: ${source.id}`,
    });
  }

  const sourceKindValid = typeof source.kind === 'string' && source.kind.trim().length > 0;
  const targetKindValid = typeof target.kind === 'string' && target.kind.trim().length > 0;
  if (!sourceKindValid) {
    diagnostics.push({
      code: 'invalid_kind',
      materialId: source.id,
      field: 'kind',
      message: `La ficha origen ${source.id} no tiene un tipo válido`,
    });
  }
  if (!targetKindValid) {
    diagnostics.push({
      code: 'invalid_kind',
      materialId: target.id,
      field: 'kind',
      message: `La ficha destino ${target.id} no tiene un tipo válido`,
    });
  }
  if (sourceKindValid && targetKindValid && source.kind !== target.kind) {
    diagnostics.push({
      code: 'kind_mismatch',
      materialId: source.id,
      field: 'kind',
      message: `No se pueden unir fichas de tipo distinto: ${source.kind} y ${target.kind}`,
    });
  }

  if (typeof source.applyFactor !== 'boolean' || typeof target.applyFactor !== 'boolean') {
    diagnostics.push({
      code: 'invalid_factor',
      materialId: source.id,
      field: 'applyFactor',
      message: `El factor de origen o destino no es booleano en ${source.id} → ${target.id}`,
    });
  } else if (source.applyFactor !== target.applyFactor) {
    diagnostics.push({
      code: 'factor_mismatch',
      materialId: source.id,
      field: 'applyFactor',
      message: `No se pueden unir fichas con factor distinto: ${String(source.applyFactor)} y ${String(target.applyFactor)}`,
    });
  }

  if (typeof source.active === 'boolean' && typeof target.active === 'boolean' && source.active !== target.active) {
    diagnostics.push({
      code: 'active_mismatch',
      materialId: source.id,
      field: 'active',
      message: `No se pueden unir ${source.id} (${source.active ? 'activo' : 'inactivo'}) con ${target.id} (${target.active ? 'activo' : 'inactivo'}): el estado activo diferente cambiaría la disponibilidad del material y de sus compras. Iguala el estado activo de ambas fichas antes de unir`,
    });
  }

  const sourceBaseIssue = baseIssue(source);
  if (sourceBaseIssue !== null) {
    diagnostics.push({
      code: sourceBaseIssue === 'seasonPriceCents' ? 'invalid_season' : 'invalid_base_purchase',
      materialId: source.id,
      field: sourceBaseIssue,
      message: sourceBaseIssue === 'seasonPriceCents'
        ? `El precio de temporada de la compra base de ${source.id} no es representable como presentación`
        : `La compra base de ${source.id} no se puede convertir en presentación: ${sourceBaseIssue}`,
    });
  }
  if (target.seasonPriceCents != null && !isValidCents(target.seasonPriceCents)) {
    diagnostics.push({
      code: 'invalid_season',
      materialId: target.id,
      field: 'seasonPriceCents',
      message: `El precio de temporada de la ficha destino ${target.id} no es válido`,
    });
  }
  const targetBaseIssue = baseIssue(target);
  if (targetBaseIssue !== null && targetBaseIssue !== 'seasonPriceCents') {
    diagnostics.push({
      code: 'invalid_base_purchase',
      materialId: target.id,
      field: targetBaseIssue,
      message: `La compra base de ${target.id} no se puede materializar como presentación: ${targetBaseIssue}`,
    });
  }

  const sourceDateValid = source.seasonUntil117 == null || isValidLocalDate(source.seasonUntil117);
  const targetDateValid = target.seasonUntil117 == null || isValidLocalDate(target.seasonUntil117);
  if (!sourceDateValid) {
    diagnostics.push({
      code: 'invalid_season',
      materialId: source.id,
      field: 'seasonUntil117',
      message: `La fecha de temporada de la ficha origen ${source.id} no es válida: ${String(source.seasonUntil117)}`,
    });
  }
  if (!targetDateValid) {
    diagnostics.push({
      code: 'invalid_season',
      materialId: target.id,
      field: 'seasonUntil117',
      message: `La fecha de temporada de la ficha destino ${target.id} no es válida: ${String(target.seasonUntil117)}`,
    });
  }
  if (sourceDateValid && targetDateValid && sourceBaseLockedToOwnDateSeason(source)) {
    diagnostics.push({
      code: 'season_not_representable',
      materialId: source.id,
      field: 'seasonUntil117',
      message: `El origen ${source.id} usa temporada por su fecha (${String(source.seasonUntil117)}), pero la presentación copiada usaría la bandera global de purchaseFor en vez de ese reloj de fecha, aunque las fechas coincidan. Tampoco se puede duplicar el marcador base:true en el destino para conservar ese reloj. No se cambió ningún precio: ajusta manualmente el precio o la fecha de temporada del origen antes de unir (por ejemplo, quítale la temporada o iguala el criterio de precio).`,
    });
  }

  validateColors(source.colors, source.id, diagnostics);
  validateColors(target.colors, target.id, diagnostics);
  validatePresentations(source.presentations, source, diagnostics);
  validatePresentations(target.presentations, target, diagnostics);
  diagnoseUnrepresentableBaseSeasons(source, diagnostics);
  diagnoseUnrepresentableBaseSeasons(target, diagnostics);
  validateModelIds(models, diagnostics);

  if (diagnostics.length > 0) return { ok: false, diagnostics };

  const targetColors = target.colors ?? [];
  const sourceColors = source.colors ?? [];
  const targetColorById = new Map(targetColors.map((color) => [color.id, color]));
  const usedColorIds = new Set<string>([
    ...targetColors.map((color) => color.id),
    ...sourceColors.map((color) => color.id),
  ]);
  const mergedColors: MaterialColor[] = targetColors.map(cloneColor);
  const sourceColorMap = new Map<string, string>();
  for (const color of sourceColors) {
    const targetColor = targetColorById.get(color.id);
    if (!targetColor) {
      mergedColors.push(cloneColor(color));
      sourceColorMap.set(color.id, color.id);
    } else if (
      targetColor.label === color.label
      && targetColor.hex === color.hex
      && targetColor.active === color.active
    ) {
      sourceColorMap.set(color.id, targetColor.id);
    } else {
      const mappedColorId = allocateId(`${source.id}-${color.id}`, usedColorIds);
      mergedColors.push({ ...cloneColor(color), id: mappedColorId });
      sourceColorMap.set(color.id, mappedColorId);
    }
  }

  const targetPresentations = target.presentations ?? [];
  const sourcePresentations = source.presentations ?? [];
  const targetPresentationById = new Map(targetPresentations.map((presentation) => [presentation.id, presentation]));
  const sourcePresentationById = new Map(sourcePresentations.map((presentation) => [presentation.id, presentation]));
  const usedPresentationIds = new Set<string>([
    ...targetPresentations.map((presentation) => presentation.id),
    ...sourcePresentations.map((presentation) => presentation.id),
  ]);
  const mergedPresentations: MaterialPresentation[] = targetPresentations.map(clonePresentation);

  const existingTargetBase = targetPresentations.find((presentation) => presentation.base === true);
  let targetBasePresentationId: string | undefined;
  if (existingTargetBase) {
    // Si el Actual del destino difiere de su raíz o está pendiente, las recetas implícitas del
    // destino siguen usando la compra raíz (sin presentationId) en vez de colapsarse con el Actual.
    targetBasePresentationId = actualMirrorsRootPurchase(target, existingTargetBase)
      ? existingTargetBase.id
      : undefined;
  } else {
    targetBasePresentationId = allocateId(`base-${target.id}`, usedPresentationIds);
    mergedPresentations.push({
      id: targetBasePresentationId,
      label: target.name.trim(),
      unitsPerPackage: target.unitsPerPackage,
      recipeUnit: target.recipeUnit,
      packagePriceCents: target.packagePriceCents,
      ...(target.seasonPriceCents === undefined ? {} : { seasonPriceCents: target.seasonPriceCents }),
      active: target.active,
      base: true,
    });
  }

  const existingSourceBase = sourcePresentations.find((presentation) => presentation.base === true);
  const sourcePresentationMap = new Map<string, string>();
  let sourceBasePresentationId: string;
  let sourceBaseRecord: MaterialPresentation | undefined;
  if (!existingSourceBase || !actualMirrorsRootPurchase(source, existingSourceBase)) {
    // La compra raíz del origen siempre sobrevive como presentación propia (sin marcador) cuando
    // hay que conservarla separada de un Actual base:true distinto o pendiente.
    sourceBasePresentationId = allocateId(`base-${source.id}`, usedPresentationIds);
    sourceBaseRecord = {
      id: sourceBasePresentationId,
      label: source.name.trim(),
      unitsPerPackage: source.unitsPerPackage,
      recipeUnit: source.recipeUnit,
      packagePriceCents: source.packagePriceCents,
      ...(source.seasonPriceCents === undefined ? {} : { seasonPriceCents: source.seasonPriceCents }),
      active: source.active,
    };
  } else {
    sourceBasePresentationId = existingSourceBase.id;
  }

  const copiedSourceEntries: { copy: MaterialPresentation; from: MergeOriginReference; to: MergeOriginReference }[] = [];
  for (const presentation of sourcePresentations) {
    const mappedPresentationId = targetPresentationById.has(presentation.id)
      ? allocateId(`${source.id}-${presentation.id}`, usedPresentationIds)
      : presentation.id;
    sourcePresentationMap.set(presentation.id, mappedPresentationId);

    const copy: MaterialPresentation = {
      ...clonePresentation(presentation),
      id: mappedPresentationId,
      recipeUnit: presentation.recipeUnit ?? source.recipeUnit,
    };
    if (copy.base !== undefined) delete copy.base;
    if (presentation.base === true) {
      // Sin base:true la temporada ya no se deriva de la raíz destino: se materializa la temporada
      // efectiva de la raíz origen, nunca el seasonPriceCents embebido (aunque esté obsoleto).
      const effectiveSeason = effectiveSeasonForCopiedBase(source, presentation);
      if (effectiveSeason === null) delete copy.seasonPriceCents;
      else copy.seasonPriceCents = effectiveSeason;
    }
    const from: MergeOriginReference = { materialId: source.id, presentationId: presentation.id };
    const to: MergeOriginReference = { materialId: target.id, presentationId: mappedPresentationId };
    if (presentation.colorId !== undefined) {
      const mappedColorId = sourceColorMap.get(presentation.colorId);
      if (mappedColorId !== undefined) {
        copy.colorId = mappedColorId;
        from.colorId = presentation.colorId;
        to.colorId = mappedColorId;
      }
    }
    copiedSourceEntries.push({ copy, from, to });
  }
  if (existingSourceBase && actualMirrorsRootPurchase(source, existingSourceBase)) {
    sourceBasePresentationId = sourcePresentationMap.get(existingSourceBase.id) ?? existingSourceBase.id;
  }
  if (sourceBaseRecord) mergedPresentations.push(sourceBaseRecord);
  for (const entry of copiedSourceEntries) mergedPresentations.push(entry.copy);

  validateCatalogList(mergedColors, 'colors', target.id, diagnostics);
  validateCatalogList(mergedPresentations, 'presentations', target.id, diagnostics);
  if (diagnostics.length > 0) return { ok: false, diagnostics };

  const originMap: MergeOriginMapping[] = [
    {
      from: { materialId: source.id },
      to: { materialId: target.id, presentationId: sourceBasePresentationId },
    },
  ];
  for (const entry of copiedSourceEntries) {
    originMap.push({ from: entry.from, to: entry.to });
  }
  for (const color of sourceColors) {
    const mappedColorId = sourceColorMap.get(color.id);
    if (mappedColorId !== undefined) {
      originMap.push({
        from: { materialId: source.id, colorId: color.id },
        to: { materialId: target.id, colorId: mappedColorId },
      });
    }
  }

  const mergedTarget: Material = {
    ...cloneMaterial(target),
    ...(mergedColors.length > 0 || target.colors !== undefined ? { colors: mergedColors } : {}),
    presentations: mergedPresentations,
  };

  const rewriteState: RewriteState = {
    diagnostics: [],
    rewrittenLines: [],
    sourceColorMap,
    targetColorIds: new Set(targetColors.map((color) => color.id)),
    sourcePresentationMap,
    sourcePresentationById,
    targetPresentationById,
    sourceBasePresentationId,
    targetBasePresentationId,
    alternativeBaseDifferences: alternativeBaseDifferences(source, target),
  };
  const nextModels: Model[] = models.map((model) => {
    const recipe = model.recipe.map((line, lineIndex) =>
      rewriteRecipeLine(line, rewriteState, source, target, { modelId: model.id, lineIndex }));
    const variants = model.variants.map((variant) => {
      if (variant.recipe117 === undefined) return cloneVariant(variant);
      const recipe117 = variant.recipe117.map((line, lineIndex) =>
        rewriteRecipeLine(line, rewriteState, source, target, {
          modelId: model.id,
          variantId: variant.id,
          lineIndex,
        }));
      return { ...cloneVariant(variant), recipe117 };
    });
    return { ...model, recipe, variants };
  });

  if (rewriteState.diagnostics.length > 0) {
    return { ok: false, diagnostics: rewriteState.diagnostics };
  }
  const fieldDiagnostics: MergeDiagnostic[] = [];
  validateRewrittenModelFields(nextModels, fieldDiagnostics);
  if (fieldDiagnostics.length > 0) return { ok: false, diagnostics: fieldDiagnostics };

  return {
    ok: true,
    plan: {
      sourceMaterialId: source.id,
      targetMaterialId: target.id,
      target: mergedTarget,
      models: nextModels,
      originMap,
      rewrittenLines: rewriteState.rewrittenLines,
      before: {
        source: cloneMaterial(source),
        target: cloneMaterial(target),
        models: models.map(cloneModel),
      },
      after: {
        target: mergedTarget,
        models: nextModels,
      },
    },
  };
}
