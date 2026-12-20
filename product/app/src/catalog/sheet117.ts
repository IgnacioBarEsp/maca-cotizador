import { normalizeName } from '../../../shared/src/domain/catalog';
import type { MaterialRecord } from './repository';
import { formatMoney } from './format';
import {
  RECIPE_UNITS,
  unitCostCents,
  type MaterialPresentation,
} from '../../../shared/src/domain/material-presentations';

export type SheetRow117 = {
  name: string;
  unit: string;
  base: string;
  kind: string;
  skip: boolean;
  presentation?: string;
  pieces?: string;
  packageCost?: string;
};

export type SheetReview117 = {
  error: string;
  status: string;
  existing: MaterialRecord | null;
  cents: number;
  presentation?: string;
  presentationId?: string | null;
  recipeUnit?: string;
  unitsPerPackage?: number;
  packagePriceCents?: number;
  group?: string;
};

export const sheetUnits117: readonly string[] = [
  'tallo',
  'paquete',
  'pliego',
  'metro',
  'pieza',
  'caja',
  'varita',
  'cuadro',
];

/** Units accepted by the presentation sheet (#607). */
export const sheetPresentationUnits117: readonly string[] = RECIPE_UNITS;

export const sheetHeader117 = [
  'Insumo',
  'Tipo',
  'Presentación',
  'Unidad',
  'Piezas por paquete',
  'Costo del paquete',
] as const;

export const sheetKinds117: Readonly<Record<string, string>> = {
  flor: 'Flor',
  follaje: 'Follaje',
  insumo: 'Insumo',
  adicional: 'Adicional',
  surtido: 'Surtido',
};

type Review117 = SheetReview117;

const PRICE_PATTERN = /^(\d{1,7})(?:[.,](\d{1,2}))?$/;

function parseCentsText(text: string): number | null {
  const match = PRICE_PATTERN.exec(text.trim());
  if (match === null) return null;

  const wholeText = match[1];
  if (wholeText === undefined) return null;

  const whole = Number(wholeText);
  const fractionText = (match[2] ?? '').padEnd(2, '0');
  const cents = whole * 100 + Number(fractionText);

  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function parsePieces117(text: string): number | null {
  const clean = text.trim();
  if (!/^\d{1,6}$/.test(clean)) return null;
  const value = Number(clean);
  return Number.isSafeInteger(value) && value >= 1 && value <= 100_000
    ? value
    : null;
}

function isPresentationHeader117(line: string): boolean {
  const cells = line.split('\t').map((field) => normalizeName(field));
  const expected = sheetHeader117.map((field) => normalizeName(field));
  return (
    cells.length === expected.length &&
    cells.every((cell, index) => cell === expected[index])
  );
}

export function isPresentationRow117(row: SheetRow117): boolean {
  return (
    row.presentation !== undefined ||
    row.pieces !== undefined ||
    row.packageCost !== undefined
  );
}

export function canonicalSheetKind117(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (Object.prototype.hasOwnProperty.call(sheetKinds117, trimmed)) {
    return trimmed;
  }
  const normalized = normalizeName(trimmed);
  for (const [key, label] of Object.entries(sheetKinds117)) {
    if (normalizeName(key) === normalized || normalizeName(label) === normalized) {
      return key;
    }
  }
  return null;
}

function parsePresentationRows117(dataLines: readonly string[]): SheetRow117[] {
  return dataLines.map((line, index) => {
    const fields = line.split('\t').map((field) => field.trim());
    if (fields.length !== 6) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Usa Insumo, Tipo, Presentación, Unidad, Piezas por paquete y Costo del paquete.',
      );
    }

    const name = fields[0] ?? '';
    const kindText = fields[1] ?? '';
    const presentation = fields[2] ?? '';
    const unit = (fields[3] ?? '').toLowerCase();
    const pieces = fields[4] ?? '';
    const packageCost = fields[5] ?? '';

    if (
      name.length < 1 ||
      name.length > 70 ||
      normalizeName(name) === ''
    ) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Falta el insumo o el nombre supera 70 caracteres.',
      );
    }
    if (
      presentation.length < 1 ||
      presentation.length > 120 ||
      normalizeName(presentation) === ''
    ) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Falta la presentación o supera 120 caracteres.',
      );
    }
    if (!sheetPresentationUnits117.includes(unit)) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Elige una unidad válida.',
      );
    }
    if (parsePieces117(pieces) === null) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Piezas por paquete debe ser un entero entre 1 y 100000.',
      );
    }
    if (parseCentsText(packageCost) === null) {
      throw new Error(
        'Revisa la fila ' + (index + 1) + '. Revisa el costo del paquete.',
      );
    }

    const kind = canonicalSheetKind117(kindText) ?? kindText;

    return {
      name,
      unit,
      base: '',
      kind,
      skip: false,
      presentation,
      pieces,
      packageCost,
    };
  });
}

