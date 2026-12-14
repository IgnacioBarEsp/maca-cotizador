import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { CLIENT_CHANNELS, type ClientChannel } from '../../../shared/src/domain/quote';
import { clientContactLine, clientHistoryDate, possiblyIncompleteFigures, type ClientRelationship } from '../quote/clientRelationship';
import { completePhone } from '../quote/phone';
import { searchClients, type ClientInput, type ClientRecord } from '../quote/repository';
import { Icon } from './art';
import { EditableUnderline, editableInputLine, Empty, scalableSize, SearchBox, Tap } from './kit';
import { GoldDrawing, webWriteStyle } from './OrderKit';
import { phoneForDisplay } from './labels';
import { Modal } from './sheet';
import { cappedSize, LARGE_TEXT, useTextScale } from './textScale';
import { color, fontAssets, radius, shadow, space, TARGET, type } from './theme';

export type ClientEditField = Exclude<keyof ClientInput, 'channel'>;

const channelNames: Record<ClientChannel, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', visita: 'En persona', plataforma: 'Plataforma', otro: 'Otro',
};
const fieldNames = { name: 'Nombre', notes: 'Nota', phone: 'Teléfono' } as const;

const listNameLineHeight = 24;
const nativeListNameLimit = Platform.select({
  native: { numberOfLines: 2, ellipsizeMode: 'clip' as const },
});

function RelationshipBow() {
  return <GoldDrawing kind="bow" size={22} />;
}

export function ClientList({ title, clients, relationship, query, onSearch, onOpen, onNew, createName, disabled, autoFocus, focusFrame }: {
  title?: string;
  clients: ClientRecord[];
  relationship: ClientRelationship;
  query: string;
  onSearch: (query: string) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  createName?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  focusFrame?: boolean;
}) {
  const found = searchClients(clients, query);
  const stacked = useTextScale() >= LARGE_TEXT;
  const add = <Tap accessibilityLabel="Agregar clienta" onPress={onNew} style={styles.listAdd}>
    <Icon name="plus" size={22} tint={color.muted} />
  </Tap>;
  return (
    <View style={styles.list}>
      {title && <View style={styles.titleRow}>
        <Text maxFontSizeMultiplier={LARGE_TEXT} accessibilityRole="header" style={styles.listTitle}>{title}</Text>
        {add}
      </View>}
      <SearchBox plain={!focusFrame} focusFrame={focusFrame} autoFocus={autoFocus} value={query} onChangeText={onSearch} placeholder="Nombre o teléfono" accessibilityLabel="Buscar por nombre o teléfono" />
      {relationship.unreadableWithoutClient && <Text style={styles.detail} accessibilityLiveRegion="polite">{possiblyIncompleteFigures}</Text>}
      {found.length === 0 && !createName && <Empty title={query.trim() ? 'No encontramos a nadie con esa búsqueda' : 'Todavía no hay clientes'} art={null} />}
      {found.map((client, index) => {
        const { listDatum, level } = relationship.figures(client.id);
        const atHome = level === 'Clienta de casa';
        return (
          <Tap key={client.id} wide disabled={disabled} onPress={() => onOpen(client.id)}
            accessibilityLabel={[client.name, listDatum, atHome ? level : null].filter(Boolean).join(', ')}
            style={[styles.listRow, stacked && styles.stackedRow, found.length >= 4 && index < found.length - 1 && styles.divider]}>
            <Text style={[styles.listName, stacked && styles.stackedName]} {...nativeListNameLimit}>{client.name}</Text>
            {listDatum && <View style={styles.datum}>
              {atHome && <RelationshipBow />}
              <Text style={[styles.detail, atHome && styles.goldText]}>{listDatum}</Text>
            </View>}
          </Tap>
        );
      })}
      {createName && <Tap wide accessibilityLabel={`Agregar «${createName}»`} disabled={disabled} onPress={onNew} style={styles.createRow}>
        <Icon name="plus" size={22} />
        <Text style={styles.listName}>«{createName}»</Text>
      </Tap>}
    </View>
  );
}

type InlineEditing = { field: ClientEditField; value: string };
type ValueFocus = { field: keyof ClientInput };

