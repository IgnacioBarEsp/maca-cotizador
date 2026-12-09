/** The moments that sound in the phone app (#116). `clienta` waits for the house-client celebration of #127. */
export type SoundCue = 'liston' | 'firma' | 'pago' | 'pagoCompleto' | 'agua' | 'petalo' | 'clienta';

/** The coins mark the payment that settles the order; the single coin, every other payment (#116 D3). */
export function paymentCue(balanceCents: bigint, amountCents: number): 'pago' | 'pagoCompleto' {
  return balanceCents > 0n && BigInt(amountCents) >= balanceCents ? 'pagoCompleto' : 'pago';
}