export function parseSheet117(text: string): SheetRow117[] {
  if (text.length > 35000) {
    throw new Error('El texto es demasiado largo. Pega como máximo 35000 caracteres.');
  }

  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 1) {
    throw new Error('Pega entre 1 y 250 filas sin encabezados.');
  }

  const firstLine = lines[0] ?? '';
  if (isPresentationHeader117(firstLine)) {
    const dataLines = lines.slice(1);
    if (dataLines.length < 1 || dataLines.length > 250) {
      throw new Error('Pega entre 1 y 250 filas con presentaciones.');
    }
    return parsePresentationRows117(dataLines);
  }

  if (lines.length > 250) {
    throw new Error('Pega entre 1 y 250 filas sin encabezados.');
  }

  return lines.map((line, index) => {
    const fields = line.split('\t').map((field) => field.trim());
    const name = fields[0] ?? '';
    const unit = (fields[1] ?? '').toLowerCase();
    const base = fields[2] ?? '';

    if (
      fields.length !== 3 ||
      name.length < 1 ||
      name.length > 70 ||
      !sheetUnits117.includes(unit) ||
      parseCentsText(base) === null
    ) {
      throw new Error(
        'Revisa la fila ' +
          (index + 1) +
          '. Usa nombre, unidad y costo mayor que cero en tres columnas.',
      );
    }

    return { name, unit, base, kind: '', skip: false };
  });
}


function failure(error: string, existing: MaterialRecord | null = null): Review117 {
  return { error, status: error, existing, cents: 0 };
}

function hasKind(kind: string): boolean {
  return Object.prototype.hasOwnProperty.call(sheetKinds117, kind);
}

function reviewLegacy117(
  rows: readonly SheetRow117[],
  items: readonly MaterialRecord[],
): Review117[] {
  const activeItems = items.filter((item) => item.active);
  const result: Review117[] = [];

  for (const [index, row] of rows.entries()) {
    if (row.skip) {
      result.push({ error: '', status: 'Se omitirá', existing: null, cents: 0 });
      continue;
    }

    const name = row.name.trim();
    if (name.length < 1 || normalizeName(name) === '') {
      result.push(failure('Falta el nombre'));
      continue;
    }

    if (name.length > 70) {
      result.push(failure('El nombre admite hasta 70 caracteres.'));
      continue;
    }

    const normalized = normalizeName(name);
    const unit = row.unit.trim().toLowerCase();

    if (!sheetUnits117.includes(unit)) {
      result.push(failure('Elige una unidad válida.'));
      continue;
    }

    const unitCents = parseCentsText(row.base);
    if (unitCents === null) {
      result.push(failure('Revisa el costo por unidad'));
      continue;
    }

    let duplicated = false;
    for (let previousIndex = 0; previousIndex < index; previousIndex += 1) {
      const previous = rows[previousIndex];
      if (
        previous !== undefined &&
        !previous.skip &&
        normalizeName(previous.name.trim()) === normalized
      ) {
        duplicated = true;
        break;
      }
    }

    if (duplicated) {
      result.push(
        failure(
          'Repetida en la hoja. Cambia el nombre o salta esta fila.',
        ),
      );
      continue;
    }

    const matches = activeItems.filter(
      (item) => normalizeName(item.name) === normalized,
    );

    if (matches.length > 1) {
      result.push(
        failure(
          'Hay más de un insumo activo con ese nombre. Cambia el nombre o salta esta fila.',
        ),
      );
      continue;
    }

    const existing = matches[0] ?? null;

    if (existing !== null) {
      const existingUnit = existing.recipeUnit;
      if (existingUnit.trim().toLowerCase() !== unit) {
        result.push(
          failure(
            'La unidad actual es ' +
              existingUnit +
              '. Revísala antes de cargar.',
            existing,
          ),
        );
        continue;
      }
    } else {
      const kind = row.kind.trim();
      if (!hasKind(kind)) {
        result.push(failure('Elige el tipo de insumo.'));
        continue;
      }
    }

    const cents = unitCents;

    if (
      existing !== null &&
      !Number.isSafeInteger(unitCents * existing.unitsPerPackage)
    ) {
      result.push(
        failure('El costo del paquete es demasiado alto.', existing),
      );
      continue;
    }

    if (existing === null) {
      result.push({ error: '', status: 'Nueva', existing: null, cents });
      continue;
    }

    const before = unitCostCents(existing);
    result.push({
      error: '',
      status: 'Actualizar · Antes ' + formatMoney(before),
      existing,
      cents,
    });
  }

  return result;
}

