import { describe, expect, it, vi } from 'vitest';
import { readSales117 } from './salesRead117';
import type { OrdersProps117 } from './orderTypes117';

type ReadOpts = {
  current?: () => boolean;
  portCurrent?: () => boolean;
  records?: readonly unknown[];
  failed?: readonly unknown[];
  conflicts?: readonly unknown[];
};

function makeRead(opts: ReadOpts = {}) {
  const listRecords = vi.fn(async (): Promise<readonly unknown[]> => opts.records ?? []);
  const listFailed = vi.fn(async (): Promise<readonly unknown[]> => opts.failed ?? []);
  const listConflicts = vi.fn(async (): Promise<readonly unknown[]> => opts.conflicts ?? []);
  const port = {
    current: opts.portCurrent ?? (() => true),
    deps: { store: { listRecords, listFailed, listConflicts } },
  } as unknown as OrdersProps117['port'];
  const input = {
    port,
    ctx: {} as OrdersProps117['ctx'],
    current: opts.current ?? (() => true),
  };
  return { input, listRecords, listFailed, listConflicts };
}

describe('readSales117', () => {
  it('throws before touching the store when not current', async () => {
    const { input, listRecords, listFailed, listConflicts } = makeRead({ current: () => false });
    await expect(readSales117(input)).rejects.toThrow('sales-unavailable');
    expect(listRecords).not.toHaveBeenCalled();
    expect(listFailed).not.toHaveBeenCalled();
    expect(listConflicts).not.toHaveBeenCalled();
  });

  it('throws after listing when the port is revoked', async () => {
    let revoked = false;
    const { input, listRecords } = makeRead({ portCurrent: () => !revoked });
    listRecords.mockImplementation(async () => {
      revoked = true;
      return [];
    });
    await expect(readSales117(input)).rejects.toThrow('sales-unavailable');
    expect(listRecords).toHaveBeenCalledTimes(1);
  });

  it('throws for a pending order conflict', async () => {
    const {input}=makeRead({conflicts:[{op:{entity:'order'}}]});
    await expect(readSales117(input)).rejects.toThrow('sales-unavailable');
  });

  it('throws for a failed payment', async () => {
    const {input}=makeRead({failed:[{op:{entity:'payment'}}]});
    await expect(readSales117(input)).rejects.toThrow('sales-unavailable');
  });

  it('throws for an unreadable order', async () => {
    const { input } = makeRead({ records: [{entity:'order',id:'o1',deleted:false,fields:{},seq:1}] });
    await expect(readSales117(input)).rejects.toThrow('sales-unavailable');
  });

  it('returns [] when the store is empty', async () => {
    const { input } = makeRead();
    await expect(readSales117(input)).resolves.toEqual([]);
  });

  it('returns [] for unrelated conflicts', async () => {
    const {input}=makeRead({conflicts:[{op:{entity:'client'}}],failed:[{op:{entity:'material'}}]});
    await expect(readSales117(input)).resolves.toEqual([]);
  });
});
