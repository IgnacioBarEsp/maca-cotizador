import { describe, it } from 'vitest';
import { contractCases } from '../src/protocol/contract';
import { MemoryRecordStore } from '../src/protocol/memory-store';

// The same cases run against IndexedDB (app, Node) and SQLCipher (app, device screen).
describe('contrato de RecordStore: adaptador en memoria', () => {
  for (const contractCase of contractCases) {
    it(contractCase.name, async () => {
      await contractCase.run(new MemoryRecordStore());
    });
  }
});