function setReviewError117(entry: Review117, message: string): void {
  if (entry.error !== '') return;
  entry.error = message;
  entry.status = message;
}

function skippedPresentationReview117(row: SheetRow117): Review117 {
  const pieces = parsePieces117(row.pieces ?? '');
  const cents = parseCentsText(row.packageCost ?? '');
  return {
    error: '',
    status: 'Se omitirá',
    existing: null,
    cents: cents ?? 0,
    presentation: (row.presentation ?? '').trim(),
    presentationId: null,
    recipeUnit: row.unit.trim().toLowerCase(),
    unitsPerPackage: pieces ?? 0,
    packagePriceCents: cents ?? 0,
    group: normalizeName(row.name.trim()),
  };
}

function reviewPresentations117(
  rows: readonly SheetRow117[],
  items: readonly MaterialRecord[],
): Review117[] {
  const activeItems = items.filter((item) => item.active);
  const result: Array<Review117 | undefined> = new Array(rows.length);
  const groups = new Map<string, number[]>();

  rows.forEach((row, index) => {
    if (!isPresentationRow117(row)) {
      result[index] = failure('La fila mezcla formatos de hoja.');
      return;
    }
    if (row.skip) {
      result[index] = skippedPresentationReview117(row);
      return;
    }

    const name = row.name.trim();
    const normalized = normalizeName(name);
    const presentation = (row.presentation ?? '').trim();
    const unit = row.unit.trim().toLowerCase();
    const pieces = parsePieces117(row.pieces ?? '');
    const cents = parseCentsText(row.packageCost ?? '');

    let error = '';
    if (name.length < 1 || normalized === '') {
      error = 'Falta el nombre';
    } else if (name.length > 70) {
      error = 'El nombre admite hasta 70 caracteres.';
    } else if (presentation.length < 1 || normalizeName(presentation) === '') {
      error = 'Falta la presentación.';
    } else if (presentation.length > 120) {
      error = 'La presentación admite hasta 120 caracteres.';
    } else if (!sheetPresentationUnits117.includes(unit)) {
      error = 'Elige una unidad válida.';
    } else if (pieces === null) {
      error = 'Revisa las piezas por paquete.';
    } else if (cents === null) {
      error = 'Revisa el costo del paquete.';
    }

    result[index] = {
      error,
      status: error,
      existing: null,
      cents: cents ?? 0,
      presentation,
      presentationId: null,
      recipeUnit: unit,
      unitsPerPackage: pieces ?? 0,
      packagePriceCents: cents ?? 0,
      group: normalized,
    };

    if (name.length >= 1 && name.length <= 70 && normalized !== '') {
      const indices = groups.get(normalized);
      if (indices) indices.push(index);
      else groups.set(normalized, [index]);
    }
  });

  for (const [groupKey, indices] of groups) {
    const matches = activeItems.filter(
      (item) => normalizeName(item.name) === groupKey,
    );

    if (matches.length > 1) {
      for (const index of indices) {
        const entry = result[index];
        if (entry) {
          setReviewError117(
            entry,
            'Hay más de un insumo activo con ese nombre. Cambia el nombre o salta la fila.',
          );
        }
      }
      continue;
    }

    const existing = matches[0] ?? null;
    for (const index of indices) {
      const entry = result[index];
      if (entry) entry.existing = existing;
    }

    if (existing === null) {
      const kinds = indices.map((index) => {
        const row = rows[index];
        return row ? canonicalSheetKind117(row.kind) : null;
      });
      const firstKind = kinds.find((kind): kind is string => kind !== null) ?? null;
      const distinctKinds = new Set(kinds.filter((kind): kind is string => kind !== null));
      indices.forEach((index, position) => {
        const entry = result[index];
        if (!entry) return;
        const kind = kinds[position] ?? null;
        if (kind === null) {
          setReviewError117(entry, 'Elige el tipo de insumo.');
        } else if (distinctKinds.size > 1 && kind !== firstKind) {
          setReviewError117(entry, 'El tipo no coincide en las filas del mismo insumo.');
        }
      });
    } else {
      for (const index of indices) {
        const row = rows[index];
        const entry = result[index];
        if (!row || !entry) continue;
        const rawKind = row.kind.trim();
        if (rawKind === '') continue;
        const kind = canonicalSheetKind117(rawKind);
        if (kind === null) {
          setReviewError117(entry, 'Elige un tipo válido.');
        } else if (kind !== existing.kind) {
          setReviewError117(
            entry,
            'El tipo actual es ' + existing.kind + '. Revísalo antes de cargar.',
          );
        }
      }
    }

    const seenLabels = new Map<string, number>();
    for (const index of indices) {
      const row = rows[index];
      const entry = result[index];
      if (!row || !entry) continue;
      const label = normalizeName((row.presentation ?? '').trim());
      if (label === '') continue;
      if (seenLabels.has(label)) {
        setReviewError117(
          entry,
          'Presentación repetida en el insumo. Cambia la presentación o salta esta fila.',
        );
      } else {
        seenLabels.set(label, index);
      }
    }

    const existingPresentations = existing?.presentations ?? [];
    const presentationsByLabel = new Map<string, MaterialPresentation[]>();
    for (const presentation of existingPresentations) {
      const key = normalizeName(presentation.label);
      const list = presentationsByLabel.get(key);
      if (list) list.push(presentation);
      else presentationsByLabel.set(key, [presentation]);
    }

    for (const index of indices) {
      const entry = result[index];
      if (!entry) continue;
      const label = normalizeName(entry.presentation ?? '');
      if (label === '') {
        if (entry.error === '') {
          entry.status = existing === null ? 'Nueva' : 'Agregar presentación';
        }
        continue;
      }
      const presentationMatches = presentationsByLabel.get(label) ?? [];
      if (presentationMatches.length > 1) {
        setReviewError117(
          entry,
          'Hay varias presentaciones con ese nombre en el insumo. Cambia la presentación o salta esta fila.',
        );
        entry.presentationId = null;
      } else if (presentationMatches.length === 1) {
        const matched = presentationMatches[0];
        if (!matched) continue;
        entry.presentationId = matched.id;
        const wantedUnit = (entry.recipeUnit ?? '').trim().toLowerCase();
        const currentUnit =
          typeof matched.recipeUnit === 'string'
            ? matched.recipeUnit
            : (existing?.recipeUnit ?? '');
        if (currentUnit !== wantedUnit) {
          setReviewError117(
            entry,
            'No se puede cambiar la unidad de la presentación «' +
              matched.label +
              '» (usa ' +
              currentUnit +
              '). Conserva las compras previas.',
          );
        } else if (entry.error === '') {
          const before = matched.packagePriceCents;
          entry.status =
            'Actualizar · Antes ' +
            (typeof before === 'number' ? formatMoney(before) : 'pendiente');
        }
      } else if (
        existing !== null &&
        existingPresentations.length === 0 &&
        label === normalizeName('Actual')
      ) {
        entry.presentationId = null;
        const wantedUnit = (entry.recipeUnit ?? '').trim().toLowerCase();
        const currentUnit = existing.recipeUnit;
        if (currentUnit !== wantedUnit) {
          setReviewError117(
            entry,
            'No se puede cambiar la unidad de la presentación «Actual» (usa ' +
              currentUnit +
              '). Conserva las compras previas.',
          );
        } else if (entry.error === '') {
          entry.status =
            'Actualizar · Antes ' +
            formatMoney(existing.packagePriceCents);
        }
      } else {
        entry.presentationId = null;
        if (entry.error === '') {
          entry.status = existing === null ? 'Nueva' : 'Agregar presentación';
        }
      }
    }
  }

  return result.map((entry, index) => entry ?? failure('No se pudo revisar la fila ' + (index + 1) + '.'));
}

export function reviewSheet117(
  rows: readonly SheetRow117[],
  items: readonly MaterialRecord[],
): Review117[] {
  if (!rows.some((row) => isPresentationRow117(row))) {
    return reviewLegacy117(rows, items);
  }
  return reviewPresentations117(rows, items);
}
