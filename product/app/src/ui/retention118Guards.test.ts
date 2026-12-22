import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..', '..', '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

function sourceFiles(directory: string): string[] {
  const full = resolve(root, directory);
  if (!existsSync(full)) return [];
  return readdirSync(full).flatMap((entry) => {
    const path = join(directory, entry);
    const absolute = resolve(root, path);
    if (statSync(absolute).isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx)$/.test(entry) && !/\.test\./.test(entry) ? [path] : [];
  });
}

describe('guardas del tramo de retención (#651, P-134, #648)', () => {
  it('Limpieza queda en lectura y sin controles de purga ni código destructivo local', () => {
    const settings = read('product/app/src/ui/Settings118.web.tsx');
    expect(settings).toContain('cleanup118-readonly');
    expect(settings).toContain('La limpieza automática está apagada');
    expect(settings).toContain('no se borra nada');
    expect(settings).not.toMatch(/purgeEnabled|purgeEligibleFrom|Vaciar|purga\s+real|onPurge/i);
  });

  it('no copia el contrato de #648 ni activa ejecución de retención antes de congelarlo', () => {
    expect(existsSync(resolve(root, 'product/shared/src/domain/order-marks118.ts'))).toBe(false);
    const sources = [...sourceFiles('product/shared/src'), ...sourceFiles('product/server/src')];
    const hits = sources.filter((path) => /retentionPolicy118|purgeEnabled|purgeEligibleFrom|autoArchiveExcludedFor118|effectiveDeliveryKey118|orderMarks118/.test(read(path)));
    expect(hits).toEqual([]);
  });

  it('las specs conservan la misma entrega efectiva de #648 y el instante de servidor para la purga', () => {
    const dataModel = read('openspec/changes/portar-mas-ajustes-avisos-taller-v118/specs/product-data-model/spec.md');
    expect(dataModel).toContain('effectiveDeliveryKey118(fields)');
    expect(dataModel).toContain('orderAutoArchiveExcluded118(marks, orderFields)');
    expect(dataModel).toContain('autoArchiveExcludedFor118');
    expect(dataModel).toContain('records.received');
    expect(dataModel).toContain('change_log.at');
    expect(dataModel).toContain('NO SHALL tomarse de `binnedAt117`');
    expect(dataModel).toContain('archivedAt118: null');
    expect(dataModel).toContain('Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza');
    expect(dataModel).toContain('separada de la purga automática opt-in de 30 días');
    expect(dataModel).toContain('ventana de «Deshacer» real');
    expect(dataModel).toContain('tombstones estándar');
    const orders = read('openspec/changes/portar-mas-ajustes-avisos-taller-v118/specs/product-orders/spec.md');
    expect(orders).toContain('effectiveDeliveryKey118');
    expect(orders).toContain('orderAutoArchiveExcluded118');
    expect(orders).toContain('contrato de #648 no está congelado');
    const foundation = read('openspec/changes/portar-mas-ajustes-avisos-taller-v118/specs/product-foundation/spec.md');
    expect(foundation).toContain('nunca un ISO de marca cliente');
    expect(foundation).toContain('fallar cerrado');
  });
});
