// Reglas y precios (#549): lee el `setting` del taller, guarda los escalares con `baseRevision` y las filas de turnos
// y zonas como operaciones por id con `saveDeliveryOps`, para que una revisión obsoleta pase por
// `rebaseDeliveryConflicts` y las preguntas de entrega como en la app nativa.
import { applyDeliveryOps, deliveryFields, readDeliveryRules } from '../../../shared/src/domain/delivery';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { saveDeliveryOps } from '../../../shared/src/protocol/delivery-sync';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import { readOrders } from './repository';
import {
  buildRulesScalarPatch117,
  formFromRules117,
  planRulesDelivery117,
  readRules117,
  rebaseRulesFactorFields117,
  validateRules117,
  type Rules117DeliveryPlan,
  type Rules117Form,
  type Rules117Values,
} from './rules117';

export interface RulesLoaded117 {
  values: Rules117Values;
  hasSetting: boolean;
}

export type RulesSaveResult117 =
  | { status: 'saved'; patch: Fields; revision: number }
  | { status: 'noop' }
  | { status: 'conflict'; message: string };

export class RulesStale117 extends Error {
  constructor() {
    super('Las reglas cambiaron mientras se guardaban.');
    this.name = 'RulesStale117';
  }
}

function settingRecord117(records: readonly LocalRecord[]): LocalRecord | null {
  return records.find((record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted) ?? null;
}

/** Turnos que usa cualquier pedido del taller, incluidos entregados y cancelados. */
export function usedShiftIds117(records: readonly LocalRecord[]): string[] {
  const { orders } = readOrders([...records]);
  const ids = new Set<string>();
  for (const order of orders) {
    if (typeof order.shiftId === 'string' && order.shiftId.trim() !== '') ids.add(order.shiftId);
  }
  return [...ids];
}

export function readRulesFromRecords117(records: readonly LocalRecord[]): RulesLoaded117 {
  const setting = settingRecord117(records);
  const usedShiftIds = usedShiftIds117(records);
  if (!setting) {
    const values = readRules117(SEED_SETTINGS, 0);
    return { values: { ...values, usedShiftIds }, hasSetting: false };
  }
  const values = readRules117(setting.fields, setting.revision);
  return { values: { ...values, usedShiftIds }, hasSetting: true };
}

function sameValue117(a: unknown, b: unknown): boolean {
  return (a ?? null) === (b ?? null);
}

function touched117(patch: Fields, ...keys: string[]): boolean {
  return keys.some((key) => Object.hasOwn(patch, key));
}

function errorMessage117(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function scalarConflict117(
  baseValues: Rules117Values,
  freshValues: Rules117Values,
  intendedValues: Rules117Values,
  freshFields: Fields,
  intendedFields: Fields,
  patch: Fields,
): string | null {
  const base = baseValues.base.fields;
  const changed = (keys: string[], field: string): boolean => {
    if (!touched117(patch, ...keys)) return false;
    return !sameValue117(base[field], freshFields[field])
      && !sameValue117(intendedFields[field], freshFields[field]);
  };
  const messages: string[] = [];
  if (changed(['depositPercent'], 'depositPercent')) {
    messages.push(`El anticipo cambió en otro teléfono a ${freshValues.advance} %; el tuyo es ${intendedValues.advance} %.`);
  }
  if (changed(['leadTimeHours'], 'leadTimeHours')) {
    messages.push(`Los días de anticipación cambiaron en otro teléfono a ${freshValues.days}; los tuyos son ${intendedValues.days}.`);
  }
  if (changed(['shiftChangeCutoff'], 'shiftChangeCutoff')) {
    messages.push(`La hora límite cambió en otro teléfono a ${freshValues.cut}; la tuya es ${intendedValues.cut}.`);
  }
  if (changed(['settleBeforeShipping'], 'settleBeforeShipping')) {
    messages.push(`«Liquidar antes de entregar» cambió en otro teléfono; el tuyo dice ${intendedValues.settle ? 'sí' : 'no'}.`);
  }
  if (changed(['retentionRecipientDays'], 'retentionRecipientDays')) {
    messages.push(`El plazo de retiro cambió en otro teléfono a ${freshValues.retain} días; el tuyo es ${intendedValues.retain} días.`);
  }
  if (touched117(patch, 'factors', 'pricingMode')) {
    const factorMerge = rebaseRulesFactorFields117(
      formFromRules117(baseValues),
      formFromRules117(intendedValues),
      formFromRules117(freshValues),
    );
    if (factorMerge.conflict) {
      messages.push('Los precios de referencia cambiaron en otro teléfono a otros valores.');
    }
  }
  return messages.length > 0 ? messages.join(' ') : null;
}

function overlayScalarForm117(fresh: Rules117Form, intended: Rules117Form, patch: Fields, previous: Rules117Form): Rules117Form {
  const form: Rules117Form = {
    ...fresh,
    factors: fresh.factors.map((row) => ({ ...row })),
  };
  if (Object.hasOwn(patch, 'depositPercent')) form.advance = intended.advance;
  if (Object.hasOwn(patch, 'leadTimeHours')) form.days = intended.days;
  if (Object.hasOwn(patch, 'shiftChangeCutoff')) form.cut = intended.cut;
  if (Object.hasOwn(patch, 'settleBeforeShipping')) form.settle = intended.settle;
  if (Object.hasOwn(patch, 'retentionRecipientDays')) form.retain = intended.retain;
  if (touched117(patch, 'factors', 'pricingMode')) {
    const factorMerge = rebaseRulesFactorFields117(previous, intended, fresh);
    form.autoNames = factorMerge.autoNames;
    form.factors = factorMerge.factors;
  }
  return form;
}

function rowConflictMessage117(conflicts: ReturnType<typeof applyDeliveryOps>['conflicts']): string {
  const full = conflicts.find((conflict) => conflict.kind === 'full');
  if (full) return 'La lista ya está llena: quita una fila para agregar otra.';
  return 'Otra persona cambió esta fila. Elige cuál queda.';
}

/**
 * Guarda las reglas: los escalares (anticipo, días, hora límite, liquidación, retenciones y precios) sobre la
 * revisión leída y las filas de turnos y zonas como operaciones por id con su `DELIVERY_OPS_META`.
 */
export async function saveRules117(
  deps: CatalogDeps,
  current: () => boolean,
  baseValues: Rules117Values,
  form: Rules117Form,
  baseRevision: number = baseValues.baseRevision,
): Promise<RulesSaveResult117> {
  if (!current()) throw new Error('La operación ya no está vigente.');
  const today = localDate(new Date());
  const context = { usedShiftIds: baseValues.usedShiftIds, newId: deps.newId, today };
  const validation = validateRules117(baseValues, form, context);
  if (!validation.valid) {
    const first = validation.errors.general
      ?? Object.values(validation.errors).find((message): message is string => typeof message === 'string' && Boolean(message));
    throw new Error(first ?? 'Revisa las reglas.');
  }
  const baseFields = baseValues.base.fields;
  const scalarOnBase = buildRulesScalarPatch117(baseValues, form, context);
  const intendedFields: Fields = { ...baseFields, ...scalarOnBase };
  const intendedValues = readRules117(intendedFields, baseRevision);
  intendedValues.usedShiftIds = baseValues.usedShiftIds;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const records = await deps.store.listRecords();
    if (!current()) throw new Error('La operación ya no está vigente.');
    const setting = settingRecord117(records);
    if (!setting) throw new Error('Entra con tu cuenta para cambiar estas reglas.');
    const used = [...new Set([...(baseValues.usedShiftIds ?? []), ...usedShiftIds117(records)])];
    let scalarPatch = scalarOnBase;
    let expectedRevision = baseRevision;

    if (setting.revision !== baseRevision) {
      const freshValues = readRules117(setting.fields, setting.revision);
      freshValues.usedShiftIds = used;
      const conflict = scalarConflict117(
        baseValues,
        freshValues,
        intendedValues,
        setting.fields,
        intendedFields,
        scalarOnBase,
      );
      if (conflict) return { status: 'conflict', message: conflict };
      const mergedScalarForm = overlayScalarForm117(formFromRules117(freshValues), form, scalarOnBase, formFromRules117(baseValues));
      scalarPatch = buildRulesScalarPatch117(freshValues, mergedScalarForm, { newId: deps.newId, today });
      expectedRevision = setting.revision;
    }

    let plan: Rules117DeliveryPlan;
    try {
      plan = planRulesDelivery117(baseValues, form, { usedShiftIds: used, newId: deps.newId, today });
    } catch (error) {
      throw new Error(errorMessage117(error));
    }
    const currentRules = readDeliveryRules(setting.fields);
    const applied = plan.ops.length > 0 ? applyDeliveryOps(currentRules, plan.ops) : { rules: currentRules, conflicts: [] };
    if (applied.conflicts.length > 0) {
      return { status: 'conflict', message: rowConflictMessage117(applied.conflicts) };
    }

    const nextFields: Fields = { ...setting.fields, ...scalarPatch };
    if (plan.ops.length > 0) Object.assign(nextFields, deliveryFields(applied.rules, today));
    const problem = validateRecord('setting', nextFields);
    if (problem) throw new Error('No se pudieron guardar las reglas. Revisa los campos marcados.');

    let changed = false;
    let combinedPatch: Fields = {};
    let stale = false;
    if (Object.keys(scalarPatch).length > 0) {
      try {
        const op = await deps.engine.update('setting', SETTING_ID, scalarPatch, (existing) => {
          if (!current()) throw new Error('La operación ya no está vigente.');
          if (existing.revision !== expectedRevision) {
            stale = true;
            throw new RulesStale117();
          }
          const currentProblem = validateRecord('setting', { ...existing.fields, ...scalarPatch });
          if (currentProblem) throw new Error('No se pudieron guardar las reglas. Revisa los campos marcados.');
        });
        changed = true;
        combinedPatch = { ...combinedPatch, ...op.fields };
      } catch (error) {
        if (error instanceof RulesStale117 && attempt < 2) continue;
        throw error;
      }
    }
    if (stale) continue;

    if (plan.ops.length > 0) {
      try {
        const savedRows = await saveDeliveryOps(deps, plan.ops, today);
        if (savedRows.op) {
          changed = true;
          combinedPatch = { ...combinedPatch, ...savedRows.op.fields };
        }
      } catch (error) {
        throw new Error(errorMessage117(error));
      }
    }

    if (!changed) return { status: 'noop' };
    const saved = await deps.store.getRecord('setting', SETTING_ID);
    return { status: 'saved', patch: combinedPatch, revision: saved?.revision ?? expectedRevision + 1 };
  }
  throw new Error('No se pudieron guardar las reglas. Inténtalo de nuevo.');
}
