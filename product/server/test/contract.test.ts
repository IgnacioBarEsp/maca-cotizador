import { describe, it } from 'vitest';
import { MemoryRecordStore, contractCases } from '../../shared/src/protocol/index';

// The same cases run against IndexedDB (client, Node) and SQLCipher (client, device screen).
describe('contrato de RecordStore: adaptador en memoria', () => {
  for (const contractCase of contractCases) {
    it(contractCase.name, async () => {
      await contractCase.run(new MemoryRecordStore());
    });
  }
});
