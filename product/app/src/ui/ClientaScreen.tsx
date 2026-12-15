// La ficha de una clienta (#416, 5.2): quién es, «Llamar» y «Escribir», su nota, lo que ha pedido y «Nueva cotización».
// Sin teléfono, los dos botones se apagan y una línea dice qué falta. «Escribir» solo abre WhatsApp sin preguntar cuando
// la florista anotó que por ahí le contacta. De sus pedidos se ve qué fue y cuándo, nunca importes ni estados (C-04).
import { MessageCircle, Phone } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { openClientContact } from '../platform/clientContact';
import { clientContactLine, clientHistoryDate, readClientRelationships } from '../quote/clientRelationship';
import { completePhone } from '../quote/phone';
import type { ClientRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { ClubFloreceSheet, clubRowMeta } from './ClubFloreceCard';
import { phoneForDisplay } from './labels';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { useReserveToastSpace, useToast } from './system/Toast';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { useClubFlorece } from './useClubFlorece';

/** Cuántos se ven de cada lista antes de «Ver todos». */
const SHORT_LIST = 5;

/** Por qué no se puede llamar ni escribir; `null` si el teléfono sirve. */
export function contactBlocked(phone: string | null): string | null {
  if (!phone) return 'Falta su teléfono para llamarle o escribirle.';
  return completePhone(phone) === phone ? null : 'A su teléfono le faltan números. Corrígelo para llamarle o escribirle.';
}

export interface ClientaScreenProps {
  api: SessionApi;
  client: ClientRecord;
  backLabel: string;
  onBack: () => void;
  onEdit: () => void;
  onOpenOrder: (id: string) => void;
  onOpenQuote: (id: string) => void;
  onNewQuote: () => void;
}

export function ClientaScreen({ api, client, backLabel, onBack, onEdit, onOpenOrder, onOpenQuote, onNewQuote }: ClientaScreenProps) {
  const { c, t } = useSystem();
  const toast = useToast();
  const reserveToast = useReserveToastSpace('pie');
  const [writing, setWriting] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const club = useClubFlorece(api, client.id);
  const { quoteData, orderData } = api;
  const relationship = useMemo(() => readClientRelationships(quoteData, orderData), [quoteData, orderData]);
  const { level, orderCount, warning } = relationship.figures(client.id);
  const history = relationship.history(client.id);
  const orders = history.filter(({ kind }) => kind === 'order');
  const quotes = history.filter(({ kind }) => kind === 'quote');
  const blocked = contactBlocked(client.phone);
  // «Otro» es lo que queda cuando nadie lo anotó: no se dice nada.
  const about = [level, orderCount > 0 ? `${orderCount} ${orderCount === 1 ? 'pedido' : 'pedidos'}` : null].filter(Boolean).join(' · ');
  const channel = client.channel === 'otro' ? null : clientContactLine(client).channel;

  const contact = (action: 'call' | 'write' | 'sms') => {
    setWriting(false);
    void openClientContact(action, client.phone).catch(() => toast.show({ text: action === 'call' ? 'No se pudo abrir el teléfono' : 'No se pudo abrir el mensaje' }));
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} trailing={<SystemButton level="terciario" inline label="Editar" accessibilityLabel={`Editar los datos de ${client.name}`} onPress={onEdit} />} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.who}>
          <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{client.name}</Text>
          {about ? <Text style={[t.meta, { color: c.meta }]}>{about}</Text> : null}
          {channel ? <Text style={[t.meta, { color: c.meta }]}>{channel}</Text> : null}
          {client.phone ? <Text selectable style={[t.value, styles.phone, { color: c.ink }]}>{phoneForDisplay(client.phone)}</Text> : null}
        </View>
        {api.message ? <Notice tone="terracota" text={api.message} /> : null}
        <View style={styles.contact}>
          <View style={styles.pair}>
            <SystemButton level="secundario" icon={Phone} label="Llamar" disabled={blocked !== null} style={styles.half} onPress={() => contact('call')} />
            <SystemButton level="secundario" icon={MessageCircle} label="Escribir" disabled={blocked !== null} style={styles.half}
              onPress={() => (client.channel === 'whatsapp' ? contact('write') : setWriting(true))} />
          </View>
          {blocked ? <Notice text={blocked} action={{ label: client.phone ? 'Corregir' : 'Agregar', accessibilityLabel: client.phone ? 'Corregir su teléfono' : 'Agregar su teléfono', onPress: onEdit }} /> : null}
        </View>
        {client.notes ? (
          <View style={styles.section}>
            <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Nota</Text>
            <Text style={[t.body, { color: c.ink }]}>{client.notes}</Text>
          </View>
        ) : null}
        {club ? <ListRow title="Club Florece" meta={clubRowMeta(club.view)} value={club.view.count} onPress={() => setClubOpen(true)} /> : null}
        {warning ? <Notice tone="ocre" text="Hay pedidos que no se pudieron leer. Puede faltar alguno." /> : null}
        <History title="Pedidos" items={orders} all={`Ver los ${orders.length} pedidos`} none="Todavía no tiene pedidos." onOpen={onOpenOrder} />
        {quotes.length > 0 ? <History title="Cotizaciones" items={quotes} all={`Ver las ${quotes.length} cotizaciones`} onOpen={onOpenQuote} /> : null}
      </ScrollView>
      <View onLayout={reserveToast} style={styles.footer}>
        <SystemButton label="Nueva cotización" onPress={onNewQuote} />
      </View>
      <SystemSheet open={writing} title="¿Por dónde le escribes?" onClose={() => setWriting(false)}>
        <View>
          <ListRow title="WhatsApp" onPress={() => contact('write')} />
          <ListRow title="Mensaje de texto" divider={false} onPress={() => contact('sms')} />
        </View>
      </SystemSheet>
      {club ? <ClubFloreceSheet open={clubOpen} club={club} orders={orders} onClose={() => setClubOpen(false)} /> : null}
    </View>
  );
}

function History({ title, items, all, none, onOpen }: {
  title: string; items: readonly { id: string; title: string; createdAt: string }[]; all: string; none?: string; onOpen: (id: string) => void;
}) {
  const { c, t } = useSystem();
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, SHORT_LIST);
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>{title}</Text>
      {items.length === 0 && none ? <Text style={[t.body, { color: c.meta }]}>{none}</Text> : null}
      <View>
        {shown.map((item) => <ListRow key={item.id} title={item.title} meta={clientHistoryDate(item.createdAt)} onPress={() => onOpen(item.id)} />)}
      </View>
      {items.length > shown.length ? <SystemButton level="terciario" inline label={all} onPress={() => setOpen(true)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  who: { gap: spacing.s4 },
  phone: { paddingTop: spacing.s8 },
  contact: { gap: spacing.s8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s12 },
  half: { flexGrow: 1, flexBasis: 130, minWidth: 0 },
  section: { gap: spacing.s4, paddingTop: spacing.s8 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
