// «Resultados» (#66, #416): se lee desde Ajustes, fuera del camino de los pedidos. No escribe nada ni muestra tiempos
// (D-052). La temporada elegida vive mientras la pantalla está abierta.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type Season, type SeasonOrderGroup } from '../../../shared/src/domain/season-report';
import { formatMoney, formatShopDate } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { formatSpecialDate } from '../specialDates/dates';
import { useBack } from './back';
import {
  defaultSeason, GROUP_NAMES, readOtherSeason, SEASON_KINDS, SEASON_NAMES, seasonOrdersOf, seasonResultsView, type SeasonKind,
} from './seasonResults';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { EmptyState } from './system/EmptyState';
import { ListRow } from './system/ListRow';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';
import { useQuoteClock } from '../quote/useQuoteClock';

type Problem = { text: string; at: 'from' | 'to' };

export function SeasonResultsScreen({ api, today, backLabel, onBack, onOpen, onQuote }: {
  api: SessionApi; today?: Date; backLabel: string; onBack: () => void; onOpen: (id: string) => void; onQuote: () => void;
}) {
  const { c, t } = useSystem();
  const clock = useQuoteClock();
  const now = today ?? clock;
  const [season, setSeason] = useState<Season>(() => defaultSeason(now));
  const [group, setGroup] = useState<SeasonOrderGroup | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null);
  const orders = api.orderData?.orders ?? [];
  const view = seasonResultsView(orders, api.quoteData?.quotes ?? [], season, now);
  useBack(() => setGroup(null), api.phase === 'lista' && group !== null);

  if (group) {
    return (
      <SettingsPage title={GROUP_NAMES[group]} backLabel="Resultados" onBack={() => setGroup(null)}>
        <Text style={[t.body, { color: c.meta }]}>{view.name} · {view.dates}</Text>
        <View>
          {seasonOrdersOf(orders, season, now, group).map((order) => {
            const day = formatShopDate(order.deliveryDate, now);
            return <ListRow key={order.id} title={order.description} meta={[day, order.folio]} value={formatMoney(order.totalCents)}
              accessibilityLabel={`Ver pedido ${order.folio}, ${order.description}, ${day}, ${formatMoney(order.totalCents)}`} onPress={() => onOpen(order.id)} />;
          })}
        </View>
      </SettingsPage>
    );
  }

  const choose = (kind: SeasonKind) => {
    if (kind !== 'otra') { setSeason({ kind }); return; }
    if (season.kind === 'otra') { setFrom(dayWords(season.start)); setTo(dayWords(season.end)); }
    setProblem(null);
    setChoosing(true);
  };
  const done = () => {
    const read = readOtherSeason(from, to, now);
    if ('problem' in read) { setProblem({ text: read.problem, at: read.at }); return; }
    setSeason(read);
    setChoosing(false);
  };

  return (
    <SettingsPage title="Resultados" backLabel={backLabel} onBack={onBack}>
      <View style={styles.seasons} accessibilityRole="radiogroup" accessibilityLabel="Temporada">
        {SEASON_KINDS.map((kind) => (
          <Chip key={kind} role="radio" label={SEASON_NAMES[kind]} selected={season.kind === kind} onPress={() => choose(kind)} />
        ))}
      </View>
      <Text style={[t.body, { color: c.meta }]}>{view.dates}</Text>
      {view.empty ? (
        <EmptyState kind="primer-uso" title="Sin pedidos en estas fechas" body="Prueba con otras fechas o cotiza un ramo." action={{ label: 'Cotizar un ramo', onPress: onQuote }} />
      ) : (
        <>
          <SettingsGroup title="Vendido">
            <View accessible accessibilityLabel={view.sold}>
              <Text style={[t.money, { color: c.ink }]}>{view.soldAmount}</Text>
              <Text style={[t.body, { color: c.meta }]}>{view.soldCount}</Text>
            </View>
          </SettingsGroup>
          <SettingsGroup title="Pedidos">
            <View>
              {view.rows.map((row) => <ListRow key={row.group} title={row.label} value={row.count === undefined ? undefined : String(row.count)} accessibilityLabel={row.accessibilityLabel}
                onPress={() => setGroup(row.group)} />)}
            </View>
          </SettingsGroup>
          <SettingsGroup title="Cotizaciones aceptadas">
            <Text accessibilityLabel={view.quotes.accessibilityLabel} style={[t.body, { color: c.ink }]}>{view.quotes.text}</Text>
          </SettingsGroup>
        </>
      )}
      <SystemSheet open={choosing} title="Otras fechas" onClose={() => setChoosing(false)} footer={<SystemButton label="Ver resultados" onPress={done} />}>
        <SystemField label="Entregas desde" value={from} placeholder="20 de febrero" error={problem?.at === 'from' ? problem.text : null}
          onChangeText={(text) => { setFrom(text); setProblem(null); }} />
        <SystemField label="Hasta" value={to} placeholder="3 de marzo" error={problem?.at === 'to' ? problem.text : null}
          onChangeText={(text) => { setTo(text); setProblem(null); }} onSubmitEditing={done} />
      </SystemSheet>
    </SettingsPage>
  );
}

function dayWords(iso: string): string {
  return formatSpecialDate(Number(iso.slice(5, 7)), Number(iso.slice(8, 10)));
}

const styles = StyleSheet.create({ seasons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 } });
