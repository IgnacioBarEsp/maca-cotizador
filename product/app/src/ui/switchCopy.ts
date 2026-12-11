// The words of the account switch (#262, P-13 variant C with Codex's changes). Apart from the screen so tests read them.

export const SWITCH_COPY = {
  heading: 'Esta cuenta es otra',
  waiting: (unsent: string, account: string | null) =>
    `En este teléfono hay ${unsent} de la cuenta anterior${account ? ` (${account})` : ''} sin enviar. Solo esa cuenta puede enviarlo.`,
  back: 'Volver a la cuenta anterior',
  keep: 'Dejar pendiente y entrar',
  keepNote: 'Sigue solo en este teléfono hasta que entres con la cuenta anterior.',
  other: 'Entrar con otro correo',
  backPassword: 'Contraseña de la cuenta anterior',
  backEnter: 'Entrar a la cuenta anterior',
  parkedHeading: 'Sigue solo en este teléfono',
  parked: (unsent: string, account: string | null, since: string) =>
    `De ${account ?? 'otra cuenta'}, desde el ${since}: ${unsent}. Solo esa cuenta puede enviarlo o borrarlo.`,
  parkedOpen: 'Entrar con esa cuenta',
  parkedPassword: 'Contraseña de esa cuenta',
  parkedEnter: 'Entrar y enviarlo',
  erase: 'Borrar sin enviarlo',
  eraseQuestion: (unsent: string) => `¿Borrar ${unsent}? Se pierde sin llegar a ninguna cuenta.`,
  keepChoice: 'Conservar',
  eraseChoice: 'Borrar de este teléfono',
} as const;
