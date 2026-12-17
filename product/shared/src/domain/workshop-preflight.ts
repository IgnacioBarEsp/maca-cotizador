export interface PreflightPlan {
  readonly pending: readonly string[];
  readonly verified: readonly string[];
}

type ItemKind = 'material' | 'presentation' | 'recipe' | 'bouquet' | 'photo';

interface Scope {
  readonly workshop: string;
  readonly version: string;
}

interface Dependencies {
  readonly material?: string;
  readonly presentation?: string;
  readonly bouquet?: string;
}

interface ParsedItem {
  readonly id: string;
  readonly kind: ItemKind;
  readonly hash: string;
  readonly dependencies: Dependencies;
}

interface ParsedPackage extends Scope {
  readonly items: readonly ParsedItem[];
}

interface ReceiptRecord {
  readonly workshop: string;
  readonly version: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly digest: string;
}

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const WORKSHOP_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ITEM_KEYS = ['id', 'kind', 'hash', 'dependencies'] as const;
const DEPENDENCY_FIELDS = [
  ['material', 'material'],
  ['presentation', 'presentation'],
  ['bouquet', 'bouquet'],
] as const;

const isOpaqueId = (value: unknown): value is string =>
  typeof value === 'string' && ID_PATTERN.test(value);

const isSha256 = (value: unknown): value is string =>
  typeof value === 'string' && SHA256_PATTERN.test(value);

const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const hasExactKeys = (
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean => {
  const ownKeys = Reflect.ownKeys(value);
  return ownKeys.length === keys.length && keys.every((key) => ownKeys.includes(key));
};

const parseScope = (value: unknown): Scope | null => {
  if (!isRecord(value) || !hasExactKeys(value, ['workshop', 'version'])) {
    return null;
  }
  const { workshop, version } = value;
  if (
    typeof workshop !== 'string' ||
    !WORKSHOP_PATTERN.test(workshop) ||
    !isOpaqueId(version)
  ) {
    return null;
  }
  return { workshop, version };
};

const parseItem = (value: unknown): ParsedItem | null => {
  if (!isRecord(value)) {
    return null;
  }
  const { id, kind, hash, dependencies, approved } = value;
  if (!isOpaqueId(id) || !isSha256(hash) || typeof kind !== 'string') {
    return null;
  }
  const expectedKeys = kind === 'photo' ? [...ITEM_KEYS, 'approved'] : ITEM_KEYS;
  if (!hasExactKeys(value, expectedKeys)) {
    return null;
  }
  if (kind === 'photo' && approved !== true) {
    return null;
  }
  if (!isRecord(dependencies)) {
    return null;
  }
  if (kind === 'material' || kind === 'bouquet') {
    if (!hasExactKeys(dependencies, [])) {
      return null;
    }
    return { id, kind, hash, dependencies: {} };
  }
  if (kind === 'presentation') {
    if (!hasExactKeys(dependencies, ['material'])) {
      return null;
    }
    const material = dependencies.material;
    if (!isOpaqueId(material)) {
      return null;
    }
    return { id, kind, hash, dependencies: { material } };
  }
  if (kind === 'photo') {
    if (!hasExactKeys(dependencies, ['bouquet'])) {
      return null;
    }
    const bouquet = dependencies.bouquet;
    if (!isOpaqueId(bouquet)) {
      return null;
    }
    return { id, kind, hash, dependencies: { bouquet } };
  }
  if (kind === 'recipe') {
    const keys = Reflect.ownKeys(dependencies);
    if (keys.length < 1 || keys.length > 2) {
      return null;
    }
    let material: string | undefined;
    let presentation: string | undefined;
    for (const key of keys) {
      if (key === 'material') {
        const materialValue = dependencies.material;
        if (!isOpaqueId(materialValue)) {
          return null;
        }
        material = materialValue;
      } else if (key === 'presentation') {
        const presentationValue = dependencies.presentation;
        if (!isOpaqueId(presentationValue)) {
          return null;
        }
        presentation = presentationValue;
      } else {
        return null;
      }
    }
    if (material === undefined && presentation === undefined) {
      return null;
    }
    return { id, kind, hash, dependencies: { material, presentation } };
  }
  return null;
};

const parsePackage = (value: unknown): ParsedPackage | null => {
  if (!isRecord(value) || !hasExactKeys(value, ['workshop', 'version', 'items'])) {
    return null;
  }
  const { workshop, version, items: rawItems } = value;
  if (!isOpaqueId(workshop) || !isOpaqueId(version) || !Array.isArray(rawItems)) {
    return null;
  }
  const items: ParsedItem[] = [];
  const seenIds = new Set<string>();
  for (const rawItem of rawItems) {
    const item = parseItem(rawItem);
    if (item === null || seenIds.has(item.id)) {
      return null;
    }
    seenIds.add(item.id);
    items.push(item);
  }
  return { workshop, version, items };
};

const parseReceipts = (value: unknown): ReceiptRecord[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }
  const records: ReceiptRecord[] = [];
  for (const rawRecord of value) {
    if (
      !isRecord(rawRecord) ||
      !hasExactKeys(rawRecord, ['workshop', 'version', 'sourceId', 'targetId', 'digest'])
    ) {
      return null;
    }
    const { workshop, version, sourceId, targetId, digest } = rawRecord;
    if (
      !isOpaqueId(workshop) ||
      !isOpaqueId(version) ||
      !isOpaqueId(sourceId) ||
      !isOpaqueId(targetId) ||
      !isSha256(digest)
    ) {
      return null;
    }
    records.push({ workshop, version, sourceId, targetId, digest });
  }
  return records;
};

