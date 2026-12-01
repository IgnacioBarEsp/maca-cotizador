import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { clientHistoryDate, clientSince, possiblyIncompleteFigures, type ClientRelationship } from '../quote/clientRelationship';
import { searchClients, type ClientRecord } from '../quote/repository';
import { Icon } from './art';
import { ChevronRow, Empty, SearchBox, Tap } from './kit';
import { previewRows } from './longList';
import { GoldDrawing } from './OrderKit';
import { color, fontAssets, space, TARGET } from './theme';

export type ClientEditField = 'name' | 'notes';

const listNameLineHeight = 24;
const nativeListNameLimit = Platform.select({
  native: { numberOfLines: 2, ellipsizeMode: 'clip' as const },
});

function RelationshipBow() {
  return <GoldDrawing kind="bow" size={22} />;
}

export function ClientList({ title, clients, relationship, query, onSearch, onOpen, onNew }: {
  title?: string;
  clients: ClientRecord[];
  relationship: ClientRelationship;
  query: string;
  onSearch: (query: string) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const found = searchClients(clients, query);
  const add = <Tap accessibilityLabel="Agregar clienta" onPress={onNew} style={styles.plus}>
    <Icon name="plus" size={22} />
  </Tap>;
  return (
    <View style={styles.list}>
      {title && <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.listTitle}>{title}</Text>
        {add}
      </View>}
      <SearchBox plain value={query} onChangeText={onSearch} placeholder="Buscar por nombre" accessibilityLabel="Buscar por nombre o teléfono" />
      {relationship.unreadableWithoutClient && <Text style={styles.detail} accessibilityLiveRegion="polite">{possiblyIncompleteFigures}</Text>}
      {found.length === 0 && <Empty title={query.trim() ? 'No encontramos a nadie con esa búsqueda' : 'Todavía no hay clientes'} art={null} />}
      {found.map((client, index) => {
        const { listDatum, level } = relationship.figures(client.id);
        const atHome = level === 'Clienta de casa';
        return (
          <Tap key={client.id} wide onPress={() => onOpen(client.id)}
            accessibilityLabel={[client.name, listDatum, atHome ? level : null].filter(Boolean).join(', ')}
            style={[styles.listRow, found.length >= 4 && index < found.length - 1 && styles.divider]}>
            <Text style={styles.listName} {...nativeListNameLimit}>{client.name}</Text>
            {listDatum && <View style={styles.datum}>
              {atHome && <RelationshipBow />}
              <Text style={[styles.detail, atHome && styles.goldText]}>{listDatum}</Text>
            </View>}
          </Tap>
        );
      })}
      {!title && add}
    </View>
  );
}

