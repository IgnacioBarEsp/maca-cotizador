// «Más»: what is used now and then — my prices, loading the Excel list, and this phone with the account.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { SessionApi } from '../shell/useSession';
import type { QuoteRecord } from '../quote/repository';
import { ClientsScreen } from './ClientsScreen';
import { DeviceScreen } from './DeviceScreen';
import { ImportScreen } from './ImportScreen';
import { ListItem, Notice, Screen, Title } from './kit';
import { baseFactor, referenceName } from './labels';
import { SettingsScreen } from './SettingsScreen';
import { color, space } from './theme';

type Open = null | 'precios' | 'lista' | 'cuenta' | 'clientes';

export function MoreScreen({ api, header, initialOpen = null, onOpenQuote, onOpenOrder }: {
  api: SessionApi; header: ReactNode; initialOpen?: Open; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void;
}) {
  const [open, setOpen] = useState<Open>(initialOpen);
  const [notice, setNotice] = useState('');
  if (open === 'precios') return <SettingsScreen api={api} onDone={() => setOpen(null)} />;
  if (open === 'lista') return <ImportScreen api={api} onDone={(text) => { setNotice(text); setOpen(null); }} />;
  if (open === 'cuenta') return <DeviceScreen api={api} onDone={() => setOpen(null)} onOpenQuote={onOpenQuote} />;
  if (open === 'clientes') return <ClientsScreen api={api} onBack={() => setOpen(null)} onOpenQuote={onOpenQuote} onOpenOrder={onOpenOrder} />;
  const factors = api.catalog?.factors ?? [];
  const main = baseFactor(factors);
  const linked = api.session?.linkedCode ?? null;
  return (
    <View style={styles.flex}>
      {header}
      <Screen>
        <Title>Más</Title>
        {notice !== '' && <Notice tone="ok">{notice}</Notice>}
        {api.failed.length + api.conflicts.length > 0 && <Notice tone="warn">Hay {api.failed.length + api.conflicts.length} avisos por revisar en «Este teléfono y tu cuenta».</Notice>}
        <View style={styles.list}>
          <ListItem icon="tag" title="Mis precios" detail={main ? `El principal es ${referenceName(main)} (tu costo ×${main.multiplier})` : 'Cómo se calcula cada precio'} onPress={() => setOpen('precios')} />
          <ListItem icon="cotizaciones" title="Clientes" detail="Sus fichas, cotizaciones y pedidos" onPress={() => setOpen('clientes')} />
          <ListItem icon="file" title="Cargar mi lista de Excel" detail="Tus flores e insumos con sus precios, de una vez" onPress={() => { setNotice(''); setOpen('lista'); }} />
          <ListItem icon="lock" title="Este teléfono y tu cuenta" detail={linked ? 'Entraste con tu cuenta' : 'Entra con tu cuenta para compartir con tu socia'} onPress={() => setOpen('cuenta')} />
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  list: { gap: space.sm },
});
