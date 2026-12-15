// Lote 1: the overpayment rule, shared by «Anotar pago» and «Apartar pedido» (P-52) without loading either screen.
/**
 * Lote 1 (R2 de Fable, punto 4): a payment larger than what is owed is kept, as the spec keeps two offline deposits that
 * add up to more than the total, but only after she confirms the excess as a balance in the client's favour. A change of
 * the amount after confirming asks again.
 */
export function overpayment(cents: number | null, balance: bigint, confirmed: { cents: number; balance: bigint } | null): { excess: bigint; needsConfirm: boolean } {
  if (!cents || cents <= 0) return { excess: 0n, needsConfirm: false };
  // Astra R2 (O): what stays in the client's favour after this payment, adding what was already in her favour.
  const after = BigInt(cents) - balance;
  const excess = after > 0n ? after : 0n;
  // Astra R2 (N): she confirmed this amount over this balance; another payment arriving meanwhile asks again.
  return { excess, needsConfirm: excess > 0n && !(confirmed?.cents === cents && confirmed.balance === balance) };
}
