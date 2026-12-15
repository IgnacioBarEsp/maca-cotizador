// P-53 (ronda 9, «Un dato, una letra» y §2.10 de Fable): dentro de una frase, cada importe («$302.07») va en Caslon
// tabular y en `figure`, y el resto de la frase conserva su letra y su color. Nunca se pone `t.money` en la frase entera:
// la pasaría toda a Caslon (QA #410 R2, M1). Se usa como hijo del `<Text>` de la frase.
import { Text } from 'react-native';
import { useSystem } from './SystemProvider';
import type { Palette } from './tokens';

const AMOUNT = /(-?\$\s?\d[\d,]*(?:\.\d+)?)/;

/** Los tramos de una frase: [texto, ¿es un importe?]. «Te cuesta $302.07 · » → [«Te cuesta », no], [«$302.07», sí], [« · », no]. */
export function amountRuns(text: string): Array<[string, boolean]> {
  return text.split(AMOUNT).filter((part) => part !== '').map((part) => [part, AMOUNT.test(part) && /^-?\$/.test(part)]);
}

/** Un importe solo, dentro de una frase: Caslon tabular y `figure`, con el tamaño de la frase. */
export function Amount({ children }: { children: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.money, { color: c.figure }]}>{children}</Text>;
}

/** La palabra que acompaña a un importe («ganas», «te pasas»): Franklin 600 en su color, con el tamaño de la frase. */
export function MoneyWord({ color, children }: { color: string; children: string }) {
  const { t } = useSystem();
  return <Text style={{ fontFamily: t.metaStrong.fontFamily, color }}>{children}</Text>;
}

/**
 * 1A: el color va en la palabra, nunca en la cifra. Justo antes de un importe, «Pagado», «Quedará saldo» y «ganas» van en
 * salvia, y «Falta» y «por cobrar» en ocre; cualquier otra palabra conserva el color de la frase.
 */
const WORD_BEFORE_AMOUNT = /(Quedará saldo|Pagado|ganas|Falta|por cobrar)(\s*)$/;

export function moneyWordTone(word: string): 'salvia' | 'ocre' | null {
  if (/^(Quedará saldo|Pagado|ganas)$/.test(word)) return 'salvia';
  if (/^(Falta|por cobrar)$/.test(word)) return 'ocre';
  return null;
}

/** Una frase con importes dentro: cada importe en Caslon y `figure`; su palabra de dinero en su tono; lo demás, igual. */
export function AmountText({ text }: { text: string }) {
  const { c } = useSystem();
  const runs = amountRuns(text);
  return (
    <>
      {runs.map(([part, amount], index) => {
        if (amount) return <Amount key={index}>{part}</Amount>;
        const word = runs[index + 1]?.[1] ? WORD_BEFORE_AMOUNT.exec(part) : null;
        const tone = word ? moneyWordTone(word[1]!) : null;
        if (!word || !tone) return part;
        return [part.slice(0, word.index), <MoneyWord key={index} color={toneOf(c, tone)}>{word[1]!}</MoneyWord>, word[2]];
      })}
    </>
  );
}

function toneOf(c: Palette, tone: 'salvia' | 'ocre'): string {
  return tone === 'salvia' ? c.salvia : c.ocre;
}
