import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import { openScratchStore, storageLine } from '../platform/store';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, ChevronRow, Notice, Screen, TextAction, Title, useBack } from './kit';
import { BowRule } from './OrderKit';
import { color, space, type } from './theme';

const PLATFORM_NAMES: Partial<Record<typeof Platform.OS, string>> = { android: 'Android', ios: 'iOS', web: 'Web' };

export function HelpScreen({ api, onDone, onReplayPrices }: { api: SessionApi; onDone: () => void; onReplayPrices?: () => void }) {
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
        {/* #352 (P-39): «Volver a ver». The welcome ends with the tip on Cotizar (P-32); the price one opens Precios with its
            line from the first step. Neither changes what this phone marked as seen. */}
        <Text style={styles.section} accessibilityRole="header">Volver a ver</Text>
        {/* P-39 round 2 (rule 2): two rows group with air, without dividers; they take another view by its name. */}
        <View>
          <ChevronRow label="Bienvenida" onPress={api.replayWelcome} />
          {onReplayPrices && <ChevronRow label="Cómo sale el precio" onPress={onReplayPrices} />}
        </View>
        <Body muted>Versión 0.6.1 · {PLATFORM_NAMES[Platform.OS] ?? Platform.OS}</Body>
        {/* Rule 4 and table 3: no longer the only action of Ayuda, so it is a text action, not a filled button. */}
        <TextAction label={running ? 'Revisando' : 'Revisar que todo guarde bien'} onPress={() => void review()} disabled={running} />
        {problem && <Notice tone="error">No pude revisar la app. Vuelve a intentarlo.</Notice>}
        {contract && <Body>
          {contract.filter((result) => result.ok).length} de {contract.length} revisiones pasan.
          {contract.filter((result) => !result.ok).map((result) => `\n✗ ${result.name}: ${result.error}`).join('')}
        </Body>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  // P-39 round 2: the section reads as a label, not as a third row of the same serif.
  section: { ...type.strong, color: color.muted, marginTop: space.md },
});
