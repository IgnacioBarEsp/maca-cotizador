import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SqliteSpikeStore } from '../src/sync/sqlite-spike-store';
import { SimulatedGateway } from '../src/sync/simulated-gateway';
import { SyncEngine } from '../src/sync/sync-engine';
import type { StoreSnapshot } from '../src/sync/types';

const emptySnapshot: StoreSnapshot = { conflicts: [], pendingOperations: [], records: [] };

function recordTitle(entity: string): string {
  const titles: Record<string, string> = {
    order: 'Pedido',
    payment: 'Anotación de pago',
    quote: 'Cotización',
    recipe: 'Ramo / receta',
  };
  return titles[entity] ?? entity;
}

export default function SpikeHomeScreen() {
  const engineRef = useRef<SyncEngine | null>(null);
  const gatewayRef = useRef<SimulatedGateway | null>(null);
  const storeRef = useRef<SqliteSpikeStore | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [message, setMessage] = useState('Preparando la persistencia local…');
  const [snapshot, setSnapshot] = useState<StoreSnapshot>(emptySnapshot);

  const refresh = useCallback(async () => {
    if (engineRef.current) {
      setSnapshot(await engineRef.current.snapshot());
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;

    async function setup() {
      try {
        const store = await SqliteSpikeStore.create();
        const gateway = new SimulatedGateway();
        const engine = new SyncEngine(store, gateway);
        if (!isCurrent) {
          return;
        }
        storeRef.current = store;
        gatewayRef.current = gateway;
        engineRef.current = engine;
        setSnapshot(await engine.snapshot());
        setMessage('SQLite local listo. La conexión que ves es una simulación, no un servidor real.');
        setIsReady(true);
      } catch (error) {
        if (isCurrent) {
          setMessage(error instanceof Error ? error.message : 'No se pudo abrir SQLite.');
        }
      }
    }

    void setup();
    return () => {
      isCurrent = false;
    };
  }, []);

  const run = useCallback(
    async (work: (engine: SyncEngine, gateway: SimulatedGateway) => Promise<string>) => {
      const engine = engineRef.current;
      const gateway = gatewayRef.current;
      if (!engine || !gateway || isWorking) {
        return;
      }
      setIsWorking(true);
      try {
        setMessage(await work(engine, gateway));
        await refresh();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'La prueba no se pudo completar.');
      } finally {
        setIsWorking(false);
      }
    },
    [isWorking, refresh],
  );

  const toggleConnection = (nextValue: boolean) => {
    gatewayRef.current?.setAvailable(nextValue);
    setIsOnline(nextValue);
    setMessage(
      nextValue
        ? 'Conexión simulada disponible. Sincroniza cuando quieras.'
        : 'Modo sin conexión: los cambios se guardan primero en SQLite.',
    );
  };

  const createRecipe = () =>
    run(async (engine) => {
      const currentRecipe = (await engine.snapshot()).records.find((record) => record.id === 'ramo-aurora');
      const nextPrice = Number(currentRecipe?.payload.price ?? 650) + (currentRecipe ? 25 : 0);
      await engine.enqueue({
        actor: currentRecipe ? 'stephanie-demo' : 'mayra-demo',
        entity: 'recipe',
        id: 'ramo-aurora',
        payload: { name: 'Ramo Aurora', price: nextPrice, status: 'demostrativo' },
      });
      return currentRecipe
        ? 'Se ajustó el ramo sin conexión. El servidor ficticio decidirá el último cambio aceptado.'
        : 'Se creó un ramo ficticio y quedó guardado localmente antes de sincronizar.';
    });

  const createQuote = () =>
    run(async (engine) => {
      await engine.enqueue({
        actor: 'mayra-demo',
        entity: 'quote',
        id: 'cotizacion-ana',
        payload: { client: 'Ana', status: 'borrador', total: 650 },
      });
      return 'Cotización demostrativa creada localmente. Las cotizaciones usan revisión para no cambiarse en silencio.';
    });

  const simulateStaleQuote = () =>
    run(async (engine) => {
      await engine.enqueue({
        actor: 'stephanie-demo',
        baseRevision: 0,
        entity: 'quote',
        id: 'cotizacion-ana',
        payload: { client: 'Ana', status: 'confirmada', total: 700 },
      });
      return 'Se dejó lista una edición antigua. Al sincronizar debe quedar como conflicto visible, no sobrescribir la cotización.';
    });

  const addPayment = () =>
    run(async (engine) => {
      const paymentCount = (await engine.snapshot()).records.filter((record) => record.entity === 'payment').length + 1;
      await engine.enqueue({
        actor: paymentCount % 2 === 0 ? 'stephanie-demo' : 'mayra-demo',
        entity: 'payment',
        id: `pago-demo-${paymentCount}`,
        payload: { amount: paymentCount === 1 ? 300 : 350, orderId: 'pedido-ana', type: paymentCount === 1 ? 'anticipo' : 'restante' },
      });
      return 'La anotación de pago se agregó como operación independiente. No procesa cobros reales.';
    });

  const synchronize = () =>
    run(async (engine) => {
      const result = await engine.sync();
      return result.state === 'offline'
        ? `Sin conexión: se conservan ${result.pending} operación(es) en la cola local.`
        : `Sincronización ficticia terminada: ${result.pushed} envío(s), ${result.pulled} registro(s) recibidos y ${result.conflicts} conflicto(s).`;
    });

  const reset = () =>
    run(async () => {
      await storeRef.current?.clear();
      gatewayRef.current = new SimulatedGateway();
      gatewayRef.current.setAvailable(isOnline);
      engineRef.current = new SyncEngine(storeRef.current!, gatewayRef.current);
      return 'Se eliminaron únicamente los datos ficticios guardados por este spike en SQLite.';
    });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        <View style={styles.sheet}>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>MACA · PRUEBA TÉCNICA AISLADA</Text>
            <Text style={styles.title}>Persistencia y sincronización sin datos reales</Text>
            <Text style={styles.lede}>
              Esta pantalla no es el sistema de la florería. Sirve para comprobar el comportamiento que después se usará en catálogo, cotizaciones, pedidos y anotaciones de pago.
            </Text>
          </View>

          <View style={styles.connectionCard}>
            <View style={styles.connectionText}>
              <Text style={styles.cardTitle}>Conexión remota ficticia</Text>
              <Text style={styles.cardBody}>{isOnline ? 'Disponible' : 'Sin conexión'}</Text>
            </View>
            <Switch
              accessibilityLabel="Alternar conexión remota ficticia"
              onValueChange={toggleConnection}
              thumbColor={isOnline ? '#FFFFFF' : '#F4F4F5'}
              trackColor={{ false: '#A1A1AA', true: '#4F46E5' }}
              value={isOnline}
            />
          </View>

          <View style={styles.notice}>
            {isWorking || !isReady ? <ActivityIndicator color="#4338CA" size="small" /> : null}
            <Text style={styles.noticeText} selectable>{message}</Text>
          </View>

          <Text style={styles.sectionTitle}>Acciones de prueba</Text>
          <Text style={styles.sectionHint}>Primero prueba sin conexión y después activa la conexión para sincronizar.</Text>
          <View style={styles.actions}>
            <ActionButton disabled={!isReady || isWorking} label="Crear o ajustar un ramo" onPress={createRecipe} />
            <ActionButton disabled={!isReady || isWorking} label="Crear cotización" onPress={createQuote} />
            <ActionButton disabled={!isReady || isWorking} label="Probar edición antigua de cotización" onPress={simulateStaleQuote} tone="secondary" />
            <ActionButton disabled={!isReady || isWorking} label="Anotar anticipo o restante" onPress={addPayment} tone="secondary" />
            <ActionButton disabled={!isReady || isWorking} label="Sincronizar ahora" onPress={synchronize} tone="primary" />
            <ActionButton disabled={!isReady || isWorking} label="Limpiar datos ficticios" onPress={reset} tone="danger" />
          </View>

          <View style={styles.summary}>
            <SummaryMetric label="Pendientes" value={snapshot.pendingOperations.length} />
            <SummaryMetric label="Conflictos" value={snapshot.conflicts.length} />
            <SummaryMetric label="Registros" value={snapshot.records.length} />
          </View>

          <Text style={styles.sectionTitle}>Estado local de SQLite</Text>
          {snapshot.records.length === 0 ? (
            <Text style={styles.empty}>Aún no hay datos ficticios. Crea una acción sin conexión para ver la cola.</Text>
          ) : (
            snapshot.records.map((record) => (
              <View key={`${record.entity}:${record.id}`} style={styles.record}>
                <Text style={styles.recordTitle}>{recordTitle(record.entity)}</Text>
                <Text style={styles.recordMeta} selectable>
                  {record.id} · revisión {record.revision} · aceptación {record.acceptedSequence ?? 'pendiente'}
                </Text>
                <Text style={styles.recordPayload} selectable>{JSON.stringify(record.payload)}</Text>
              </View>
            ))
          )}

          {snapshot.conflicts.length > 0 ? (
            <View style={styles.conflict}>
              <Text style={styles.conflictTitle}>Conflicto visible</Text>
              {snapshot.conflicts.map((conflict) => (
                <Text key={conflict.operationId} style={styles.conflictText} selectable>
                  {conflict.operationId}: la revisión vigente es {conflict.current.revision}, guardada por {conflict.current.updatedBy}.
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionButton({
  disabled,
  label,
  onPress,
  tone = 'default',
}: {
  disabled: boolean;
  label: string;
  onPress: () => void;
  tone?: 'danger' | 'default' | 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === 'primary' && styles.primaryButton,
        tone === 'secondary' && styles.secondaryButton,
        tone === 'danger' && styles.dangerButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressedButton,
      ]}>
      <Text style={[styles.buttonText, tone === 'primary' && styles.primaryButtonText, tone === 'danger' && styles.dangerButtonText]}>{label}</Text>
    </Pressable>
  );
}

function SummaryMetric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 10 },
  button: { backgroundColor: '#F4F4F5', borderRadius: 12, minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
  buttonText: { color: '#27272A', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  cardBody: { color: '#4338CA', fontSize: 15, fontWeight: '700', marginTop: 4 },
  cardTitle: { color: '#27272A', fontSize: 15, fontWeight: '700' },
  conflict: { backgroundColor: '#FFF7ED', borderColor: '#FDBA74', borderRadius: 14, borderWidth: 1, gap: 6, marginTop: 20, padding: 16 },
  conflictText: { color: '#9A3412', fontSize: 13, lineHeight: 19 },
  conflictTitle: { color: '#9A3412', fontSize: 15, fontWeight: '800' },
  connectionCard: { alignItems: 'center', backgroundColor: '#EEF2FF', borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', marginTop: 24, padding: 16 },
  connectionText: { flexShrink: 1 },
  content: { alignItems: 'center', padding: 16, paddingBottom: 40 },
  dangerButton: { backgroundColor: '#FFF1F2' },
  dangerButtonText: { color: '#BE123C' },
  disabledButton: { opacity: 0.5 },
  empty: { color: '#71717A', fontSize: 14, lineHeight: 20, marginTop: 8 },
  eyebrow: { color: '#4F46E5', fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  hero: { gap: 12 },
  lede: { color: '#52525B', fontSize: 16, lineHeight: 23 },
  metric: { alignItems: 'center', backgroundColor: '#FAFAFA', borderRadius: 12, flex: 1, padding: 12 },
  metricLabel: { color: '#71717A', fontSize: 12, fontWeight: '600', marginTop: 4 },
  metricValue: { color: '#18181B', fontSize: 24, fontWeight: '800' },
  notice: { alignItems: 'flex-start', backgroundColor: '#F8FAFC', borderLeftColor: '#4F46E5', borderLeftWidth: 3, flexDirection: 'row', gap: 10, marginTop: 16, padding: 14 },
  noticeText: { color: '#3F3F46', flex: 1, fontSize: 14, lineHeight: 20 },
  pressedButton: { opacity: 0.75, transform: [{ scale: 0.99 }] },
  primaryButton: { backgroundColor: '#4F46E5' },
  primaryButtonText: { color: '#FFFFFF' },
  record: { backgroundColor: '#FAFAFA', borderColor: '#E4E4E7', borderRadius: 12, borderWidth: 1, gap: 5, marginTop: 10, padding: 14 },
  recordMeta: { color: '#71717A', fontSize: 12 },
  recordPayload: { color: '#3F3F46', fontFamily: 'monospace', fontSize: 12, lineHeight: 18 },
  recordTitle: { color: '#27272A', fontSize: 15, fontWeight: '800' },
  safeArea: { backgroundColor: '#FFFFFF', flex: 1 },
  secondaryButton: { backgroundColor: '#EEF2FF' },
  sectionHint: { color: '#71717A', fontSize: 14, lineHeight: 20, marginBottom: 14, marginTop: 4 },
  sectionTitle: { color: '#18181B', fontSize: 19, fontWeight: '800', marginTop: 28 },
  sheet: { maxWidth: 680, width: '100%' },
  summary: { flexDirection: 'row', gap: 10, marginTop: 22 },
  title: { color: '#18181B', fontSize: 29, fontWeight: '800', letterSpacing: -0.5, lineHeight: 35 },
});
