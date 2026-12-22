import type {
  RetentionActionRecord118,
  RetentionAuditRecord118,
  RetentionItemRef118,
  RetentionPolicyState118,
} from './retention118';

/** Authenticated routes of the #651 workshop cleaning contract. */
export const RETENTION_PATH118 = '/api/v1/retention';
export const RETENTION_POLICY_PATH118 = '/api/v1/retention/policy';
export const RETENTION_ACTIONS_PATH118 = '/api/v1/retention/actions';
export const retentionUndoPath118 = (actionId: string): string =>
  `${RETENTION_ACTIONS_PATH118}/${encodeURIComponent(actionId)}/undo`;

export type RetentionPolicyView118 = {
  state: RetentionPolicyState118;
  purgeEnabled: boolean;
  purgeEligibleFrom: string | null;
  purgeAfterDays: 30;
  autoArchiveDeliveredDays: 7;
  policyEpoch: string;
  confirmedBy: string | null;
  confirmedAt: string | null;
  dataEpoch: string;
  revision: number;
  lastRunAt: string | null;
  lastRunResult: 'ok' | 'partial' | 'skipped' | 'error' | null;
  lastRunSummary: string | null;
};

export type RetentionActionView118 = {
  actionId: string;
  actionKind: 'empty' | 'delete';
  status: RetentionActionRecord118['status'];
  items: RetentionItemRef118[];
  undoUntil: string;
  appliedAt: string | null;
  result: string | null;
  createdBy: string;
  createdAt: string;
  revision: number;
};

export type RetentionAuditView118 = {
  auditId: string;
  runId: string;
  kind: RetentionAuditRecord118['kind'];
  actor: string;
  at: string;
  policyEpoch: string | null;
  eligibleFrom: string | null;
  result: RetentionAuditRecord118['result'];
  count: number;
  summary: string | null;
};

export type RetentionProjectionResponse118 = {
  workshopId: string;
  epoch: string;
  admin: boolean;
  /** Rollback switch: when true no automatic/manual destructive work runs. */
  paused?: boolean;
  policy: RetentionPolicyView118;
  /** Recent actions (pending first) without personal data. */
  actions: RetentionActionView118[];
  /** Bounded recent audit ledger without personal data. */
  audit: RetentionAuditView118[];
};

export type RetentionPolicyRequest118 = {
  action: 'enable' | 'disable';
  confirmed: boolean;
  epoch: string;
  baseRevision: number;
};

export type RetentionActionRequest118 = {
  opId: string;
  actionKind: 'empty' | 'delete';
  /** Effective selection for `delete`; ignored for `empty` (server computes it). */
  items?: RetentionItemRef118[];
  confirmed: boolean;
  /** `VACIAR` is required for `empty` (reinforced confirmation). */
  confirmText?: string;
  epoch: string;
};

export type RetentionUndoRequest118 = {
  epoch: string;
  expectedRevision: number;
};

export type RetentionMutationResponse118 = RetentionProjectionResponse118 & {
  status: 'applied' | 'duplicate';
  action?: RetentionActionView118;
};

export type { RetentionPolicyState118 };
