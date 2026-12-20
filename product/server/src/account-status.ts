/**
 * Effective account status (#557): a removed account is «sin_acceso» while `removed_at` is set.
 * The stored `status` column only keeps 'pendiente' or 'activa'; every read goes through this expression,
 * so the API and the app keep seeing 'sin_acceso' exactly as before. `statusExpr` lets an allowlist row
 * keep the legacy rule that being in the allowlist counts as active when the account was not removed.
 */
export function effectiveAccountStatus(alias = '', statusExpr?: string): string {
  const prefix = alias ? `${alias}.` : '';
  const active = statusExpr ?? `${prefix}status`;
  return `CASE WHEN ${prefix}removed_at IS NOT NULL THEN 'sin_acceso' ELSE ${active} END`;
}
