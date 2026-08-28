import { clone, OfflineError, type LocalRecord, type Operation, type PushResult } from './types';

/**
 * A deliberately in-memory remote boundary. It proves protocol behavior only;
 * it neither calls a network service nor represents a production backend.
 */
export class SimulatedGateway {
  private readonly completedOperations = new Map<string, PushResult>();
  private readonly records = new Map<string, LocalRecord>();
  private available = true;
  private failPullOnce = false;
  private nextAcceptedSequence = 1;
  private throwAfterAcceptOnce = false;

  async pull(): Promise<LocalRecord[]> {
    this.assertAvailable();
    if (this.failPullOnce) {
      this.failPullOnce = false;
      throw new OfflineError();
    }
    return [...this.records.values()]
      .sort((left, right) => left.acceptedSequence! - right.acceptedSequence!)
      .map(clone);
  }

  async push(operation: Operation): Promise<PushResult> {
    this.assertAvailable();

    const alreadyHandled = this.completedOperations.get(operation.operationId);
    if (alreadyHandled) {
      return clone(alreadyHandled);
    }

    const key = `${operation.entity}:${operation.targetId}`;
    const current = this.records.get(key);
    let result: PushResult;

    if (
      (operation.entity === 'quote' || operation.entity === 'order') &&
      current &&
      operation.baseRevision !== current.revision
    ) {
      result = { current: clone(current), kind: 'conflict', reason: 'stale-revision' };
    } else if (operation.kind === 'delete') {
      this.records.delete(key);
      result = { kind: 'accepted' };
    } else {
      const record: LocalRecord = {
        acceptedSequence: this.nextAcceptedSequence++,
        entity: operation.entity,
        id: operation.targetId,
        payload: clone(operation.payload),
        revision: (current?.revision ?? 0) + 1,
        updatedBy: operation.actor,
      };
      this.records.set(key, record);
      result = { kind: 'accepted', record: clone(record) };
    }

    this.completedOperations.set(operation.operationId, clone(result));
    if (this.throwAfterAcceptOnce) {
      this.throwAfterAcceptOnce = false;
      throw new OfflineError();
    }

    return result;
  }

  setAvailable(available: boolean): void {
    this.available = available;
  }

  simulateResponseLossOnce(): void {
    this.throwAfterAcceptOnce = true;
  }

  simulatePullFailureOnce(): void {
    this.failPullOnce = true;
  }

  private assertAvailable(): void {
    if (!this.available) {
      throw new OfflineError();
    }
  }
}
