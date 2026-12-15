// P-53 (ronda 9, «Un dato, una letra» y §2.10 de Fable): dentro de una frase, cada importe («$302.07») va en Caslon
// tabular y en `figure`, y el resto de la frase conserva su letra y su color. Nunca se pone `t.money` en la frase entera:
// la pasaría toda a Caslon (QA #410 R2, M1). Se usa como hijo del `<Text>` de la frase.
import { Text } from 'react-native';
import { useSystem } from './SystemProvider';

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

/** Una frase con importes dentro: cada importe en Caslon y `figure`; lo demás, como la frase que lo contiene. */
export function AmountText({ text }: { text: string }) {
  return <>{amountRuns(text).map(([part, amount], index) => (amount ? <Amount key={index}>{part}</Amount> : part))}</>;
}
