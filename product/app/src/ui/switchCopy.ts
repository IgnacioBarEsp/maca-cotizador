// The words of the account switch (#262, P-13 variant C with Codex's changes). Apart from the screen so tests read them.

export const SWITCH_COPY = {
  heading: 'Esta cuenta es otra',
  waiting: (unsent: string, account: string | null) =>
    `En este teléfono hay ${unsent} de la cuenta anterior${account ? ` (${account})` : ''} sin enviar. Solo esa cuenta puede enviarlo.`,
  // Asked from parked work while another account is inside: the work that waits is that account's. The heading already
  // calls the entering account «esta cuenta», so these name the other one «la cuenta que usas ahora» (revisión nube 262b).
  waitingHere: (unsent: string, account: string | null) =>
    `En este teléfono hay ${unsent} de la cuenta que usas ahora${account ? ` (${account})` : ''} sin enviar. Solo esa cuenta puede enviarlo.`,
  back: 'Volver a la cuenta anterior',
  stay: 'Seguir en la cuenta que usas ahora',
  keep: 'Dejar pendiente y entrar',
  keepNote: 'Sigue solo en este teléfono hasta que entres con la cuenta anterior.',
  keepNoteHere: 'Sigue solo en este teléfono hasta que vuelvas a entrar con la cuenta que usas ahora.',
  other: 'Entrar con otro correo',
  backPassword: 'Contraseña de la cuenta anterior',
  backEnter: 'Entrar a la cuenta anterior',
  parkedHeading: 'Sigue solo en este teléfono',
  parked: (unsent: string, account: string | null, since: string) =>
    `De ${account ?? 'otra cuenta'}, desde el ${since}: ${unsent}. Solo esa cuenta puede enviarlo o borrarlo.`,
  parkedOpen: 'Entrar con esa cuenta',
  // A phone linked before #262 saved no e-mail: the row asks for it (revisión nube 262b, M1).
  parkedEmail: 'Correo de esa cuenta',
  parkedPassword: 'Contraseña de esa cuenta',
  parkedEnter: 'Entrar y enviarlo',
  erase: 'Borrar sin enviarlo',
  eraseQuestion: (unsent: string) => `¿Borrar ${unsent}? Se pierde sin llegar a ninguna cuenta.`,
  keepChoice: 'Conservar',
  eraseChoice: 'Borrar de este teléfono',
} as const;

/**
 * The words of one parked row. A row that holds only what a server restore took (D-056) has nothing to send: it is seen
 * again when its account enters, so its words say «verlo», not «enviarlo» (rerevisión 2 de 262b, m4).
 */
export function parkedWords(onlyLost: boolean) {
  if (!onlyLost) {
    return { line: SWITCH_COPY.parked, enter: SWITCH_COPY.parkedEnter, erase: SWITCH_COPY.erase, eraseQuestion: SWITCH_COPY.eraseQuestion };
  }
  return {
    line: (unsent: string, account: string | null, since: string) =>
      `De ${account ?? 'otra cuenta'}, desde el ${since}: ${unsent}. Solo esa cuenta puede verlo o borrarlo.`,
    enter: 'Entrar y verlo',
    erase: 'Borrar sin verlo',
    eraseQuestion: (unsent: string) => `¿Borrar ${unsent}? Es la única copia que queda.`,
  };
}
