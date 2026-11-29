// «Este teléfono y tu cuenta»: entering with the account so the partner sees the same catalog, the saving state in
// plain words, changes the server did not accept, and a technical help section for the manual tests (task 6.4).
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import type { QuoteRecord } from '../quote/repository';
import { openScratchStore, storageLabel } from '../platform/store';
import { conflictNotice, failedChangeNotice } from './deviceNotices';
import { BackBar, Body, Button, Card, Field, Heading, Notice, Row, Screen, Title, useBack } from './kit';
import { color } from './theme';

const STATE_NAMES: Record<string, string> = {
  synced: 'todo está guardado y al día',
  offline: 'sin internet; se envía solo cuando vuelva',
  backoff: 'no hubo respuesta; se vuelve a intentar solo',
  needs_password: 'escribe otra vez tu contraseña para seguir',
  revoked: 'este teléfono se desconectó de la cuenta',
  update_required: 'hay que actualizar la app',
};

export function DeviceScreen({ api, onDone, onOpenQuote }: { api: SessionApi; onDone: () => void; onOpenQuote: (quote: QuoteRecord) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [contract, setContract] = useState<ContractResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [technical, setTechnical] = useState(false);
  useBack(onDone, api.phase === 'lista');
  const linked = api.session?.linkedCode ?? null;
  const needsLink = !linked || api.report?.state === 'needs_password';
  const quoteFor = (id: string) => api.quoteData?.quotes.find((item) => item.id === id);
  const paymentsToReview = new Set(paymentReviews(api.failed, api.conflicts).map(({ opId }) => opId));

  const link = async () => {
    const ok = await api.link(email, password);
    if (ok) setPassword('');
  };

  const runContract = async () => {
    setRunning(true);
    const disposers: Array<() => Promise<void>> = [];
    try {
      const results = await runContractSuite(async () => {
        const scratch = await openScratchStore();
        disposers.push(scratch.dispose);
        return scratch.store;
      });
      setContract(results);
    } finally {
      for (const dispose of disposers) await dispose().catch(() => undefined);
      setRunning(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Más" onPress={onDone} />
      <Screen>
        <Title>Este teléfono y tu cuenta</Title>
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        <Card>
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
              <Button label={api.busy ? 'Entrando…' : 'Entrar con mi cuenta'} onPress={() => void link()} disabled={api.busy || email.trim() === '' || password === ''} />
            </>
          ) : (
            <Button variant="secondary" icon="cloud" label="Guardar todo ahora" onPress={() => void api.sync()} />
          )}
          <Body muted>
            {api.pending === 0 ? 'No hay nada pendiente.' : `${api.pending} ${api.pending === 1 ? 'cambio' : 'cambios'} por enviar.`}
            {api.report ? ` Estado: ${STATE_NAMES[api.report.state] ?? api.report.state}.` : ''}
          </Body>
        </Card>

        {api.failed.length > 0 && (
          <Card>
            <Heading>Cambios que no se pudieron guardar</Heading>
            <Body muted>Se quedó lo que ya estaba guardado. Revisa cada aviso antes de quitarlo.</Body>
            {api.failed.map((entry) => (
              <Row key={entry.op.opId}>
                <Body>{failedChangeNotice(entry)}</Body>
                {rejectedOrderCapture(entry) ? <Body muted>Revisa esta captura en Pedidos.</Body>
                  : paymentsToReview.has(entry.op.opId) ? <Body muted>Revisa este pago en Pedidos.</Body>
                  : <Button compact variant="secondary" label="Quitar aviso" onPress={() => void api.discardFailed(entry.op.opId)} />}
              </Row>
            ))}
          </Card>
        )}

        {api.conflicts.length > 0 && (
          <Card>
            <Heading>Cambios al mismo tiempo</Heading>
            {api.conflicts.map((entry) => {
              const quote = entry.op.entity === 'quote' ? quoteFor(entry.current.id) : undefined;
              return (
                <Row key={entry.opId}>
                  <Body>{conflictNotice(entry)}</Body>
                  {quote && <Button compact variant="secondary" label="Abrir cotización" onPress={() => onOpenQuote(quote)} />}
                  {paymentsToReview.has(entry.opId) ? <Body muted>Revisa este pago en Pedidos.</Body>
                    : <Button compact variant="secondary" label="Entendido" onPress={() => void api.dismissConflict(entry.opId)} />}
                </Row>
              );
            })}
          </Card>
        )}

        {api.web?.ios && !api.web.standalone && (
          <Notice tone="warn">En iPhone, agrega esta página a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: así se conserva lo que guardas sin internet.</Notice>
        )}

        <Button variant="quiet" label={technical ? 'Ocultar ayuda técnica' : 'Ayuda técnica'} onPress={() => setTechnical(!technical)} />
        {technical && (
          <Card>
            <Body muted>Para revisar la app junto con quien la hizo.</Body>
            {linked && <Body muted>Código de este teléfono: {linked}</Body>}
            <Body muted>Datos guardados en el {storageLabel}.</Body>
            {api.web && <Body muted>Funciona sin internet: {api.web.serviceWorker === 'activo' ? 'sí' : `no (${api.web.serviceWorker})`} · Espacio reservado: {api.web.persisted === null ? 'no disponible' : api.web.persisted ? 'sí' : 'no'}</Body>}
            <Button variant="secondary" label={running ? 'Revisando…' : 'Revisar que todo guarde bien'} onPress={() => void runContract()} disabled={running} />
            {contract && (
              <Body>
                {contract.filter((result) => result.ok).length} de {contract.length} revisiones pasan.
                {contract.filter((result) => !result.ok).map((result) => `\n✗ ${result.name}: ${result.error}`).join('')}
              </Body>
            )}
            <Body muted>Versión 0.3.0 · {Platform.OS}</Body>
          </Card>
        )}
      </Screen>
    </View>
  );
}
