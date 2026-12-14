// Club Florece on the client's profile (#199, P-28 «A3 con cambios»): the 2 × 4 card on flat cream.
// Rings 0 to 7 in ink with a cream centre; gold only at 8 of 8 (Minor 7). Empty rings dashed in clientEditable (Minor 6).
// «Deshacer» only for the latest card with a known gift that was not delivered (Minor 4); no help line under it (Minor 3).
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import type { ClubView, Ring } from '../club/clubFlorece';
import { Button, Notice, Tap } from './kit';
import { color, fontAssets, space, TARGET, type } from './theme';

const RING = 44;

function Flower({ gold }: { gold: boolean }) {
  const petal = gold ? color.gold : color.ink;
  return <Svg width={30} height={30} viewBox="0 0 24 24">
    {[0, 72, 144, 216, 288].map((angle) => (
      <Ellipse key={angle} cx={12} cy={6.2} rx={3.4} ry={5} fill={petal} transform={`rotate(${angle} 12 12)`} />
    ))}
    <Circle cx={12} cy={12} r={3} fill={color.cream} />
  </Svg>;
}

function RingMark({ ring }: { ring: Ring }) {
  return <View style={[styles.ring, ring === 'vacio' && styles.empty, ring === 'dorado' && styles.goldRing]}>
    {ring !== 'vacio' && <Flower gold={ring === 'dorado'} />}
  </View>;
}

export function ClubFloreceCard({ view, busy, error, onRedeem, onUndo }: {
  view: ClubView;
  busy: boolean;
  error: string | null;
  onRedeem: () => void;
  onUndo: (id: string) => void;
}) {
  return (
    <View testID="club-florece" accessibilityRole="summary" accessibilityLabel={view.label} style={styles.card}>
      {view.undo && <View accessibilityLiveRegion="polite" style={styles.undo}>
        <Text style={styles.undoLine}>{view.undo.line}</Text>
        <Tap accessibilityLabel={`Deshacer canje de la ${view.undo.line.replace(' canjeada', '').toLowerCase()}`}
          disabled={busy} onPress={() => onUndo(view.undo!.id)} style={styles.undoTap} instant>
          <Text style={styles.undoText}>Deshacer</Text>
        </Tap>
      </View>}
      <Text style={styles.title}>{view.title}</Text>
      <Text style={[styles.detail, view.full && styles.goldText]}>
        <Text style={[styles.count, view.full && styles.goldText]}>{view.count}</Text>{view.countRest}
      </Text>
      <View style={styles.grid} aria-hidden importantForAccessibility="no-hide-descendants">
        {view.rings.map((ring, index) => <RingMark key={index} ring={ring} />)}
      </View>
      <Text style={[styles.detail, view.full && styles.inkText]}>{view.rule}</Text>
      {view.notice && <Text style={styles.detail}>{view.notice}</Text>}
      {view.canRedeem && <Button label="Canjear d'tallito sorpresa" onPress={onRedeem} busy={busy} style={styles.redeem} />}
      {error && <Notice tone="error">{error}</Notice>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: space.xl, gap: space.xs },
  undo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: space.md, marginBottom: space.sm },
  undoLine: { ...type.body, color: color.ink, flexShrink: 1 },
  undoTap: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.sm },
  undoText: { ...type.strong, color: color.blue },
  title: { ...type.heading },
  count: { fontFamily: fontAssets.serif, fontSize: 17, color: color.ink },
  detail: { ...type.small },
  goldText: { color: color.goldText },
  inkText: { color: color.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginVertical: space.sm, maxWidth: RING * 4 + space.md * 3 },
  ring: { width: RING, height: RING, borderRadius: RING / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: color.ink },
  empty: { borderStyle: 'dashed', borderColor: color.clientEditable },
  goldRing: { borderColor: color.gold },
  redeem: { marginTop: space.sm },
});
