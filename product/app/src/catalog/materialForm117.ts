import {
  materialInputOf,
  type MaterialInput,
  type MaterialRecord,
} from './repository';
import { moneyInput, parseCount, parseMoney } from './format';
import { unitCostCents } from '../../../shared/src/domain/material-presentations';
import { addDays } from '../../../shared/src/domain/quote';
import { normalizeName } from '../../../shared/src/domain/catalog';

export type Form117 = {
  name: string;
  kind: string;
  family: string;
  unit: string;
  base: string;
  packN: string;
  packCost: string;
  season: string;
  until: string;
  extra: boolean;
};

const KINDS117 = new Set<string>([
  'flor',
  'follaje',
  'insumo',
  'adicional',
  'surtido',
]);

const UNITS117 = new Set<string>([
  'tallo',
  'paquete',
  'pliego',
  'metro',
  'pieza',
  'caja',
  'varita',
  'cuadro',
  'manojo',
]);

function isPositiveSafeCents117(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value > 0;
}

function isRealDate117(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1] ?? '');
  const month = Number(match[2] ?? '');
  const day = Number(match[3] ?? '');

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12 || day < 1) return false;

  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthDays = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  const limit = monthDays[month - 1];
  return limit !== undefined && day <= limit;
}

function safeUnitCost117(
  packagePriceCents: number,
  unitsPerPackage: number,
): number | null {
  if (
    !Number.isSafeInteger(packagePriceCents) ||
    packagePriceCents < 0 ||
    !Number.isSafeInteger(unitsPerPackage) ||
    unitsPerPackage <= 0
  ) {
    return null;
  }
  return unitCostCents({ packagePriceCents, unitsPerPackage });
}

export function beginForm117(m: MaterialRecord | null, today: string): Form117 {
  if (m === null) {
    return {
      name: '',
      kind: '',
      family: '',
      unit: 'tallo',
      base: '',
      packN: '',
      packCost: '',
      season: '',
      until: addDays(today, 7),
      extra: false,
    };
  }

  const count = m.unitsPerPackage;
  const hasPack = Number.isSafeInteger(count) && count > 1;
  const unitValue = safeUnitCost117(m.packagePriceCents, count);
  const base =
    unitValue !== null ? moneyInput(unitValue) : moneyInput(m.packagePriceCents);

  let season = '';
  if (m.seasonPriceCents !== null && m.seasonPriceCents !== undefined) {
    const seasonUnit = safeUnitCost117(m.seasonPriceCents, count);
    if (seasonUnit !== null) season = moneyInput(seasonUnit);
  }

  return {
    name: m.name,
    kind: m.kind,
    family: m.family ?? '',
    unit: m.recipeUnit,
    base,
    packN: hasPack ? String(count) : '',
    packCost: hasPack ? moneyInput(m.packagePriceCents) : '',
    season,
    until: m.seasonUntil117 ?? '',
    extra: !m.applyFactor,
  };
}

export function packageUnit117(n: string, cost: string): number | null {
  const count = parseCount(n.trim());
  const cents = parseMoney(cost.trim());
  if (count === null) return null;
  if (!isPositiveSafeCents117(cents)) return null;
  return unitCostCents({
    packagePriceCents: cents,
    unitsPerPackage: count,
  });
}