export function ClientProfile({ client, relationship, onEdit, onContact, onOpenQuote, onOpenOrder, onNewQuote }: {
  client: ClientRecord;
  relationship: ClientRelationship;
  onEdit: (field: ClientEditField) => void;
  onContact: (action: 'write' | 'call') => void;
  onOpenQuote: (id: string) => void;
  onOpenOrder: (id: string) => void;
  onNewQuote: () => void;
}) {
  const { level, conversion, quoteCount, warning } = relationship.figures(client.id);
  const history = relationship.history(client.id);
  const [expanded, setExpanded] = useState(false);
  const shown = previewRows(history, expanded);
  return (
    <View>
      <Tap accessibilityLabel={`Editar nombre, ${client.name}`} onPress={() => onEdit('name')} style={styles.editTarget}>
        <Text accessibilityRole="header" style={[styles.profileName, styles.editable]}>{client.name}</Text>
      </Tap>
      {level && <View style={styles.level}>
        <RelationshipBow />
        <Text style={[styles.detail, styles.goldText]}>{level}</Text>
      </View>}
      <Text style={styles.detail}>{clientSince(client)}</Text>
      <View style={styles.actions}>
        <Tap accessibilityLabel="Escribir" disabled={!client.phone} onPress={() => onContact('write')} style={styles.contact}>
          <Icon name="message" size={26} />
          <Text style={styles.actionText}>Escribir</Text>
        </Tap>
        <Tap accessibilityLabel="Llamar" disabled={!client.phone} onPress={() => onContact('call')} style={styles.contact}>
          <Icon name="phone" size={26} />
          <Text style={styles.actionText}>Llamar</Text>
        </Tap>
      </View>
      <View style={styles.ribbon} aria-hidden>
        {conversion && <View style={[styles.ribbonFill, { width: `${conversion.ratio * 100}%` }]} />}
      </View>
      {conversion ? (
        <Text style={styles.conversion}>
          <Text style={styles.conversionNumber}>{conversion.converted} de {quoteCount}</Text> cotizaciones se volvieron pedido
        </Text>
      ) : !warning && <Text style={styles.conversion}>Todavía no hay cotizaciones enviadas</Text>}
      {warning && <Text style={styles.detail} accessibilityLiveRegion="polite">{warning}</Text>}
      <Tap accessibilityLabel={client.notes ? `Editar nota, ${client.notes}` : 'Agregar nota'}
        onPress={() => onEdit('notes')} style={[styles.editTarget, styles.noteTarget]}>
        <Text style={[styles.note, styles.editable]}>{client.notes ?? 'Nota'}</Text>
      </Tap>
      {shown.rows.map((item, index) => {
        const label = item.kind === 'order' ? 'Pedido' : 'Cotización';
        const date = clientHistoryDate(item.createdAt);
        return (
          <Tap key={`${item.kind}-${item.id}`} wide
            accessibilityLabel={`${item.title}, ${date}, ${label}`}
            onPress={() => item.kind === 'order' ? onOpenOrder(item.id) : onOpenQuote(item.id)}
            style={[styles.historyRow, history.length >= 4 && index < shown.rows.length - 1 && styles.divider]}>
            <View style={styles.historyTitle}>
              <Text style={styles.historyName}>{item.title}</Text>
              <Text style={styles.historyDetail}>{date}</Text>
            </View>
            <Text style={[styles.historyDetail, styles.historyType]}>{label}</Text>
          </Tap>
        );
      })}
      {shown.collapsed && <ChevronRow label={`Ver sus ${history.length} ramos`} expanded={false} onPress={() => setExpanded(true)} />}
      <Tap accessibilityLabel="Nueva cotización" onPress={onNewQuote} style={styles.plus}>
        <Icon name="plus" size={22} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: space.sm },
  listTitle: { fontFamily: fontAssets.serif, fontSize: 30, lineHeight: 35, color: color.ink },
  listRow: { minHeight: 60, paddingVertical: 10, flexDirection: 'row', gap: space.md, alignItems: 'center', justifyContent: 'space-between' },
  listName: { fontFamily: fontAssets.serif, fontSize: 19.5, lineHeight: listNameLineHeight, color: color.ink, flex: 1, minWidth: 0,
    ...Platform.select({ web: { maxHeight: listNameLineHeight * 2, overflow: 'hidden' as const } }) },
  datum: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 0 },
  divider: { borderBottomWidth: 1, borderBottomColor: color.line },
  editTarget: { minHeight: TARGET, justifyContent: 'center', alignItems: 'flex-start' },
  editable: { borderBottomColor: color.clientEditable, borderBottomWidth: 1.5, paddingBottom: 3 },
  profileName: { fontFamily: fontAssets.serif, fontSize: 32, lineHeight: 37, color: color.ink },
  level: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginVertical: space.xs },
  goldText: { fontFamily: fontAssets.sansSemibold, color: color.goldText },
  detail: { fontFamily: fontAssets.sans, fontSize: 13.5, lineHeight: 19, color: color.muted },
  actions: { flexDirection: 'row', gap: space.xxl, marginTop: space.lg, marginBottom: space.xl },
  contact: { minWidth: 56, minHeight: TARGET, gap: space.xs, justifyContent: 'center', alignItems: 'center' },
  actionText: { fontFamily: fontAssets.sans, fontSize: 12.5, color: color.ink },
  ribbon: { height: 3, backgroundColor: color.line, marginBottom: 6 },
  ribbonFill: { height: '100%', backgroundColor: color.ink },
  conversion: { fontFamily: fontAssets.sans, fontSize: 13.5, lineHeight: 21, color: color.ink },
  conversionNumber: { fontFamily: fontAssets.serif, fontSize: 17, color: color.ink },
  noteTarget: { marginTop: space.md, marginBottom: space.xs },
  note: { fontFamily: fontAssets.serif, fontSize: 16, lineHeight: 22, color: color.ink },
  historyRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 10, gap: space.md },
  historyTitle: { flex: 1, minWidth: 0, gap: 2 },
  historyName: { fontFamily: fontAssets.serif, fontSize: 16.5, lineHeight: 21, color: color.ink },
  historyDetail: { fontFamily: fontAssets.sans, fontSize: 12.5, color: color.muted },
  historyType: { flexShrink: 0 },
  plus: { width: TARGET, minHeight: TARGET, justifyContent: 'center' },
});
