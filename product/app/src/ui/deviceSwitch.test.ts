// #262, Codex review of P-13 variant C: what the account screen draws when another account signs in, read from its source
// because the app has no render tests (the kit needs a phone). Fictitious data only (D-031).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { maskEmail } from '../shell/accountLink';
import { SWITCH_COPY } from './switchCopy';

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
    expect(at('label={SWITCH_COPY.keep}')).toBeLessThan(at('{SWITCH_COPY.keepNote}'));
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
    expect(session).toContain('uid, account: maskEmail(email), canSignIn: email !== null, parkedAt, unsent: describeUnsent(summary),');
    expect(screen).not.toMatch(/summary\.(orders|clients)/);
    expect(screen).not.toMatch(/entry\.email|prompt\.email/);
  });
});

describe('#262 (Codex): erasing parked work', () => {
  it('asks for the owner\'s password first, and the window shows «Conservar» first', () => {
    expect(at('label={SWITCH_COPY.parkedPassword}')).toBeLessThan(at('label={SWITCH_COPY.erase}'));
    expect(screen).toMatch(/disabled=\{api\.busy \|\| ownerPassword === ''\}\s*ref=/);
    expect(at('label: SWITCH_COPY.keepChoice')).toBeLessThan(at('label: SWITCH_COPY.eraseChoice'));
    expect(SWITCH_COPY.keepChoice).toBe('Conservar');
    // The session erases only when that password signs in as the owner of the work.
    expect(session).toContain("if (tokenUid(idToken) !== uid) throw new Error('Esa contraseña es de otra cuenta. No se borró nada.');");
  });
});

describe('#262 (Codex): 320 px wide with text at 200 %', () => {
  it('the e-mail, the button and the erase text can wrap', () => {
    // A long domain wraps at its dots instead of pushing the line past the screen.
    expect(maskEmail('florista@floreria-muy-larga-ficticia.ejemplo.com.mx')?.split('​').length).toBeGreaterThan(3);
    expect(screen).toMatch(/wrapLabel label=\{api\.busy \? 'Entrando…' : SWITCH_COPY\.backEnter\}/);
    expect(screen).toMatch(/wrapLabel label=\{api\.busy \? 'Entrando…' : SWITCH_COPY\.parkedEnter\}/);
    expect(kit).toMatch(/photoMenuText: \{[^}]*flexShrink: 1/);
    expect(kit).toMatch(/actionRowText: \{[^}]*flexShrink: 1/);
    expect(kit).toContain('choices.length * TARGET * Math.max(1, screen.fontScale)');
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
