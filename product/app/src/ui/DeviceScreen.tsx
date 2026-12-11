// Account access, saving state and changes that need review.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { changesPricing } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import type { QuoteRecord } from '../quote/repository';
import { conflictNotice, conflictNoticeAction, failedChangeNotice, failedNoticeAction } from './deviceNotices';
import { ActionRow, ActionRows, BackBar, Body, Button, Field, Heading, Notice, Screen, Title, useBack } from './kit';
import { color, space, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';
import { useDeferredNotices } from './useDeferredNotices';

const STATE_NAMES: Record<string, string> = {
  synced: 'todo está guardado y al día',
  offline: 'sin internet; se envía solo cuando vuelva',
  backoff: 'no hubo respuesta; se vuelve a intentar solo',
  needs_password: 'escribe otra vez tu contraseña para seguir',
  revoked: 'este teléfono se desconectó de la cuenta',
  update_required: 'hay que actualizar la app',
};

export function DeviceScreen({ api, active = true, onDone, onOpenQuote, onOpenPrices }: {
  api: SessionApi; active?: boolean; onDone: () => void; onOpenQuote: (quote: QuoteRecord) => void; onOpenPrices: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  useBack(onDone, api.phase === 'lista');
  const linked = api.session?.linkedCode ?? null;
  const needsLink = !linked || api.report?.state === 'needs_password';
  const quoteFor = (id: string) => api.quoteData?.quotes.find((item) => item.id === id);
  const paymentsToReview = new Set(paymentReviews(api.failed, api.conflicts).map(({ opId }) => opId));

  const dataScope = api.session?.dataScope;
  const { notices, take, undo } = useDeferredNotices({ active, locked: api.phase !== 'lista' });
  const { control, focus } = useControlFocus();
  const takeAway = (opId: string, notice: Parameters<typeof take>[1]) => { take(opId, notice); focus(opId); };
  const undoLine = (opId: string) => {
    const notice = notices.get(opId);
    return notice && <UndoLine key={opId} text={notice.text} spoken={notice.spoken} controlRef={control(opId)} onUndo={() => { undo(opId); focus(opId); }} />;
  };

  const link = async () => {
    const ok = await api.link(email, password);
    if (ok) setPassword('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Ajustes" onPress={onDone} />
      <Screen>
        <Title>Tu cuenta y este teléfono</Title>
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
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

        {/* #204, alternative A: the sections sit on the cream like «Tu cuenta»; their title and rows order them. */}
        {api.failed.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios que no se pudieron guardar</Heading>
            {api.failed.map((entry) => {
              const { opId } = entry.op;
              const erased = api.erasingFailed.get(opId);
              const action = failedNoticeAction(entry, erased);
              const inOrders = !!rejectedOrderCapture(entry) || paymentsToReview.has(opId);
              return undoLine(opId) ?? (
              <View key={opId} style={styles.entry}>
                <Body>{failedChangeNotice(entry)}</Body>
                {rejectedOrderCapture(entry) ? <Body muted>Revisa esta captura en Pedidos.</Body>
                  : paymentsToReview.has(opId) ? <Body muted>Revisa este pago en Pedidos.</Body>
                  : action.datum !== '' ? <Text style={type.small}>{action.datum}</Text> : null}
                <ActionRows>
                  {changesPricing(entry.op.entity, entry.op.fields) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                  {!inOrders && <ActionRow ref={control(opId)} label={action.label} tone={erased ? 'danger' : 'ink'}
                    onPress={() => takeAway(opId, { ...action, write: () => api.discardFailed(opId, { dataScope, erases: !!erased }) })} />}
                </ActionRows>
              </View>
              );
            })}
          </View>
        )}

        {api.conflicts.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios al mismo tiempo</Heading>
            {api.conflicts.map((entry) => {
              const quote = entry.op.entity === 'quote' ? quoteFor(entry.current.id) : undefined;
              return undoLine(entry.opId) ?? (
                <View key={entry.opId} style={styles.entry}>
                  <Body>{conflictNotice(entry)}</Body>
                  {paymentsToReview.has(entry.opId) && <Body muted>Revisa este pago en Pedidos.</Body>}
                  <ActionRows>
                    {quote && <ActionRow label="Abrir cotización" onPress={() => onOpenQuote(quote)} />}
                    {changesPricing(entry.op.entity, entry.op.fields) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                    {!paymentsToReview.has(entry.opId) && <ActionRow ref={control(entry.opId)} label="Entendido"
                      onPress={() => takeAway(entry.opId, { ...conflictNoticeAction(entry), write: () => api.dismissConflict(entry.opId, dataScope) })} />}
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

const styles = StyleSheet.create({
  account: { gap: space.md },
  section: { gap: space.md },
  entry: { gap: space.sm },
});
