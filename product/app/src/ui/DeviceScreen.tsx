// Account access, saving state and changes that need review.
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { changesPricing } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import { describeUnsent } from '../shell/accountLink';
import type { SessionApi } from '../shell/useSession';
import type { QuoteRecord } from '../quote/repository';
import { conflictNotice, failedChangeNotice } from './deviceNotices';
import { ActionRow, ActionRows, BackBar, Body, Button, ConfirmWindow, Field, Heading, Notice, Screen, Title, useBack, styles as kit } from './kit';
import { color, space } from './theme';

const STATE_NAMES: Record<string, string> = {
  synced: 'todo está guardado y al día',
  offline: 'sin internet; se envía solo cuando vuelva',
  backoff: 'no hubo respuesta; se vuelve a intentar solo',
  needs_password: 'escribe otra vez tu contraseña para seguir',
  revoked: 'este teléfono se desconectó de la cuenta',
  update_required: 'hay que actualizar la app',
};

export function DeviceScreen({ api, onDone, onOpenQuote, onOpenPrices }: {
  api: SessionApi; onDone: () => void; onOpenQuote: (quote: QuoteRecord) => void; onOpenPrices: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // P-13: the previous account's password, to go back to it and send its work.
  const [previousEmail, setPreviousEmail] = useState('');
  const [previousPassword, setPreviousPassword] = useState('');
  // P-13: a linked phone shows the sign-in again when the florist chooses to send work kept aside.
  const [switching, setSwitching] = useState(false);
  const [confirmParked, setConfirmParked] = useState<string | null>(null);
  const parkedRows = useRef(new Map<string, View>()).current;
  useBack(onDone, api.phase === 'lista');
  const linked = api.session?.linkedCode ?? null;
  const needsLink = !linked || api.report?.state === 'needs_password' || switching;
  const prompt = api.switchPrompt;
  // The switch question is drawn below with what waits; the same words on top would say it twice.
  const showMessage = api.message !== '' && !(prompt && api.message.startsWith('Esta cuenta es otra'));
  const quoteFor = (id: string) => api.quoteData?.quotes.find((item) => item.id === id);
  const paymentsToReview = new Set(paymentReviews(api.failed, api.conflicts).map(({ opId }) => opId));

  const link = async (keepUnsent = false) => {
    const ok = await api.link(email, password, { keepUnsent });
    if (ok) {
      setPassword('');
      setSwitching(false);
    }
  };
  const goBack = async () => {
    const ok = await api.link(prompt?.email ?? previousEmail, previousPassword);
    if (ok) {
      setPreviousPassword('');
      setPassword('');
    }
  };
  const since = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Ajustes" onPress={onDone} />
      <Screen>
        <Title>Tu cuenta y este teléfono</Title>
        {showMessage && <Notice tone="error">{api.message}</Notice>}
        <View style={styles.account}>
          <Heading>Tu cuenta</Heading>
          {linked ? (
            <Body>Entraste con tu cuenta. Lo que guardes aquí también lo ve tu socia.</Body>
          ) : (
            <Notice tone="warn">Todavía no entras con tu cuenta: lo que guardes se queda solo en este teléfono, y se reemplaza con lo de la cuenta cuando entres.</Notice>
          )}
          {needsLink ? (
            <>
              <Field label="Correo de tu cuenta" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
              <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={() => void link()} />
              <Button variant="outline" label={api.busy ? 'Entrando…' : 'Entrar con mi cuenta'} onPress={() => void link()} disabled={api.busy || email.trim() === '' || password === ''} />
              {/* #262, P-13 (alternative C): another account never erases the previous account's work. The main way out goes
                  back to that account and sends it; the other keeps it on this phone, apart, until that account signs in. */}
              {prompt && (
                <View style={styles.section}>
                  <Heading>Esta cuenta es otra</Heading>
                  <Body>En este teléfono hay trabajo de la cuenta anterior que no llegó a la nube:</Body>
                  <UnsentList summary={prompt.summary} />
                  <Body muted>{prompt.email ? `De ${prompt.email}. ` : ''}Solo esa cuenta puede enviarlo.</Body>
                  {!prompt.email && <Field label="Correo de esa cuenta" value={previousEmail} onChangeText={setPreviousEmail} autoCapitalize="none" keyboardType="email-address" />}
                  <Field label="Contraseña de esa cuenta" value={previousPassword} onChangeText={setPreviousPassword} secureTextEntry onSubmitEditing={() => void goBack()} />
                  <Button variant="outline" label={api.busy ? 'Entrando…' : 'Volver a esa cuenta y enviarlo'} onPress={() => void goBack()}
                    disabled={api.busy || previousPassword === '' || (!prompt.email && previousEmail.trim() === '')} />
                  <ActionRows>
                    <ActionRow tone="blue" label="Dejarlo aquí y entrar con esta cuenta" onPress={() => void link(true)} disabled={api.busy || email.trim() === '' || password === ''} />
                  </ActionRows>
                </View>
              )}
            </>
          ) : (
            <ActionRows>
              <ActionRow icon="cloud" label="Guardar todo ahora" onPress={() => void api.sync()} />
            </ActionRows>
          )}
          <Body muted>
            {api.pending === 0 ? 'No hay nada pendiente.' : `${api.pending} ${api.pending === 1 ? 'cambio' : 'cambios'} por enviar.`}
            {api.report ? ` Estado: ${STATE_NAMES[api.report.state] ?? api.report.state}.` : ''}
          </Body>
        </View>

        {/* P-13: work of other accounts kept on this phone. Only that account can send it; erasing it asks first. */}
        {api.parked.length > 0 && (
          <View style={styles.section}>
            <Heading>Sin enviar, solo en este teléfono</Heading>
            {api.parked.map((entry) => (
              <View key={entry.uid} style={styles.entry}>
                <Body>
                  {`De ${entry.email ?? 'otra cuenta'}, desde el ${since(entry.parkedAt)}: ${describeUnsent(entry.summary)}. Solo esa cuenta puede enviarlo.`}
                </Body>
                <ActionRows>
                  <ActionRow tone="blue" icon="chevron" label="Entrar con esa cuenta para enviarlo"
                    onPress={() => { setEmail(entry.email ?? ''); setPassword(''); setSwitching(true); }} />
                  <ActionRow tone="danger" label="Borrar lo que no se envió" disabled={api.busy}
                    ref={(row) => { if (row) parkedRows.set(entry.uid, row); }} onPress={() => setConfirmParked(entry.uid)} />
                </ActionRows>
                <ConfirmWindow open={confirmParked === entry.uid} anchor={() => parkedRows.get(entry.uid)} side="above" disabled={api.busy}
                  label={`¿Borrar ${describeUnsent(entry.summary)}? No llegan a ninguna cuenta.`}
                  raised={<View style={kit.actionRow}><Text style={[kit.actionRowText, kit.actionRowDanger]}>Borrar lo que no se envió</Text></View>}
                  choices={[{ label: 'Borrar de este teléfono', danger: true, onPress: () => void api.discardParked(entry.uid) }]}
                  onClose={() => setConfirmParked(null)} />
              </View>
            ))}
          </View>
        )}

        {/* #262 (M3): what a restore of the account took away, kept here to capture again. */}
        {api.recovered.length > 0 && (
          <View style={styles.section}>
            <Heading>Se perdió al restaurar tu cuenta</Heading>
            <Body muted>Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.</Body>
            {api.recovered.map((entry) => (
              <View key={`${entry.entity}:${entry.id}`} style={styles.entry}>
                <Body>{entry.label}</Body>
                <ActionRows>
                  <ActionRow label="Ya lo volví a capturar" disabled={api.busy} onPress={() => void api.dismissRecovered(entry.entity, entry.id)} />
                </ActionRows>
              </View>
            ))}
          </View>
        )}

        {/* #204, alternative A: the sections sit on the cream like «Tu cuenta»; their title and rows order them. */}
        {api.failed.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios que no se pudieron guardar</Heading>
            <Body muted>Se quedó lo que ya estaba guardado. Revisa cada aviso antes de quitarlo.</Body>
            {api.failed.map((entry) => (
              <View key={entry.op.opId} style={styles.entry}>
                <Body>{failedChangeNotice(entry)}</Body>
                {rejectedOrderCapture(entry) ? <Body muted>Revisa esta captura en Pedidos.</Body>
                  : paymentsToReview.has(entry.op.opId) ? <Body muted>Revisa este pago en Pedidos.</Body> : null}
                <ActionRows>
                  {changesPricing(entry.op.entity, entry.op.fields) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                  {!rejectedOrderCapture(entry) && !paymentsToReview.has(entry.op.opId)
                    && <ActionRow label="Quitar aviso" onPress={() => void api.discardFailed(entry.op.opId)} />}
                </ActionRows>
              </View>
            ))}
          </View>
        )}

        {api.conflicts.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios al mismo tiempo</Heading>
            {api.conflicts.map((entry) => {
              const quote = entry.op.entity === 'quote' ? quoteFor(entry.current.id) : undefined;
              return (
                <View key={entry.opId} style={styles.entry}>
                  <Body>{conflictNotice(entry)}</Body>
                  {paymentsToReview.has(entry.opId) && <Body muted>Revisa este pago en Pedidos.</Body>}
                  <ActionRows>
                    {quote && <ActionRow label="Abrir cotización" onPress={() => onOpenQuote(quote)} />}
                    {changesPricing(entry.op.entity, entry.op.fields) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                    {!paymentsToReview.has(entry.opId) && <ActionRow label="Entendido" onPress={() => void api.dismissConflict(entry.opId)} />}
                  </ActionRows>
                </View>
              );
            })}
          </View>
        )}

        {api.web?.ios && !api.web.standalone && (
          <Notice tone="warn">En iPhone, agrega esta página a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: así se conserva lo que guardas sin internet.</Notice>
        )}

      </Screen>
    </View>
  );
}

