/**
 * Workers Free allows 50 D1 queries per invocation. The D1 limits page applies its per-query limits
 * to each statement inside a batch, so every prepared statement is counted: the conservative reading.
 * A statement prepared and then discarded also counts.
 */
export const D1_QUERY_LIMIT = 50;

export class QueryBudget {
  used = 0;

  constructor(readonly limit: number = D1_QUERY_LIMIT) {}

  canSpend(statements: number): boolean {
    return this.used + statements <= this.limit;
  }
}

/** Wraps the D1 binding so every `prepare()` of this request is counted against the budget. */
export function countingDb(db: D1Database, budget: QueryBudget): D1Database {
  return new Proxy(db, {
    get(target, property) {
      if (property === 'prepare') {
        return (query: string) => {
          budget.used += 1;
          return target.prepare(query);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
}