export function prepareForm117(
  v: Form117,
  original: MaterialRecord | null,
  items: readonly MaterialRecord[],
  today: string,
): { error: string } | { input: MaterialInput } {
  const name = v.name.trim();
  if (name === '') return { error: 'El nombre es obligatorio.' };

  if (!KINDS117.has(v.kind)) {
    return { error: 'Selecciona un tipo válido.' };
  }
  if (!UNITS117.has(v.unit)) {
    return { error: 'Selecciona una unidad válida.' };
  }

  let family: string | null = null;
  if (v.kind === 'flor') {
    const trimmedFamily = v.family.trim();
    if (trimmedFamily.length > 48) {
      return { error: 'La familia no puede superar 48 caracteres.' };
    }
    family = trimmedFamily === '' ? null : trimmedFamily;
  }

  const baseCents = parseMoney(v.base.trim());
  if (!isPositiveSafeCents117(baseCents)) {
    return { error: 'El costo base debe ser un monto positivo.' };
  }

  const packNText = v.packN.trim();
  const packCostText = v.packCost.trim();
  const packNBlank = packNText === '';
  const packCostBlank = packCostText === '';

  if (packNBlank !== packCostBlank) {
    return {
      error: 'Completa cantidad y precio del paquete, o déjalos vacíos.',
    };
  }

  let unitsPerPackage: number;
  let packagePriceCents: number;

  if (packNBlank) {
    unitsPerPackage = 1;
    packagePriceCents = baseCents;
  } else {
    const count = parseCount(packNText);
    if (count === null) {
      return {
        error: 'La cantidad del paquete debe ser un entero entre 1 y 100000.',
      };
    }

    const packCents = parseMoney(packCostText);
    if (!isPositiveSafeCents117(packCents)) {
      return { error: 'El precio del paquete debe ser un monto positivo.' };
    }

    const roundedUnit = packageUnit117(packNText, packCostText);
    if (roundedUnit === null) {
      return { error: 'El paquete no es válido.' };
    }
    if (baseCents !== roundedUnit) {
      return {
        error: 'Usa el costo por unidad del paquete o borra el paquete.',
      };
    }

    unitsPerPackage = count;
    packagePriceCents = packCents;
  }

  const active = original ? original.active : true;
  if (active) {
    const normalized = normalizeName(name);
    for (const item of items) {
      if (original !== null && item.id === original.id) continue;
      if (item.active && normalizeName(item.name) === normalized) {
        return { error: 'Ya existe un material activo con ese nombre.' };
      }
    }
  }

  const seasonText = v.season.trim();
  const untilText = v.until.trim();

  let seasonPriceCents: number | null = null;
  let seasonUntil: string | null = null;
  let preserveUntil = false;

  if (seasonText === '') {
    seasonPriceCents = null;
    seasonUntil = null;
  } else {
    const seasonUnitCents = parseMoney(seasonText);
    if (!isPositiveSafeCents117(seasonUnitCents)) {
      return { error: 'El precio de temporada debe ser un monto positivo.' };
    }

    const originalSeason = original?.seasonPriceCents;
    const originalCount = original?.unitsPerPackage;
    let unchanged = false;

    if (
      original !== null &&
      originalSeason !== null &&
      originalSeason !== undefined &&
      originalCount !== null &&
      originalCount !== undefined &&
      Number.isSafeInteger(originalCount) &&
      originalCount > 0 &&
      unitsPerPackage === originalCount
    ) {
      const originalUnit = unitCostCents({
        packagePriceCents: originalSeason,
        unitsPerPackage: originalCount,
      });
      if (originalUnit === seasonUnitCents) unchanged = true;
    }

    if (
      unchanged &&
      original !== null &&
      originalSeason !== null &&
      originalSeason !== undefined
    ) {
      seasonPriceCents = originalSeason;
    } else {
      const total = seasonUnitCents * unitsPerPackage;
      if (!Number.isSafeInteger(total)) {
        return { error: 'El precio de temporada es demasiado alto.' };
      }
      seasonPriceCents = total;
    }

    if (untilText === '') {
      const originalUntil = original?.seasonUntil117;
      const originalUndated =
        original !== null &&
        originalSeason !== null &&
        originalSeason !== undefined &&
        (originalUntil === null ||
          originalUntil === undefined ||
          originalUntil === '');

      if (unchanged && originalUndated) {
        preserveUntil = true;
      } else {
        seasonUntil = addDays(today, 7);
      }
    } else {
      if (!isRealDate117(untilText)) {
        return { error: 'La fecha de vigencia no es válida.' };
      }
      if (untilText < today) {
        return { error: 'La fecha de vigencia debe ser hoy o posterior.' };
      }
      seasonUntil = untilText;
    }
  }

  const inherited = original ? materialInputOf(original) : null;

  const input: MaterialInput = {
    ...(inherited ?? {}),
    name,
    kind: v.kind,
    recipeUnit: v.unit,
    packagePriceCents,
    unitsPerPackage,
    seasonPriceCents,
    applyFactor: !v.extra,
    synonyms: inherited ? inherited.synonyms : [],
    active: inherited ? inherited.active : true,
    family,
    notes: inherited ? inherited.notes : '',
    ...(preserveUntil ? {} : { seasonUntil117: seasonUntil }),
  };

  return { input };
}

export function price117(m: MaterialRecord, today: string): number {
  const seasonalPrice = m.seasonPriceCents;
  const until = m.seasonUntil117;

  if (
    seasonalPrice !== null &&
    seasonalPrice !== undefined &&
    typeof until === 'string' &&
    until !== '' &&
    isRealDate117(until) &&
    until >= today
  ) {
    return unitCostCents({
      packagePriceCents: seasonalPrice,
      unitsPerPackage: m.unitsPerPackage,
    });
  }

  return unitCostCents({
    packagePriceCents: m.packagePriceCents,
    unitsPerPackage: m.unitsPerPackage,
  });
}
