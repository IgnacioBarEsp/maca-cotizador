// Account access, saving state and changes that need review.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { changesPricing } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import type { QuoteRecord } from '../quote/repository';
import { conflictNotice, conflictNoticeAction, failedGroupNotice, failedGroups, failedNoticeAction, recoveredNotice } from './deviceNotices';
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
  const recovered = api.recovered.flatMap((entry) => {
    const line = recoveredNotice(entry);
    return line ? [{ key: `${entry.entity}:${entry.id}`, entity: entry.entity, id: entry.id, line }] : [];
  });

  const dataScope = api.session?.dataScope;
  const inOrders = (entry: (typeof api.failed)[number]) => !!rejectedOrderCapture(entry) || paymentsToReview.has(entry.op.opId);
  const failed = failedGroups(api.failed).map(({ key, entries }) => {
    // It deletes the record only when it answers every notice of it.
    const { entity, entityId, opId } = entries[0]!.op;
    const whole = api.failed.filter(({ op }) => op.entity === entity && op.entityId === entityId).length === entries.length;
    const erased = whole ? api.erasingFailed.get(opId) : undefined;
    const opIds = entries.map(({ op }) => op.opId);
    return { key, entries, erased, opIds, about: [erased ? 'borra' : 'quita', ...opIds].join() };
  });
  const { notices, take, undo } = useDeferredNotices({ active, locked: api.phase !== 'lista', shown: new Map(failed.map(({ key, about }) => [key, about])) });
  const { control, focus } = useControlFocus();
  const takeAway = (key: string, notice: NonNullable<Parameters<typeof take>[1]>) => { take(key, notice); focus(key); };
  const undoLine = (key: string) => {
    const notice = notices.get(key);
    return notice && <UndoLine key={key} text={notice.text} spoken={notice.spoken} controlRef={control(key)} onUndo={() => { undo(key); focus(key); }} />;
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
            {failed.map(({ key, entries, erased, opIds, about }) => {
              const entry = entries[0]!;
              const action = failedNoticeAction(entries, erased);
              return undoLine(key) ?? (
              <View key={key} style={styles.entry}>
                <Body>{failedGroupNotice(entries)}</Body>
                {rejectedOrderCapture(entry) ? <Body muted>Revisa esta captura en Pedidos.</Body>
                  : paymentsToReview.has(entry.op.opId) ? <Body muted>Revisa este pago en Pedidos.</Body>
                  : action.datum !== '' ? <Text style={type.small}>{action.datum}</Text> : null}
                <ActionRows>
                  {entries.some(({ op }) => changesPricing(op.entity, op.fields)) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                  {!inOrders(entry) && <ActionRow ref={control(key)} label={action.label} tone={erased ? 'danger' : 'ink'}
                    onPress={() => takeAway(key, { ...action, about, write: () => api.discardFailed(opIds, { dataScope, erases: !!erased }) })} />}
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
                      onPress={() => takeAway(entry.opId, { ...conflictNoticeAction(entry), about: '', write: () => api.dismissConflict(entry.opId, dataScope) })} />}
                  </ActionRows>
                </View>
              );
            })}
          </View>
        )}

        {/* sync-perdidas M3: what a restore of the account took away stays visible until it is captured again. */}
        {recovered.length > 0 && (
          <View style={styles.section}>
            <Heading>Por volver a capturar</Heading>
            <Body muted>Tu cuenta se restauró a un punto anterior y esto ya no está en ella. Sigue guardado en este teléfono: vuelve a capturarlo si sigue vigente. «Ya lo capturé» solo lo quita de esta lista.</Body>
            {recovered.map(({ key, entity, id, line }) => (
              <View key={key}>
                <Body>{line}</Body>
                <ActionRows>
                  <ActionRow label="Ya lo capturé" onPress={() => { void api.hideRecovered(entity, id, dataScope).catch(() => undefined); }} />
                </ActionRows>
              </View>
            ))}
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
