// El Club Florece de una clienta (#199, P-28; #416, 5.2). En su ficha es un renglón, «Club Florece · 3 de 8»; al tocarlo
// se abre esta hoja con el jardín, el canje y por qué cada pedido sumó o no. Nunca dice importes ni estados (C-04).
// «Deshacer» solo en la última tarjeta y mientras el regalo no se entregue.
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import type { Ring } from '../club/clubFlorece';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';
import type { ClubOfClient } from './useClubFlorece';

const RING = 48;

function RingMark({ ring }: { ring: Ring }) {
  const { c } = useSystem();
  const petal = ring === 'dorado' ? c.brand : c.ink;
  return (
    <View style={[styles.ring, { borderColor: ring === 'vacio' ? c.fieldBorder : petal }, ring === 'vacio' && styles.empty]}>
      {ring !== 'vacio' ? (
        <Svg width={32} height={32} viewBox="0 0 24 24">
          {[0, 72, 144, 216, 288].map((angle) => <Ellipse key={angle} cx={12} cy={6.2} rx={3.4} ry={5} fill={petal} transform={`rotate(${angle} 12 12)`} />)}
          <Circle cx={12} cy={12} r={3} fill={c.bg} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Lo que dice el renglón de la ficha además de «3 de 8», solo cuando hay algo que hacer. */
export function clubRowMeta({ canRedeem, undo }: ClubOfClient['view']): string | undefined {
  return canRedeem ? "Ya puede recibir su d'tallito sorpresa" : undo?.line;
}

export function ClubFloreceSheet({ open, club, orders, onClose }: {
  open: boolean;
  club: ClubOfClient;
  orders: readonly { id: string; title: string }[];
  onClose: () => void;
}) {
  const { c, t } = useSystem();
  const { view, busy, error } = club;
  const motives = orders.flatMap(({ id, title }) => {
    const motive = club.motive(id);
    return motive ? [{ id, title, motive: motive.charAt(0).toUpperCase() + motive.slice(1) }] : [];
  });
  return (
    <SystemSheet open={open} title={view.title} onClose={onClose}
      footer={view.canRedeem ? <SystemButton label="Canjear d'tallito sorpresa" busy={busy} busyLabel="Guardando…" onPress={club.redeem} /> : undefined}>
      <View style={styles.body}>
        {view.undo ? (
          <Notice text={view.undo.line} action={{ label: 'Deshacer', accessibilityLabel: view.undo.label, disabled: busy, onPress: () => club.undo(view.undo!.id) }} />
        ) : null}
        {error ? <Notice tone="terracota" text={error} /> : null}
        <Text style={[t.body, { color: c.ink }]}>{view.count}{view.countRest}</Text>
        <View style={styles.garden} aria-hidden importantForAccessibility="no-hide-descendants">
          {view.rings.map((ring, index) => <RingMark key={index} ring={ring} />)}
        </View>
        <Text style={[t.meta, { color: c.meta }]}>{view.rule}</Text>
        {view.notice ? <Text style={[t.meta, { color: c.meta }]}>{view.notice}</Text> : null}
        {motives.length > 0 ? (
          <View>{motives.map(({ id, title, motive }, index) => <ListRow key={id} title={title} meta={motive} divider={index < motives.length - 1} />)}</View>
        ) : null}
      </View>
    </SystemSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.s12 },
  garden: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s12, maxWidth: RING * 4 + spacing.s12 * 3 },
  ring: { width: RING, height: RING, borderRadius: RING / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  empty: { borderStyle: 'dashed' },
});