/** What waits, by kind, with the folios and names that let the florist recognize it (P-13). */
function UnsentList({ summary }: { summary: SessionApi['parked'][number]['summary'] }) {
  const named = (names: string[]) => names.filter(Boolean).join(', ');
  const lines: [string, string][] = [
    [summary.orders.length === 1 ? '1 pedido' : `${summary.orders.length} pedidos`, named(summary.orders)],
    [summary.payments === 1 ? '1 pago' : `${summary.payments} pagos`, ''],
    [summary.clients.length === 1 ? '1 clienta' : `${summary.clients.length} clientas`, named(summary.clients)],
    [summary.quotes === 1 ? '1 cotización' : `${summary.quotes} cotizaciones`, ''],
    [summary.catalog === 1 ? '1 cambio de precios' : `${summary.catalog} cambios de precios`, ''],
    [summary.photos === 1 ? '1 foto' : `${summary.photos} fotos`, ''],
  ].filter(([label]) => !(label ?? '').startsWith('0 ')) as [string, string][];
  return (
    <View style={styles.entry}>
      {lines.map(([label, detail]) => (
        <View key={label}>
          <Body>{label}</Body>
          {detail !== '' && <Body muted>{detail}</Body>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  account: { gap: space.md },
  section: { gap: space.md },
  entry: { gap: space.sm },
});
