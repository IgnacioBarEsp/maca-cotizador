import type { LocalRecord } from '../../../shared/src/protocol/store';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Catalog117 } from '../quote/openEditor117';
import { workshopCatalog117 } from '../quote/workshopCatalog117';
import type { Workshop117 } from '../quote/workshopCatalog117';

export function buildSessionCatalog117(
  records: readonly LocalRecord[],
  host: Workshop117,
  guest: boolean,
): Catalog117 | null {
  const hasSettingRow = records.some((record) => record.entity === 'setting');

  if (!guest || hasSettingRow) {
    return workshopCatalog117(records, host);
  }

  const fallback: LocalRecord = {
    entity: 'setting',
    id: SETTING_ID,
    fields: SEED_SETTINGS,
    deleted: false,
    seq: 0,
    revision: 0,
    lastOpId: null,
    updatedBy: null,
  };

  return workshopCatalog117([...records, fallback], host);
}