const compareIds = (left: string, right: string): number => {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
};

const ITEM_KIND_RANK: Record<ItemKind, number> = {
  material: 0,
  presentation: 1,
  bouquet: 2,
  recipe: 3,
  photo: 4,
};

const compareItems = (left: ParsedItem, right: ParsedItem): number => {
  const rankDifference = ITEM_KIND_RANK[left.kind] - ITEM_KIND_RANK[right.kind];
  if (rankDifference !== 0) {
    return rankDifference;
  }
  return compareIds(left.id, right.id);
};

const buildPlan = (input: unknown): PreflightPlan | null => {
  if (
    !isRecord(input) ||
    !hasExactKeys(input, ['target', 'package', 'inventory', 'receipts'])
  ) {
    return null;
  }

  const target = parseScope(input.target);
  const pkg = parsePackage(input.package);
  const inventory = parseReceipts(input.inventory);
  const receipts = parseReceipts(input.receipts);
  if (target === null || pkg === null || inventory === null || receipts === null) {
    return null;
  }
  if (target.workshop !== pkg.workshop || target.version !== pkg.version) {
    return null;
  }
  for (const record of inventory) {
    if (record.workshop !== target.workshop || record.version !== target.version) {
      return null;
    }
  }
  for (const receipt of receipts) {
    if (receipt.workshop !== target.workshop || receipt.version !== target.version) {
      return null;
    }
  }

  const itemsById = new Map<string, ParsedItem>();
  for (const item of pkg.items) {
    itemsById.set(item.id, item);
  }

  for (const item of pkg.items) {
    for (const [field, expectedKind] of DEPENDENCY_FIELDS) {
      const dependencyId = item.dependencies[field];
      if (dependencyId === undefined) {
        continue;
      }
      const dependency = itemsById.get(dependencyId);
      if (dependency === undefined || dependency.kind !== expectedKind) {
        return null;
      }
    }
    if (item.kind === 'recipe') {
      const recipeMaterial = item.dependencies.material;
      const recipePresentation = item.dependencies.presentation;
      if (recipeMaterial !== undefined && recipePresentation !== undefined) {
        const presentation = itemsById.get(recipePresentation);
        if (
          presentation === undefined ||
          presentation.kind !== 'presentation' ||
          presentation.dependencies.material !== recipeMaterial
        ) {
          return null;
        }
      }
    }
  }

  const inventoryBySource = new Map<string, ReceiptRecord>();
  const inventoryByTarget = new Map<string, ReceiptRecord>();
  for (const record of inventory) {
    if (!itemsById.has(record.sourceId) || inventoryBySource.has(record.sourceId) || inventoryByTarget.has(record.targetId)) {
      return null;
    }
    inventoryBySource.set(record.sourceId, record);
    inventoryByTarget.set(record.targetId, record);
  }

  const receiptBySource = new Map<string, ReceiptRecord>();
  const receiptByTarget = new Map<string, ReceiptRecord>();
  for (const receipt of receipts) {
    if (receiptBySource.has(receipt.sourceId) || receiptByTarget.has(receipt.targetId)) {
      return null;
    }
    receiptBySource.set(receipt.sourceId, receipt);
    receiptByTarget.set(receipt.targetId, receipt);
  }

  for (const receipt of receiptBySource.values()) {
    if (!itemsById.has(receipt.sourceId)) return null;
    const byTarget = inventoryByTarget.get(receipt.targetId);
    if (
      byTarget !== undefined &&
      (byTarget.sourceId !== receipt.sourceId || byTarget.digest !== receipt.digest)
    ) {
      return null;
    }
    const bySource = inventoryBySource.get(receipt.sourceId);
    if (
      bySource !== undefined &&
      (bySource.targetId !== receipt.targetId || bySource.digest !== receipt.digest)
    ) {
      return null;
    }
  }

  const verified = new Set<string>();
  for (const item of pkg.items) {
    const existing = inventoryBySource.get(item.id);
    const receipt = receiptBySource.get(item.id);
    if (receipt !== undefined) {
      if (receipt.digest !== item.hash) {
        return null;
      }
      if (
        existing === undefined ||
        existing.targetId !== receipt.targetId ||
        existing.digest !== receipt.digest
      ) {
        return null;
      }
      verified.add(item.id);
      continue;
    }
    if (existing !== undefined) {
      if (existing.digest !== item.hash) {
        return null;
      }
      verified.add(item.id);
    }
  }

  for (const item of pkg.items) {
    if (!verified.has(item.id)) {
      continue;
    }
    for (const [field] of DEPENDENCY_FIELDS) {
      const dependencyId = item.dependencies[field];
      if (dependencyId !== undefined && !verified.has(dependencyId)) {
        return null;
      }
    }
  }

  const ordered = [...pkg.items].sort(compareItems);

  const pending: string[] = [];
  const verifiedIds: string[] = [];
  for (const item of ordered) {
    if (verified.has(item.id)) {
      verifiedIds.push(item.id);
    } else {
      pending.push(item.id);
    }
  }
  return { pending, verified: verifiedIds };
};

export const planWorkshopPreflight = (input: unknown): PreflightPlan | null => {
  try {
    return buildPlan(input);
  } catch {
    return null;
  }
};
