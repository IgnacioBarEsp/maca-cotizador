import { normalizeName } from '../../../shared/src/domain/catalog';
import type { MaterialRecord } from './repository';
import { formatMoney } from './format';
import { unitCostCents } from '../../../shared/src/domain/material-presentations';

export type SheetRow117 = {
  name: string;
  unit: string;
  base: string;
  kind: string;
  skip: boolean;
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

export const sheetKinds117: Readonly<Record<string, string>> = {
  flor: 'Flor',
  follaje: 'Follaje',
  insumo: 'Insumo',
  adicional: 'Adicional',
  surtido: 'Surtido',
};

type Review117 = {
  error: string;
  status: string;
  existing: MaterialRecord | null;
  cents: number;
};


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

export function parseSheet117(text: string): SheetRow117[] {
  if (text.length > 35000) {
    throw new Error('El texto es demasiado largo. Pega como máximo 35000 caracteres.');
  }

  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 1 || lines.length > 250) {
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

export function reviewSheet117(
  rows: readonly SheetRow117[],
  items: readonly MaterialRecord[],
): Array<{
  error: string;
  status: string;
  existing: MaterialRecord | null;
  cents: number;
}> {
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
