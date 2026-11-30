import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from './art';
import { Tap, Title, useBack } from './kit';
import { color, radius, space, TARGET, type } from './theme';

export function CatalogMenu({ addLabel, active, onAdd, onImport }: {
  addLabel: string; active: boolean; onAdd: () => void; onImport: () => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useBack(close, active && open);

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.title}><Title>Catálogo</Title></View>
        <Tap instant style={styles.trigger} accessibilityLabel="Menú de Catálogo" expanded={open} onPress={() => setOpen(!open)}>
          <Icon name="mas" />
        </Tap>
      </View>
      {open && <View style={styles.panel}>
        <Tap instant wide style={styles.action} onPress={() => { close(); onAdd(); }} accessibilityLabel={addLabel}>
          <Text style={styles.actionText}>{addLabel}</Text>
          <Icon name="plus" size={16} />
        </Tap>
        <Tap instant wide style={styles.action} onPress={() => { close(); onImport(); }} accessibilityLabel="Cargar desde Excel">
          <Text style={[styles.actionText, styles.importText]}>Cargar desde Excel</Text>
          <Icon name="chevron" size={14} tint={color.goldText} />
        </Tap>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  trigger: { minWidth: TARGET, minHeight: TARGET, alignItems: 'center', justifyContent: 'center' },
  panel: { alignSelf: 'flex-end', width: 248, maxWidth: '100%', backgroundColor: color.paper,
    borderRadius: radius.md, borderWidth: 1, borderColor: color.lineOnCream },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm,
    minHeight: TARGET, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.md },
  actionText: { ...type.strong, flexShrink: 1 },
  importText: { color: color.goldText },
});
