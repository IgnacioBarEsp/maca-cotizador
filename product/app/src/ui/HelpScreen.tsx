// Ayuda (#416, 5.2): volver a ver la bienvenida, saber dónde vive lo que guarda y comprobar que todo guarde bien. El
// detalle técnico solo sale si esa revisión falla, para mandárselo a quien la ayuda.
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import appConfig from '../../app.json';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import { openScratchStore, storageLine } from '../platform/store';
import type { SessionApi } from '../shell/useSession';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';

const PLATFORM_NAMES: Partial<Record<typeof Platform.OS, string>> = { android: 'Android', ios: 'iOS', web: 'Web' };

export function HelpScreen({ api, backLabel, onBack }: { api: SessionApi; backLabel: string; onBack: () => void }) {
  const { c, t } = useSystem();
  const [checks, setChecks] = useState<ContractResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState(false);
  const reviewing = useRef(false);
  const linked = api.session?.linkedCode;
  const wrong = checks?.filter((result) => !result.ok) ?? [];

  async function review() {
    if (reviewing.current) return;
    reviewing.current = true;
    setRunning(true);
    setProblem(false);
    setChecks(null);
    const disposers: Array<() => Promise<void>> = [];
    try {
      setChecks(await runContractSuite(async () => {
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
    <SettingsPage title="Ayuda" backLabel={backLabel} onBack={onBack}>
      <ListRow title="Volver a ver la bienvenida" onPress={() => api.replayWelcome()} />
      <SettingsGroup title="Lo que guardas">
        <Text style={[t.body, { color: c.ink }]}>{storageLine}</Text>
        {api.web && api.web.serviceWorker !== 'activo' ? <Text style={[t.body, { color: c.ink }]}>Este navegador todavía no abre MACA sin internet.</Text> : null}
        <SystemButton level="secundario" label="Revisar que todo guarde bien" busy={running} busyLabel="Revisando…" onPress={() => void review()} style={styles.check} />
        {problem ? <Notice tone="terracota" text="No pude hacer la revisión. Vuelve a intentarlo." /> : null}
        {checks && wrong.length === 0 ? <Notice tone="salvia" text="Todo guarda bien." /> : null}
        {wrong.length > 0 ? (
          <View style={styles.wrong}>
            <Notice tone="terracota" text="Algo no guarda bien. Manda una captura de esta pantalla a quien te ayuda con MACA." />
            {wrong.map((result) => <Text key={result.name} style={[t.meta, { color: c.meta }]}>{result.name}: {result.error}</Text>)}
          </View>
        ) : null}
      </SettingsGroup>
      <Text style={[t.meta, styles.version, { color: c.meta }]}>{linked && wrong.length > 0 ? `Teléfono ${linked} · ` : ''}Versión {appConfig.expo.version} · {PLATFORM_NAMES[Platform.OS] ?? Platform.OS}</Text>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  check: { marginTop: spacing.s8 },
  wrong: { gap: spacing.s8 },
  version: { paddingTop: spacing.s16 },
});
