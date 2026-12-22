import {
  materialInputOf,
  type MaterialInput,
  type MaterialRecord,
} from './repository';
import { moneyInput, parseCount, parseMoney } from './format';
import {
  seasonPriceForUnits,
  unitCostCents,
  type MaterialPresentation,
} from '../../../shared/src/domain/material-presentations';
import { addDays } from '../../../shared/src/domain/quote';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { isBinnedPresentation } from '../../../shared/src/domain/presentation-bin117';

export type PresentationForm117 = {
  /** Stable id of a saved presentation; generated once for a new or legacy row. */
  id: string;
  label: string;
  unit: string;
  packN: string;
  packCost: string;
  /** Saved rows and the virtual legacy «Actual» keep their unit; only new rows change it freely. */
  source: 'saved' | 'legacy' | 'new';
};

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
  icon: string;
  color: string;
  synonyms: string;
  notes: string;
  photoKey: string | null;
  presentations: PresentationForm117[];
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

function isNonNegativeSafeCents117(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0;
}

let fallbackId117 = 0;

function newPresentationId117(): string {
  const maybeCrypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const uuid = maybeCrypto?.randomUUID?.();
  if (typeof uuid === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(uuid)) {
    return uuid;
  }
  fallbackId117 += 1;
  return `pres-${Date.now().toString(36)}-${fallbackId117.toString(36)}`;
}

/** A fresh editable row; its id is generated now and kept once confirmed. */
export function newPresentation117(
  unit: string,
  existing: readonly Pick<PresentationForm117, 'id'>[] = [],
  values: Partial<Pick<PresentationForm117, 'label' | 'packN' | 'packCost'>> = {},
): PresentationForm117 {
  const ids = new Set(existing.map((entry) => entry.id));
  let id = newPresentationId117();
  while (ids.has(id)) id = newPresentationId117();
  return {
    id,
    label: values.label ?? '',
    unit,
    packN: values.packN ?? '1',
    packCost: values.packCost ?? '',
    source: 'new',
  };
}