function focusControl(control: View | null) {
  if (!control) return;
  control.focus();
  if (Platform.OS !== 'web') {
    const tag = findNodeHandle(control);
    if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
}

function EditPencil() {
  return <Icon name="pencil" size={14} />;
}

function InlineClientValue({ field, value, editing, saving, focusValue, typography, onEdit, onChange, onFinish, onCancel }: {
  field: ClientEditField;
  value?: string | null;
  editing: InlineEditing | null;
  saving: boolean;
  focusValue: ValueFocus | null;
  typography: StyleProp<TextStyle>;
  onEdit: (field: ClientEditField) => void;
  onChange: (field: ClientEditField, value: string) => void;
  onFinish: (field: ClientEditField, confirmed?: boolean) => void;
  onCancel: (field: ClientEditField) => void;
}) {
  const example = fieldNames[field];
  const [textHeight, setTextHeight] = useState(0);
  const [growingHeight, setGrowingHeight] = useState(0);
  const control = useRef<View>(null);
  useLayoutEffect(() => {
    if (focusValue?.field === field) focusControl(control.current);
  }, [field, focusValue]);
  if (editing?.field === field) {
    const multiline = field !== 'phone';
    const text = Math.max(textHeight || 19, growingHeight);
    // The input itself is the 48 px target (#250). Its text stays where it was read, with the line 3 px under it (A-07).
    const height = Math.max(text, TARGET);
    const inset = (height - text) / 2;
    return (
      <View style={styles.inputRow}>
        <View style={styles.writing}>
          <TextInput autoFocus accessibilityLabel={example} placeholder={example} placeholderTextColor={color.muted}
            style={[typography, styles.inlineInput, { height, paddingVertical: inset },
              Platform.OS === 'web' && webWriteStyle]} value={editing.value}
            autoCapitalize={field === 'name' ? 'words' : field === 'notes' ? 'sentences' : 'none'} autoCorrect={false}
            multiline={multiline} editable={!saving} inputMode={field === 'phone' ? 'tel' : 'text'} enterKeyHint="done"
            maxLength={field === 'notes' ? NOTE_MAX : field === 'name' ? SHORT_TEXT_MAX : undefined}
            {...(Platform.OS === 'web' ? { blurOnSubmit: true } : { submitBehavior: 'blurAndSubmit' as const, underlineColorAndroid: 'transparent' })}
            onContentSizeChange={multiline ? ({ nativeEvent }) => {
              // iPhone reports the text alone; the web and Android count the padding too.
              const written = nativeEvent.contentSize.height - (Platform.OS === 'ios' ? 0 : 2 * inset);
              if (written > text + 1) setGrowingHeight(written);
            } : undefined}
            onChangeText={(next) => onChange(field, next)} onSubmitEditing={() => onFinish(field, true)} onBlur={() => onFinish(field)}
            onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Escape') onCancel(field); }}
            onAccessibilityEscape={() => onCancel(field)} />
          <View pointerEvents="none" style={[editableInputLine, styles.writingLine, { top: height - inset + 3 }]} />
        </View>
        <EditPencil />
      </View>
    );
  }
  const label = field === 'notes' && !value ? 'Agregar nota' : `Editar ${example.toLocaleLowerCase('es-MX')}${value ? `, ${value}` : ''}`;
  return (
    <Tap ref={control} accessibilityLabel={label} onPress={() => { setGrowingHeight(0); onEdit(field); }} style={styles.editTarget}>
      <EditableUnderline accessibilityRole={field === 'name' ? 'header' : undefined} style={typography}
        onLayout={({ nativeEvent }) => setTextHeight(nativeEvent.layout.height)}>{value || example}</EditableUnderline>
    </Tap>
  );
}

export function ClientProfile({ client, relationship, editing, saving, channelOpen, feedback, focusValue, onEdit, onChange, onFinish, onCancel,
  onToggleChannel, onChannel, onContact, onOpenQuote, onOpenOrder, onNewQuote, club, clubMotive }: {
  client: ClientRecord;
  relationship: ClientRelationship;
  editing: InlineEditing | null;
  saving: boolean;
  channelOpen: boolean;
  focusValue: ValueFocus | null;
  feedback?: { field: keyof ClientInput; content: ReactNode };
  onEdit: (field: ClientEditField) => void;
  onChange: (field: ClientEditField, value: string) => void;
  onFinish: (field: ClientEditField, confirmed?: boolean) => void;
  onCancel: (field: ClientEditField) => void;
  onToggleChannel: () => void;
  onChannel: (channel: ClientChannel) => void;
  onContact: (action: 'write' | 'call') => void;
  onOpenQuote: (id: string) => void;
  onOpenOrder: (id: string) => void;
  onNewQuote: () => void;
  /** Club Florece (#199): the card after the conversion ribbon and, per order, why it counts or not. */
  club?: ReactNode;
  clubMotive?: (orderId: string) => string | null;
}) {
  const { level, conversion, quoteCount, warning } = relationship.figures(client.id);
  const history = relationship.history(client.id);
  const channelControl = useRef<View>(null);
  const stacked = useTextScale() >= LARGE_TEXT;
  useLayoutEffect(() => {
    if (channelOpen || focusValue?.field !== 'channel') return;
    const frame = requestAnimationFrame(() => focusControl(channelControl.current));
    return () => cancelAnimationFrame(frame);
  }, [channelOpen, focusValue]);
  const { channel: channelLabel, since } = clientContactLine(client);
  const atHome = level === 'Clienta de casa';
  // A file can keep half a number from before #250: it is shown to be corrected, not dialled.
  // One kept as another country's, «+55000000», reads like a real number and stays active (design.md, M2).
  const reachable = client.phone !== null && completePhone(client.phone) !== null;
  const inline = { editing, saving, focusValue, onEdit, onChange, onFinish, onCancel };
  const name = <InlineClientValue field="name" value={client.name} typography={styles.profileName} {...inline} />;
  const notice = (field: keyof ClientInput) => feedback?.field === field ? feedback.content : null;
  return (
    <View>
      {name}
      {notice('name')}
      {level && <View style={styles.level}>
        {atHome && <RelationshipBow />}
        <Text style={[styles.detail, atHome && styles.goldText]}>{level}</Text>
      </View>}
      <Tap ref={channelControl} accessibilityLabel={`Editar canal, ${channelLabel}`}
        onPress={onToggleChannel} expanded={channelOpen} style={styles.channelTarget}>
        <EditableUnderline style={styles.detail}>{channelLabel}</EditableUnderline>
        {since && <Text style={styles.detail}>{` · ${since}`}</Text>}
      </Tap>
      <InlineClientValue field="phone" value={client.phone && phoneForDisplay(client.phone)} typography={styles.detail} {...inline} />
      {notice('phone')}
      <View style={styles.actions}>
        <Tap accessibilityLabel="Escribir" disabled={!reachable} onPress={() => onContact('write')} style={styles.contact}>
          <Icon name="message" size={26} />
          <Text style={styles.actionText}>Escribir</Text>
        </Tap>
        <Tap accessibilityLabel="Llamar" disabled={!reachable} onPress={() => onContact('call')} style={styles.contact}>
          <Icon name="phone" size={26} />
          <Text style={styles.actionText}>Llamar</Text>
        </Tap>
        <Tap accessibilityLabel="Cotizar" onPress={onNewQuote} style={styles.contact}>
          <Icon name="cotizar" size={26} />
          <Text style={styles.actionText}>Cotizar</Text>
        </Tap>
      </View>
      <View>
        <View style={styles.ribbon} aria-hidden>
          {conversion && <View style={[styles.ribbonFill, { width: `${conversion.ratio * 100}%` }]} />}
        </View>
        {conversion ? (
          <Text style={styles.conversion}>
            <Text style={styles.conversionNumber}>{conversion.converted} de {quoteCount}</Text>{quoteCount === 1 ? ' cotización se volvió pedido' : ' cotizaciones se volvieron pedido'}
          </Text>
        ) : !warning && <Text style={styles.conversion}>Todavía no hay cotizaciones enviadas</Text>}
        {warning && <Text style={styles.detail} accessibilityLiveRegion="polite">{warning}</Text>}
      </View>
      {club}
      <View style={styles.noteTarget}>
        <InlineClientValue field="notes" value={client.notes} typography={styles.note} {...inline} />
        {notice('notes')}
      </View>
      {history.map((item, index) => {
        const label = item.kind === 'order' ? 'Pedido' : 'Cotización';
        const motive = item.kind === 'order' ? clubMotive?.(item.id) : null;
        const date = clientHistoryDate(item.createdAt) + (motive ? ` · ${motive}` : '');
        return (
          <Tap key={`${item.kind}-${item.id}`} wide
            accessibilityLabel={`${item.title}, ${date}, ${label}`}
            onPress={() => item.kind === 'order' ? onOpenOrder(item.id) : onOpenQuote(item.id)}
            style={[styles.historyRow, stacked && styles.stackedRow, history.length >= 4 && index < history.length - 1 && styles.divider]}>
            <View style={[styles.historyTitle, stacked && styles.stackedName]}>
              <Text style={styles.historyName}>{item.title}</Text>
              <Text style={styles.historyDetail}>{date}</Text>
            </View>
            <Text style={[styles.historyDetail, styles.historyType]}>{label}</Text>
          </Tap>
        );
      })}
      <Modal visible={channelOpen} transparent accessibilityLabel="Canal de contacto" onRequestClose={onToggleChannel}>
        <View style={styles.channelOverlay}>
          <Pressable onPress={onToggleChannel} style={styles.channelBackdrop}
            accessible={false} focusable={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
          <View testID="client-channel-window" accessibilityViewIsModal accessibilityLabel="Canal de contacto" style={styles.channelWindow}>
            <ScrollView contentContainerStyle={styles.channelOptions} keyboardShouldPersistTaps="handled">
              {CLIENT_CHANNELS.map((channel, index) => (
                <Tap key={channel} accessibilityRole="radio" checked={channel === client.channel} accessibilityLabel={channelNames[channel]}
                  onPress={() => onChannel(channel)} style={[styles.channelRow, index < CLIENT_CHANNELS.length - 1 && styles.divider]} wide>
                  <Text style={styles.channelName}>{channelNames[channel]}</Text>
                  {channel === client.channel && <Icon name="check" size={18} tint={color.ink} />}
                </Tap>
              ))}
              {notice('channel')}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: space.sm },
  listTitle: { fontFamily: fontAssets.serif, fontSize: cappedSize(30, LARGE_TEXT), lineHeight: cappedSize(35, LARGE_TEXT), color: color.ink },
  listRow: { minHeight: 60, paddingVertical: 10, flexDirection: 'row', gap: space.md, alignItems: 'center', justifyContent: 'space-between' },
  createRow: { minHeight: TARGET, flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  listName: { fontFamily: fontAssets.serif, fontSize: scalableSize(19.5), lineHeight: scalableSize(listNameLineHeight), color: color.ink, flex: 1, minWidth: 0,
    ...Platform.select({ web: { maxHeight: scalableSize(listNameLineHeight * 2), overflow: 'hidden' as const } }) },
  // With large text the name takes the whole line and its datum goes under it, so no word breaks.
  stackedRow: { flexDirection: 'column', alignItems: 'stretch', justifyContent: 'center', gap: space.xs },
  stackedName: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  datum: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 0 },
  divider: { borderBottomWidth: 1, borderBottomColor: color.line },
  editTarget: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  inputRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  writing: { flex: 1, minWidth: 0 },
  inlineInput: { width: '100%', paddingHorizontal: 0, borderWidth: 0, textAlignVertical: 'top' },
  writingLine: { position: 'absolute', left: 0, right: 0 },
  profileName: { fontFamily: fontAssets.serif, fontSize: cappedSize(32, LARGE_TEXT), lineHeight: cappedSize(37, LARGE_TEXT), color: color.ink },
  level: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginVertical: space.xs },
  goldText: { fontFamily: fontAssets.sansSemibold, color: color.goldText },
  detail: { fontFamily: fontAssets.sans, fontSize: scalableSize(13.5), lineHeight: scalableSize(19), color: color.muted },
  channelTarget: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  channelOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: space.xl },
  channelBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'black', opacity: 0.22 },
  channelWindow: { width: '100%', maxWidth: 264, maxHeight: '90%', backgroundColor: color.paper, borderRadius: radius.md, ...shadow },
  channelOptions: { paddingHorizontal: space.lg, paddingVertical: space.xs },
  channelRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  channelName: { fontFamily: fontAssets.serif, fontSize: scalableSize(16.5), lineHeight: scalableSize(21), color: color.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xxl, rowGap: space.sm, marginTop: space.xs, marginBottom: space.lg },
  contact: { minWidth: 56, minHeight: TARGET, gap: space.xs, justifyContent: 'center', alignItems: 'center' },
  actionText: { fontFamily: fontAssets.sans, fontSize: scalableSize(12.5), color: color.ink },
  ribbon: { height: 3, backgroundColor: color.line, marginBottom: 6 },
  ribbonFill: { height: '100%', backgroundColor: color.ink },
  conversion: { fontFamily: fontAssets.sans, fontSize: scalableSize(13.5), lineHeight: scalableSize(21), color: color.ink },
  conversionNumber: { fontFamily: fontAssets.serif, fontSize: scalableSize(17), color: color.ink },
  noteTarget: { marginTop: space.md, marginBottom: space.xs },
  note: { ...type.body, fontSize: scalableSize(type.body.fontSize), lineHeight: scalableSize(type.body.lineHeight) },
  historyRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 10, gap: space.md },
  historyTitle: { flex: 1, minWidth: 0, gap: 2 },
  historyName: { fontFamily: fontAssets.serif, fontSize: scalableSize(16.5), lineHeight: scalableSize(21), color: color.ink },
  historyDetail: { fontFamily: fontAssets.sans, fontSize: scalableSize(12.5), color: color.muted },
  historyType: { flexShrink: 0 },
  listAdd: { width: TARGET, minHeight: TARGET, alignItems: 'flex-end', justifyContent: 'center' },
});
