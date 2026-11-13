// Device: link with the allowlisted account, sync state, rejected changes and conflicts, browser storage and the
// on-device contract suite used by the manual tests (task 6.4).
import { useState } from 'react';
import { Platform } from 'react-native';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import type { SessionApi } from '../shell/useSession';
import { describeProblem } from '../catalog/repository';
import { openScratchStore, storageLabel } from '../platform/store';
import { Body, Button, Card, Field, Heading, Notice, Row, Screen, Title } from './kit';

const STATE_NAMES: Record<string, string> = {
  synced: 'al día',
  offline: 'sin conexión; se reintenta sola',
  backoff: 'el servidor no respondió; se reintenta sola',
  needs_password: 'hay que volver a vincular',
  revoked: 'dispositivo revocado',
  update_required: 'hay que actualizar la app',
};

const ENTITY_NAMES: Record<string, string> = { material: 'material', model: 'modelo', setting: 'ajustes' };

export function DeviceScreen({ api }: { api: SessionApi }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [contract, setContract] = useState<ContractResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const linked = api.session?.linkedCode ?? null;
  const needsLink = !linked || api.report?.state === 'needs_password';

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
    <Screen>
      <Title>Dispositivo</Title>
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      <Card>
        <Heading>Vínculo</Heading>
        {linked && <Body>Vinculado como {linked}.</Body>}
        {!linked && <Notice tone="warn">Modo local sin vincular: lo que captures se queda solo aquí y se borra al vincular.</Notice>}
        {needsLink ? (
          <>
            <Field label="Correo de la cuenta" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={() => void link()} />
            <Button label={api.busy ? 'Vinculando…' : linked ? 'Volver a vincular' : 'Vincular'} onPress={() => void link()} disabled={api.busy || email.trim() === '' || password === ''} />
          </>
        ) : (
          <Button label="Sincronizar ahora" onPress={() => void api.sync()} />
        )}
        <Body muted>
          Pendientes por enviar: {api.pending}
          {api.report ? ` · Última sincronización: ${STATE_NAMES[api.report.state] ?? api.report.state}` : ''}
        </Body>
        <Body muted>Datos guardados en el {storageLabel}.</Body>
      </Card>

      {api.failed.length > 0 && (
        <Card>
          <Heading>Cambios que el servidor rechazó</Heading>
          <Body muted>Se muestra lo que tiene el servidor. Corrige el registro y vuelve a guardarlo, y descarta el aviso.</Body>
          {api.failed.map((entry) => (
            <Row key={entry.op.opId}>
              <Body>
                {ENTITY_NAMES[entry.op.entity] ?? entry.op.entity} “{String(entry.record?.fields.name ?? entry.op.fields.name ?? entry.op.entityId)}”: {entry.reason.startsWith('bad_fields') ? describeProblem(entry.reason) : entry.reason}
              </Body>
              <Button compact variant="secondary" label="Descartar" onPress={() => void api.discardFailed(entry.op.opId)} />
            </Row>
          ))}
        </Card>
      )}

      {api.conflicts.length > 0 && (
        <Card>
          <Heading>Conflictos</Heading>
          {api.conflicts.map((entry) => (
            <Row key={entry.opId}>
              <Body>
                {ENTITY_NAMES[entry.op.entity] ?? entry.op.entity}: la otra cuenta lo cambió antes; se conservó su versión.
              </Body>
              <Button compact variant="secondary" label="Entendido" onPress={() => void api.dismissConflict(entry.opId)} />
            </Row>
          ))}
        </Card>
      )}

      {api.web && (
        <Card>
          <Heading>Navegador</Heading>
          <Body>Funciona sin conexión: {api.web.serviceWorker === 'activo' ? 'sí' : `no (${api.web.serviceWorker})`}</Body>
          <Body>Almacenamiento persistente: {api.web.persisted === null ? 'no disponible' : api.web.persisted ? 'concedido' : 'no concedido'}</Body>
          {api.web.ios && !api.web.standalone && (
            <Notice tone="warn">En iPhone, agrega esta página a la pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: solo así se conserva lo que guardas sin conexión.</Notice>
          )}
        </Card>
      )}

      <Card>
        <Heading>Diagnóstico</Heading>
        <Button variant="secondary" label={running ? 'Probando…' : 'Probar el almacenamiento'} onPress={() => void runContract()} disabled={running} />
        {contract && (
          <Body>
            {contract.filter((result) => result.ok).length} de {contract.length} pruebas del almacenamiento pasan.
            {contract.filter((result) => !result.ok).map((result) => `\n✗ ${result.name}: ${result.error}`).join('')}
          </Body>
        )}
        <Body muted>Versión 0.1.0 · {Platform.OS}</Body>
      </Card>
    </Screen>
  );
}
