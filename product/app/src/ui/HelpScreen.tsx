import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import { openScratchStore, storageLine } from '../platform/store';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Notice, Screen, Title, useBack } from './kit';
import { BowRule } from './OrderKit';
import { color } from './theme';

const PLATFORM_NAMES: Partial<Record<typeof Platform.OS, string>> = { android: 'Android', ios: 'iOS', web: 'Web' };

export function HelpScreen({ api, onDone }: { api: SessionApi; onDone: () => void }) {
  const [contract, setContract] = useState<ContractResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState(false);
  const reviewing = useRef(false);
  const linked = api.session?.linkedCode;
  useBack(onDone, api.phase === 'lista');

  async function review() {
    if (reviewing.current) return;
    reviewing.current = true;
    setRunning(true);
    setProblem(false);
    setContract(null);
    const disposers: Array<() => Promise<void>> = [];
    try {
      setContract(await runContractSuite(async () => {
        const scratch = await openScratchStore();
        disposers.push(scratch.dispose);
        return scratch.store;
      }));
    } catch {
      setProblem(true);
    } finally {
      for (const dispose of disposers) await dispose().catch(() => undefined);
      reviewing.current = false;
      setRunning(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Ajustes" onPress={onDone} />
      <Screen>
        <Title>Ayuda</Title>
        <BowRule />
        {linked && <Body>Código de este teléfono: {linked}</Body>}
        <Body>{storageLine}</Body>
        {api.web && <Body>Funciona sin internet: {api.web.serviceWorker === 'activo' ? 'sí' : `no (${api.web.serviceWorker})`} · Espacio reservado: {api.web.persisted === null ? 'no disponible' : api.web.persisted ? 'sí' : 'no'}</Body>}
        {/* #137 (P-32): the welcome again; it ends with the tip on Cotizar. */}
        <Button variant="quiet" label="Ver la bienvenida otra vez" onPress={api.replayWelcome} />
        <Body muted>Versión 0.6.1 · {PLATFORM_NAMES[Platform.OS] ?? Platform.OS}</Body>
        <Button label={running ? 'Revisando' : 'Revisar que todo guarde bien'} onPress={() => void review()} disabled={running} />
        {problem && <Notice tone="error">No pude revisar la app. Vuelve a intentarlo.</Notice>}
        {contract && <Body>
          {contract.filter((result) => result.ok).length} de {contract.length} revisiones pasan.
          {contract.filter((result) => !result.ok).map((result) => `\n✗ ${result.name}: ${result.error}`).join('')}
        </Body>}
      </Screen>
    </View>
  );
}
