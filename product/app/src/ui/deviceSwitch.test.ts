// #262, Codex review of P-13 variant C: what the account screen draws when another account signs in, read from its source
// because the app has no render tests (the kit needs a phone). Fictitious data only (D-031).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { maskEmail, onlyLost, switchWarning } from '../shell/accountLink';
import { parkedWords, SWITCH_COPY } from './switchCopy';

const screen = readFileSync(join(__dirname, 'DeviceScreen.tsx'), 'utf8');
const session = readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8');
const kit = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
const at = (text: string) => {
  const index = screen.indexOf(text);
  expect(index, text).toBeGreaterThan(-1);
  return index;
};

describe('#262 (Codex): the switch decision', () => {
  it('orders «Volver a la cuenta anterior», then «Dejar pendiente y entrar», with «Sigue solo en este teléfono» below', () => {
    expect(SWITCH_COPY.back).toBe('Volver a la cuenta anterior');
    expect(SWITCH_COPY.keep).toBe('Dejar pendiente y entrar');
    expect(SWITCH_COPY.keepNote.startsWith('Sigue solo en este teléfono')).toBe(true);
    expect(SWITCH_COPY.parkedHeading).toBe('Sigue solo en este teléfono');
    expect(at('label={SWITCH_COPY.back}')).toBeLessThan(at('label={SWITCH_COPY.keep}'));
    expect(at('label={SWITCH_COPY.keep}')).toBeLessThan(at('SWITCH_COPY.keepNote}'));
  });

  it('folds the sign-in form when the decision appears and moves the focus to it', () => {
    expect(screen).toContain("const needsLink = (!linked || api.report?.state === 'needs_password') && !prompt;");
    expect(screen).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(prompt\) focusOn\(decision\.current\);/);
    expect(screen).toContain('<View ref={decision}');
  });

  it('«Volver» opens the previous account\'s password and focuses it', () => {
    expect(screen).toContain('onPress={() => setReturning(true)}');
    expect(screen).toMatch(/label=\{SWITCH_COPY\.backPassword\}[^>]*secureTextEntry autoFocus/);
  });

  it('shows only how much waits and a masked e-mail before the account is verified', () => {
    const decision = SWITCH_COPY.waiting('2 pedidos y 1 pago', maskEmail('ana.ficticia@ejemplo.com'));
    expect(decision).toBe('En este teléfono hay 2 pedidos y 1 pago de la cuenta anterior (a•••@​ejemplo.​com) sin enviar. Solo esa cuenta puede enviarlo.');
    // The session hands the screen counts and a masked address only: no folios, client names nor full e-mail.
    expect(session).toContain('setSwitchPrompt({ account: maskEmail(previous), needsEmail: previous === null, unsent: describeUnsent(');
    expect(session).toContain('uid, account: maskEmail(email), needsEmail: email === null, parkedAt, unsent: describeUnsent(summary),');
    expect(screen).not.toMatch(/summary\.(orders|clients)/);
    expect(screen).not.toMatch(/entry\.email|prompt\.email/);
  });
});