/** Unit cost shown in the form; blank package cost is pending and has no unit cost. */
export function presentationUnitCost117(n: string, cost: string): number | null {
  if (cost.trim() === '') return null;
  const count = parseCount(n.trim());
  const cents = parseMoney(cost.trim());
  if (count === null || !isNonNegativeSafeCents117(cents)) return null;
  return unitCostCents({ packagePriceCents: cents, unitsPerPackage: count });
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

function seasonTooHigh117(): { error: string } {
  return { error: 'El precio de temporada es demasiado alto.' };
}

function scaledSeasonPrice117(
  seasonPriceCents: number | null,
  fromUnitsPerPackage: number,
  toUnitsPerPackage: number,
): { price: number | null } | { error: string } {
  try {
    return {
      price: seasonPriceForUnits(seasonPriceCents, fromUnitsPerPackage, toUnitsPerPackage),
    };
  } catch (error) {
    if (error instanceof RangeError) return seasonTooHigh117();
    throw error;
  }
}

function presentationCollisionKey117(
  label: string,
  size?: string,
  colorId?: string,
): string {
  return JSON.stringify([
    normalizeName(label),
    normalizeName((size ?? '').trim()),
    colorId ?? '',
  ]);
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
      icon: '',
      color: '',
      synonyms: '',
      notes: '',
      photoKey: null,
      presentations: [],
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

  const savedPresentations = m.presentations ?? [];
  const presentations: PresentationForm117[] = savedPresentations.length > 0
    ? savedPresentations.map((presentation) => ({
        id: presentation.id,
        label: presentation.label,
        unit: presentation.recipeUnit ?? m.recipeUnit,
        packN: String(presentation.unitsPerPackage),
        packCost:
          presentation.packagePriceCents === null
            ? ''
            : moneyInput(presentation.packagePriceCents),
        source: 'saved' as const,
      }))
    : [
        {
          id: newPresentationId117(),
          label: 'Actual',
          unit: m.recipeUnit,
          packN: String(count),
          packCost: moneyInput(m.packagePriceCents),
          source: 'legacy' as const,
        },
      ];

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
    icon: m.icon ?? '',
    color: m.color ?? '',
    synonyms: (m.synonyms ?? []).join(', '),
    notes: m.notes ?? '',
    photoKey: m.photoKey ?? null,
    presentations,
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

  const presentationRows = v.presentations ?? [];
  const originalPresentations = original?.presentations ?? [];
  const originalById = new Map(originalPresentations.map((presentation) => [presentation.id, presentation]));
  const legacyOriginal = original !== null && originalPresentations.length === 0;
  const reservedIds = new Set(originalById.keys());
  const seenIds = new Set<string>();
  const parsedPresentations: {
    label: string;
    unit: string;
    count: number;
    price: number | null;
    id: string;
    saved: MaterialPresentation | undefined;
    legacyRow: boolean;
    legacyUntouched: boolean;
    collisionKey: string;
    enforceCollision: boolean;
    rowNumber: number;
  }[] = [];

  for (let index = 0; index < presentationRows.length; index += 1) {
    const row = presentationRows[index];
    if (!row) continue;
    const label = row.label.trim();
    if (label === '') {
      return { error: `Presentación ${index + 1}: el nombre es obligatorio.` };
    }

    if (!UNITS117.has(row.unit)) {
      return { error: `Presentación ${index + 1}: selecciona una unidad válida.` };
    }

    const count = parseCount(row.packN.trim());
    if (count === null) {
      return {
        error: `Presentación ${index + 1}: las piezas por paquete deben ser un entero entre 1 y 100000.`,
      };
    }

    const costText = row.packCost.trim();
    let rowPrice: number | null;
    if (costText === '') {
      rowPrice = null;
    } else {
      const cents = parseMoney(costText);
      if (cents === null || !isNonNegativeSafeCents117(cents)) {
        return {
          error: `Presentación ${index + 1}: el costo del paquete debe ser un monto válido o quedar vacío para dejarlo pendiente.`,
        };
      }
      rowPrice = cents;
    }

    const trimmedId = row.id.trim();
    let id: string;
    if (trimmedId === '') {
      id = newPresentationId117();
      while (seenIds.has(id) || reservedIds.has(id)) id = newPresentationId117();
    } else {
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmedId)) {
        return { error: `Presentación ${index + 1}: el identificador no es válido.` };
      }
      id = trimmedId;
    }
    if (seenIds.has(id)) {
      return { error: 'No se pueden repetir presentaciones con el mismo identificador.' };
    }
    seenIds.add(id);

    const saved = originalById.get(id);
    const legacyRow =
      original !== null &&
      !saved &&
      (row.source === 'legacy' || (legacyOriginal && row.source !== 'new'));

    if (saved || legacyRow) {
      const referenceUnit = saved
        ? (saved.recipeUnit ?? original!.recipeUnit)
        : original!.recipeUnit;
      if (row.unit !== referenceUnit) {
        return {
          error: `No cambies la unidad de una presentación ya usada («${label}»). Conserva su ID y crea otra presentación.`,
        };
      }
    }

    const legacyUntouched =
      legacyOriginal &&
      original !== null &&
      legacyRow &&
      row.source === 'legacy' &&
      label === 'Actual' &&
      row.unit === original.recipeUnit &&
      row.packN.trim() === String(original.unitsPerPackage) &&
      row.packCost.trim() === moneyInput(original.packagePriceCents);

    const normalizedLabel = normalizeName(label);
    const virtualActual = legacyRow && legacyOriginal;
    const priorNormalizedLabel = saved
      ? normalizeName(saved.label.trim())
      : virtualActual
        ? normalizeName('Actual')
        : null;

    parsedPresentations.push({
      label,
      unit: row.unit,
      count,
      price: rowPrice,
      id,
      saved,
      legacyRow,
      legacyUntouched: Boolean(legacyUntouched),
      collisionKey: saved
        ? presentationCollisionKey117(label, saved.size, saved.colorId)
        : presentationCollisionKey117(label),
      enforceCollision: priorNormalizedLabel === null || normalizedLabel !== priorNormalizedLabel,
      rowNumber: index + 1,
    });
  }

  const collisionCounts = new Map<string, number>();
  const countCollision = (key: string) => {
    collisionCounts.set(key, (collisionCounts.get(key) ?? 0) + 1);
  };
  for (const entry of parsedPresentations) countCollision(entry.collisionKey);
  for (const saved of originalPresentations) {
    if (seenIds.has(saved.id)) continue;
    countCollision(presentationCollisionKey117(saved.label, saved.size, saved.colorId));
  }
  for (const entry of parsedPresentations) {
    if (entry.enforceCollision && (collisionCounts.get(entry.collisionKey) ?? 0) > 1) {
      return {
        error: `Presentación ${entry.rowNumber}: ya existe otra con el mismo nombre, tamaño y color.`,
      };
    }
  }

  const materializeLegacy =
    legacyOriginal &&
    parsedPresentations.some((entry) => !entry.legacyRow || !entry.legacyUntouched);
  const omitVirtualActual = legacyOriginal && !materializeLegacy;

  const baseText = v.base.trim();
  const packNText = v.packN.trim();
  const packCostText = v.packCost.trim();
  const packNBlank = packNText === '';
  const packCostBlank = packCostText === '';

  let unitsPerPackage: number;
  let packagePriceCents: number;
  let effectiveUnit = v.unit;

  if (
    original === null &&
    parsedPresentations.length > 0 &&
    baseText === '' &&
    packNBlank &&
    packCostBlank
  ) {
    const firstPriced = parsedPresentations.find((entry) => entry.price !== null);
    const mirror = firstPriced ?? parsedPresentations[0]!;
    unitsPerPackage = mirror.count;
    packagePriceCents = firstPriced ? (mirror.price as number) : 0;
    effectiveUnit = mirror.unit;
  } else {
    const baseCents = parseMoney(baseText);
    const originalZeroBase =
      original !== null && original.packagePriceCents === 0 && baseCents === 0;
    if (baseCents === null || (!isPositiveSafeCents117(baseCents) && !originalZeroBase)) {
      return { error: 'El costo base debe ser un monto positivo.' };
    }

    if (packNBlank !== packCostBlank) {
      return {
        error: 'Completa cantidad y precio del paquete, o déjalos vacíos.',
      };
    }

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
      const allowZeroPack = originalZeroBase && packCents === 0;
      if (packCents === null || (!isPositiveSafeCents117(packCents) && !allowZeroPack)) {
        return { error: 'El precio del paquete debe ser un monto positivo.' };
      }

      const roundedUnit = allowZeroPack
        ? unitCostCents({ packagePriceCents: 0, unitsPerPackage: count })
        : packageUnit117(packNText, packCostText);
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
    const originalZeroSeason =
      original !== null && original.seasonPriceCents === 0 && seasonUnitCents === 0;
    if (seasonUnitCents === null || (!isPositiveSafeCents117(seasonUnitCents) && !originalZeroSeason)) {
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
      const preservesOriginalDate =
        unchanged && original !== null && original.seasonUntil117 === untilText;
      if (!preservesOriginalDate && untilText < today) {
        return { error: 'La fecha de vigencia debe ser hoy o posterior.' };
      }
      seasonUntil = untilText;
    }
  }

  const presentations: MaterialPresentation[] = [];
  for (const entry of parsedPresentations) {
    if (omitVirtualActual) continue;
    const { label, unit, count, price, id, saved, legacyRow, legacyUntouched } = entry;

    if (saved) {
      // A retired presentation is kept exactly as stored (identity and bin metadata)
      // while another presentation of the same material is edited.
      if (isBinnedPresentation(saved)) {
        presentations.push(saved);
        continue;
      }
      const updated: MaterialPresentation = {
        ...saved,
        label,
        unitsPerPackage: count,
        packagePriceCents: price,
      };
      if (saved.base === true) {
        let baseSeason: number | null = null;
        if (price !== null) {
          const scaled = scaledSeasonPrice117(seasonPriceCents, unitsPerPackage, count);
          if ('error' in scaled) return scaled;
          baseSeason = scaled.price;
        }
        if (baseSeason === null) delete updated.seasonPriceCents;
        else updated.seasonPriceCents = baseSeason;
      } else if (price === null) {
        delete updated.seasonPriceCents;
      }
      if (saved.recipeUnit === undefined && original !== null && effectiveUnit !== original.recipeUnit) {
        // The material's inherited unit changed: pin the old unit so a used presentation keeps it.
        updated.recipeUnit = original.recipeUnit;
      }
      presentations.push(updated);
      continue;
    }

    if (legacyRow && original !== null) {
      if (legacyUntouched && legacyOriginal) {
        presentations.push({
          id,
          label,
          unitsPerPackage,
          packagePriceCents,
          ...(typeof seasonPriceCents === 'number' ? { seasonPriceCents } : {}),
          recipeUnit: effectiveUnit,
          active: true,
          base: true,
        });
        continue;
      }
      let exactSeason: number | null = null;
      if (price !== null) {
        const scaled = scaledSeasonPrice117(seasonPriceCents, unitsPerPackage, count);
        if ('error' in scaled) return scaled;
        exactSeason = scaled.price;
      }
      presentations.push({
        id,
        label,
        unitsPerPackage: count,
        packagePriceCents: price,
        ...(exactSeason === null ? {} : { seasonPriceCents: exactSeason }),
        recipeUnit: unit,
        active: true,
        base: true,
      });
      continue;
    }

    presentations.push({
      id,
      label,
      unitsPerPackage: count,
      packagePriceCents: price,
      recipeUnit: unit,
      active: true,
    });
  }

  // A saved presentation is never removed here: deleting is #609. If a row was omitted, keep it untouched.
  for (const saved of originalPresentations) {
    if (!seenIds.has(saved.id)) presentations.push(saved);
  }

  const synonyms = [...new Set(
    v.synonyms.split(/[,\n]/).map((entry) => entry.trim()).filter((entry) => entry !== ''),
  )];
  if (synonyms.length > 20) {
    return { error: 'Puedes anotar hasta 20 otros nombres.' };
  }
  if (synonyms.some((entry) => entry.length > 80)) {
    return { error: 'Cada otro nombre puede tener hasta 80 caracteres.' };
  }
  const notes = v.notes.trim();
  if (notes.length > 2000) {
    return { error: 'La nota puede tener hasta 2000 caracteres.' };
  }
  const icon = v.icon.trim();
  const color = v.color.trim();
  if ((icon !== '' && icon.length > 80) || (color !== '' && color.length > 80)) {
    return { error: 'El dibujo y el color son demasiado largos.' };
  }

  const inherited = original ? materialInputOf(original) : null;

  const input: MaterialInput = {
    ...(inherited ?? {}),
    name,
    kind: v.kind,
    recipeUnit: effectiveUnit,
    packagePriceCents,
    unitsPerPackage,
    seasonPriceCents,
    applyFactor: !v.extra,
    synonyms,
    active: inherited ? inherited.active : true,
    family,
    icon: icon === '' ? null : icon,
    color: color === '' ? null : color,
    notes,
    photoKey: v.photoKey,
    ...(preserveUntil ? {} : { seasonUntil117: seasonUntil }),
    ...(presentations.length > 0 || original?.presentations !== undefined
      ? { presentations }
      : {}),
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