describe('#262 (Orquestador): a decision the screen did not ask for', () => {
  it('closes a decision found when «Tu cuenta» opens, or one that ends after it closed, and shows the form', () => {
    // Only this screen's own sign-in, from the form or from parked work, shows the decision.
    expect(screen).toContain("const stray = api.switchPrompt !== null && asker === null;");
    expect(screen).toContain('const prompt = stray ? null : api.switchPrompt;');
    expect(screen).toMatch(/const link = async \(keepUnsent = false(?:, discardLocal = false(?:, carryLocal = false)?)?\) => \{\s*setAsker\(\{ kind: 'form' \}\);/);
    expect(screen).toMatch(/const enterParked = async \(uid: string, keepUnsent = false\) => \{\s*setAsker\(\{ kind: 'parked', uid \}\);/);
    // Closing it does what «Usar otra cuenta» does: nothing is erased or linked, and its notice goes with it.
    expect(screen).toMatch(/if \(!stray\) return;\s*api\.clearSwitchPrompt\(\);\s*if \(api\.message\.startsWith\(SWITCH_COPY\.heading\)\) api\.setMessage\(''\);/);
    expect(screen).toContain("onPress={() => { api.clearSwitchPrompt(); api.setMessage(''); }}");
    expect(SWITCH_COPY.heading).toBe('Esta cuenta es otra');
    expect(switchWarning(2).startsWith(SWITCH_COPY.heading)).toBe(true);
  });

  it('«Dejar pendiente y entrar» finishes with what asked: the form, or the parked account\'s password', () => {
    expect(screen).toContain("const keepReady = asker?.kind === 'parked' ? askingEntry !== undefined && ownerReady(askingEntry) : email.trim() !== '' && password !== '';");
    expect(screen).toMatch(/label=\{SWITCH_COPY\.keep\} disabled=\{api\.busy \|\| !keepReady\}\s*onPress=\{\(\) => void \(asker\?\.kind === 'parked' \? enterParked\(asker\.uid, true\) : link\(true\)\)\}/);
    expect(session).toContain('const signInParked = useCallback(async (uid: string, password: string, options: { keepUnsent?: boolean; email?: string } = {}) => {');
    expect(session).toContain('return link(email, password, { keepUnsent: options.keepUnsent, expectUid: uid, emailSaved: saved !== null });');
  });
});

describe('#262 (Codex): erasing parked work', () => {
  it('asks for the owner\'s password first, and the window shows «Conservar» first', () => {
    expect(at('label={SWITCH_COPY.parkedPassword}')).toBeLessThan(at('label={words.erase}'));
    expect(screen).toMatch(/disabled=\{api\.busy \|\| !ownerReady\(entry\)\}\s*ref=/);
    expect(at('label: SWITCH_COPY.keepChoice')).toBeLessThan(at('label: SWITCH_COPY.eraseChoice'));
    expect(SWITCH_COPY.keepChoice).toBe('Conservar');
    // The session erases only when that password signs in as the owner of the work.
    // With the e-mail saved, an account behind it that is not the owner is named as such (rerevisión 262b, Q1).
    expect(session).toMatch(/if \(tokenUid\(idToken\) !== uid\) \{\s*throw new Error\(`\$\{saved \? SAVED_ACCOUNT_CHANGED : 'Ese correo es de otra cuenta\.'\} No se borró nada\.`\);/);
  });
});

describe('#262 (Codex): 320 px wide with text at 200 %', () => {
  it('the e-mail, the button and the erase text can wrap', () => {
    // A long domain wraps at its dots instead of pushing the line past the screen.
    expect(maskEmail('florista@floreria-muy-larga-ficticia.ejemplo.com.mx')?.split('​').length).toBeGreaterThan(3);
    expect(screen).toMatch(/wrapLabel label=\{api\.busy \? 'Entrando…' : SWITCH_COPY\.backEnter\}/);
    expect(screen).toMatch(/wrapLabel label=\{api\.busy \? 'Entrando…' : words\.enter\}/);
    expect(kit).toMatch(/photoMenuText: \{[^}]*flexShrink: 1/);
    expect(kit).toMatch(/actionRowText: \{[^}]*flexShrink: 1/);
    expect(kit).toContain('choices.length * TARGET * scale');
  });
});

describe('#262 (Codex): the old plan', () => {
  it('stops writes, the sync and the photo upload before it decides what is unsent', () => {
    const retire = session.indexOf('await current.engine.retire();\n          await syncRun.current;');
    expect(retire).toBeGreaterThan(-1);
    const plan = session.indexOf('const plan = await planNow();', retire);
    expect(plan).toBeGreaterThan(retire);
    expect(session.slice(retire, plan)).not.toContain('summarizeUnsent');
  });

  it('does not start a sync while an account is being linked', () => {
    expect(session).toContain('if (syncing.current || linking.current) return;');
  });

  it('counts conflicts with what waits, so none is left out of the copy', () => {
    const link = readFileSync(join(__dirname, '../shell/accountLink.ts'), 'utf8');
    expect(link).toContain('store.listConflicts()');
  });
});

describe('#262 (revisión nube 262b): lo apartado sin correo y la decisión pedida desde lo apartado', () => {
  it('M1: la fila de lo apartado no se apaga por falta de correo: pide el correo de esa cuenta', () => {
    expect(session).toContain('uid, account: maskEmail(email), needsEmail: email === null, parkedAt, unsent: describeUnsent(summary),');
    expect(screen).not.toContain('canSignIn');
    expect(SWITCH_COPY.parkedEmail).toBe('Correo de esa cuenta');
    // The e-mail goes before the password, and neither entering nor erasing works without it.
    expect(screen).toMatch(/\{entry\.needsEmail && <Field label=\{SWITCH_COPY\.parkedEmail\}/);
    expect(at('label={SWITCH_COPY.parkedEmail}')).toBeLessThan(at('label={SWITCH_COPY.parkedPassword}'));
    expect(screen).toContain("const ownerReady = (entry: { needsEmail: boolean }) => ownerPassword !== '' && (!entry.needsEmail || ownerEmail.trim() !== '');");
    expect(screen).toMatch(/label=\{words\.erase\} disabled=\{api\.busy \|\| !ownerReady\(entry\)\}/);
    expect(screen).toContain('api.signInParked(uid, ownerPassword, { keepUnsent, email: ownerEmail })');
    expect(screen).toContain('api.discardParked(uid, ownerPassword, ownerEmail)');
  });

  it('M1: la sesión comprueba que el correo escrito sea de la dueña antes de vincular o borrar', () => {
    expect(session).toMatch(/if \(expectUid !== undefined && signedInUid !== expectUid\) \{\s*throw new Error\(`\$\{emailSaved \? SAVED_ACCOUNT_CHANGED : 'Ese correo es de otra cuenta\.'\} No se cambió nada\.`\);/);
    expect(session).toContain('return link(email, password, { keepUnsent: options.keepUnsent, expectUid: uid, emailSaved: saved !== null });');
  });

  it('m4: pedida desde lo apartado, la decisión no ofrece volver a la cuenta en la que ya está ni un formulario que no aparece', () => {
    expect(SWITCH_COPY.stay).toBe('Seguir en la cuenta que usas ahora');
    expect(screen).toContain("const fromParked = asker?.kind === 'parked';");
    expect(screen).toMatch(/\{fromParked \? \(\s*<ActionRow tone="blue" label=\{SWITCH_COPY\.stay\}/);
    expect(screen).toMatch(/\{!fromParked && \(\s*<ActionRows>\s*<ActionRow label=\{SWITCH_COPY\.other\}/);
    // The words say whose work waits: this account's, not «la cuenta anterior».
    expect(SWITCH_COPY.waitingHere('1 clienta', 'b•••@ejemplo.com')).toBe('En este teléfono hay 1 clienta de la cuenta que usas ahora (b•••@ejemplo.com) sin enviar. Solo esa cuenta puede enviarlo.');
    expect(SWITCH_COPY.keepNoteHere).toBe('Sigue solo en este teléfono hasta que vuelvas a entrar con la cuenta que usas ahora.');
    // The heading «Esta cuenta es otra» names the entering account; the body must not call the other one «esta cuenta».
    expect(SWITCH_COPY.waitingHere('1 clienta', null)).not.toMatch(/esta cuenta/i);
    expect(screen).toMatch(/fromParked \? SWITCH_COPY\.waitingHere\(prompt\.unsent, prompt\.account\) : SWITCH_COPY\.waiting\(prompt\.unsent, prompt\.account\)/);
  });

  it('m5: las filas que abren un campo en su lugar no llevan el chevron de «lleva a otra pantalla»', () => {
    expect(screen).not.toMatch(/icon="chevron" label=\{SWITCH_COPY\.(back|parkedOpen)\}/);
  });
});

describe('#262 rerevisión 2 de 262b: textos que no mientan', () => {
  const recoveredOnly = { orders: [], payments: 0, clients: [], quotes: 0, catalog: 0, photos: 0, recovered: 3 };

  it('m4: la fila apartada que solo trae lo perdido al restaurar no promete enviarlo', () => {
    expect(onlyLost(recoveredOnly)).toBe(true);
    expect(onlyLost({ ...recoveredOnly, clients: ['Clienta Ficticia'] })).toBe(false);
    expect(onlyLost({ ...recoveredOnly, recovered: 0 })).toBe(false);
    const lost = parkedWords(true);
    const line = lost.line('3 cosas perdidas al restaurar', 'a•••@ejemplo.com', '11 de diciembre');
    expect(line).toBe('De a•••@ejemplo.com, desde el 11 de diciembre: 3 cosas perdidas al restaurar. Solo esa cuenta puede verlo o borrarlo.');
    expect(lost.enter).toBe('Entrar y verlo');
    expect(lost.erase).toBe('Borrar sin verlo');
    expect(lost.eraseQuestion('3 cosas perdidas al restaurar')).toBe('¿Borrar 3 cosas perdidas al restaurar? Es la única copia que queda.');
    for (const text of [line, lost.enter, lost.erase, lost.eraseQuestion('3 cosas perdidas al restaurar')]) expect(text).not.toMatch(/envia/i);
    // With unsent work in the row, the words stay: that work is sent when she enters.
    const work = parkedWords(false);
    expect(work.enter).toBe(SWITCH_COPY.parkedEnter);
    expect(work.erase).toBe(SWITCH_COPY.erase);
    expect(work.line('1 clienta', null, '11 de diciembre')).toBe(SWITCH_COPY.parked('1 clienta', null, '11 de diciembre'));
    expect(work.eraseQuestion('1 clienta')).toBe(SWITCH_COPY.eraseQuestion('1 clienta'));
    // The screen takes its words from the row, and the session says whether only the lost records wait.
    expect(screen).toContain('const words = parkedWords(entry.onlyLost);');
    expect(screen).toContain('<Body>{words.line(entry.unsent, entry.account, formatShopDate(entry.parkedAt, today))}</Body>');
    expect(screen).toContain('label={words.eraseQuestion(entry.unsent)}');
    expect(screen).toContain('<Text style={[kit.actionRowText, kit.actionRowDanger]}>{words.erase}</Text>');
    expect(session).toContain('onlyLost: onlyLost(summary)');
  });

  it('m5: si solo la cuenta salió del allowlist, la pantalla no dice que se desconectó el teléfono', () => {
    // #402 (review 5): the line under the state comes from savingDetail, which names the state with syncStateName.
    expect(screen).toContain('<Body muted>{saving.detail}</Body>');
    expect(readFileSync(join(__dirname, 'saveStatus.ts'), 'utf8')).toContain('Estado: ${syncStateName({ state: shown, revoked })}.');
    expect(screen).not.toContain('STATE_NAMES');
    const root = readFileSync(join(__dirname, '../nav/Navigator.tsx'), 'utf8');
    // #399: the bar reads the same input as «Guardado y avisos», which carries the revoked scope.
    expect(root).toContain('saveStatus(savingInput(api))');
    expect(readFileSync(join(__dirname, 'useSavingSummary.ts'), 'utf8')).toContain('state: api.report?.state ?? null, revoked: api.report?.revoked ?? null,');
  });
});
