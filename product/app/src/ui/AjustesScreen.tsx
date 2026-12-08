import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { DEFAULT_SPECIAL_DATES, formatSpecialDate, isValidMonthDay, MAX_SPECIAL_DATES, sortUpcomingSpecialDates, type SpecialDate } from '../specialDates/dates';
import { Icon } from './art';
import { DeviceScreen } from './DeviceScreen';
import { HelpScreen } from './HelpScreen';
import { ActionRow, ActionRows, Button, ChevronRow, Field, Notice, Row, Screen, Tap, Title, Toggle } from './kit';
import { BowRule } from './OrderKit';
import { PreferencesScreen } from './PreferencesScreen';
import { QuoteRulesScreen } from './QuoteRulesScreen';
import type { SaveStatus } from './saveStatus';
import { preferenceSummary, settingsRows, type SettingsPage } from './settingsRows';
import { SettingsScreen } from './SettingsScreen';
import { color, space, TARGET, type } from './theme';

type DateDraft = { id?: string; name: string; day: string; month: string };

export function AjustesScreen({
  api,
  status,
  initialOpen = null,
  preparedPromo = null,
  onConsumePreparedPromo,
  onOpenQuote,
  onOpenPage,
  active = true,
}: {
  api: SessionApi;
  status: SaveStatus;
  initialOpen?: SettingsPage | null;
  preparedPromo?: { key: string; name: string } | null;
  onConsumePreparedPromo?: () => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenPage?: (page: SettingsPage | null) => void;
  active?: boolean;
}) {
  const [open, setOpen] = useState<SettingsPage | null>(initialOpen ?? (preparedPromo ? 'precios' : null));
  const [pricesDirty, setPricesDirty] = useState(false);
  const [expandedDates, setExpandedDates] = useState(false);
  const [dateDraft, setDateDraft] = useState<DateDraft | null>(null);
  const [dateError, setDateError] = useState('');
  const [busySpecial, setBusySpecial] = useState(false);
  const selectPage = (page: SettingsPage | null) => {
    setOpen(page);
    onOpenPage?.(page === 'precios' || pricesDirty ? 'precios' : page);
  };
  const close = () => { api.setMessage(''); selectPage(null); };
  useEffect(() => {
    onOpenPage?.(open === 'precios' || pricesDirty ? 'precios' : open);
  }, [open, pricesDirty, onOpenPage]);
  useEffect(() => {
    if (preparedPromo) selectPage('precios');
  }, [preparedPromo?.key]);

  const keepMounted = open === 'precios' || pricesDirty;
  if (!keepMounted) {
    if (open === 'reglas') return <QuoteRulesScreen api={api} onDone={close} />;
    if (open === 'preferencias') return <PreferencesScreen api={api} onDone={close} />;
    if (open === 'cuenta') return <DeviceScreen api={api} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} />;
    if (open === 'ayuda') return <HelpScreen api={api} onDone={close} />;
  }

  const pending = api.failed.length + api.conflicts.length;
  const rows = settingsRows(api.catalog, api.quoteData,
    preferenceSummary(api.preferences, api.remindersAvailable && api.reminderStatus === 'ready'), status.label);
  const topNotice = pending > 0
    ? `${pending === 1 ? 'Hay un aviso por revisar' : `Hay ${pending} avisos por revisar`} en «Tu cuenta y este teléfono».`
    : status.needsAction
      ? 'Hay un aviso de cuenta en «Tu cuenta y este teléfono».'
      : '';

  const upcoming = sortUpcomingSpecialDates(api.specialDates.dates, new Date());
  const visibleDates = expandedDates ? upcoming : upcoming.slice(0, 3);
  const canAddDate = upcoming.length < MAX_SPECIAL_DATES;
  const canRestoreDates = expandedDates || (upcoming.length <= 3
    && DEFAULT_SPECIAL_DATES.some((base) => !upcoming.some((entry) => entry.id === base.id)));

  const startEdit = (entry: SpecialDate) => {
    setDateError('');
    setDateDraft({ id: entry.id, name: entry.name, day: String(entry.day), month: String(entry.month) });
  };
  const startNew = () => {
    setDateError('');
    setDateDraft({ name: '', day: '', month: '' });
  };
  const updateDates = async (action: () => Promise<void>) => {
    if (busySpecial) return;
    setBusySpecial(true);
    setDateError('');
    try {
      await action();
    } catch {
      setDateError('No pude guardar el cambio. Vuelve a intentarlo.');
    } finally {
      setBusySpecial(false);
    }
  };
  const saveDate = async () => {
    if (!dateDraft || busySpecial) return;
    const name = dateDraft.name.trim();
    const day = Number(dateDraft.day.trim());
    const month = Number(dateDraft.month.trim());
    if (!name) {
      setDateError('Escribe un nombre para la fecha.');
      return;
    }
    if (!isValidMonthDay(month, day)) {
      setDateError('Revisa el día y el mes de esa fecha.');
      return;
    }
    await updateDates(async () => {
      await api.saveSpecialDate({ id: dateDraft.id, name, month, day });
      setDateDraft(null);
    });
  };
  const deleteDate = async () => {
    const id = dateDraft?.id;
    if (!id) return;
    await updateDates(async () => {
      await api.removeSpecialDate(id);
      setDateDraft(null);
    });
  };


  const menu = (
    <View style={styles.flex}>
      <Screen>
        <View style={styles.header}>
          <Title>Ajustes</Title>
          <Text style={type.small}>Taller MACA</Text>
        </View>
        {topNotice !== '' && (
          <View style={styles.noticeBlock}>
            <Notice>{topNotice}</Notice>
            <ActionRows>
              <ActionRow label="Abrir Tu cuenta y este teléfono" onPress={() => { api.setMessage(''); selectPage('cuenta'); }} />
            </ActionRows>
          </View>
        )}
        <BowRule />
        <View style={[styles.divider, styles.datesSection]}>
          <Toggle
            label="Fechas especiales"
            value={api.specialDates.enabled}
            disabled={busySpecial}
            onChange={(value) => void updateDates(() => api.toggleSpecialDates(value))}
          />
          {api.specialDates.enabled && api.specialDateReminderStatus === 'denied' && (
            <Notice>Permite los avisos de MACA en los ajustes del teléfono para recibirlos.</Notice>
          )}
          <View>
            {visibleDates.map((entry, index) => (
              <View key={entry.id} style={index > 0 ? styles.divider : undefined}>
                <Tap
                  wide
                  instant
                  style={styles.dateRow}
                  accessibilityLabel={`${entry.name}, ${formatSpecialDate(entry.month, entry.day)}`}
                  onPress={() => startEdit(entry)}
                >
                  <Text style={[type.heading, styles.dateName]}>{entry.name}</Text>
                  <Text style={type.small}>{formatSpecialDate(entry.month, entry.day)}</Text>
                </Tap>
              </View>
            ))}
          </View>
          {upcoming.length > 3 && (
            <ChevronRow
              label={expandedDates ? 'Ver menos fechas' : `Ver tus ${upcoming.length} fechas`}
              expanded={expandedDates}
              onPress={() => setExpandedDates((current) => !current)}
            />
          )}
          {dateDraft ? (
            <View style={styles.editor}>
              <Field plain
                label="Nombre de la fecha"
                value={dateDraft.name}
                onChangeText={(text) => setDateDraft((current) => current ? { ...current, name: text } : null)}
                placeholder="Ej. Día del Maestro"
              />
              <View style={styles.dayMonthRow}>
                <View style={styles.dayMonthField}>
                  <Field plain
                    label="Día"
                    value={dateDraft.day}
                    onChangeText={(text) => setDateDraft((current) => current ? { ...current, day: text } : null)}
                    keyboardType="number-pad"
                    inputMode="numeric"
                    placeholder="15"
                  />
                </View>
                <View style={styles.dayMonthField}>
                  <Field plain
                    label="Mes (1 a 12)"
                    value={dateDraft.month}
                    onChangeText={(text) => setDateDraft((current) => current ? { ...current, month: text } : null)}
                    keyboardType="number-pad"
                    inputMode="numeric"
                    placeholder="5"
                  />
                </View>
              </View>
              {dateError !== '' && <Notice tone="error">{dateError}</Notice>}
              <Row>
                <Button label="Guardar fecha" disabled={busySpecial} onPress={() => void saveDate()} />
                <Button variant="quiet" label="Cancelar" disabled={busySpecial} onPress={() => { setDateError(''); setDateDraft(null); }} />
              </Row>
              {dateDraft.id && (
                <Button variant="quiet" label="Quitar fecha" disabled={busySpecial} onPress={() => void deleteDate()} />
              )}
            </View>
          ) : canAddDate ? (
            <Tap wide instant style={styles.addDateRow} accessibilityLabel="Agregar fecha especial" onPress={startNew}>
              <Icon name="plus" size={18} tint={color.ink} />
              <Text style={styles.addDateLabel}>Agregar fecha</Text>
            </Tap>
          ) : null}
          {canRestoreDates && (
            <Button
              compact
              variant="quiet"
              label="Restaurar fechas de México"
              disabled={busySpecial}
              onPress={() => void updateDates(api.restoreSpecialDates)}
            />
          )}
          {!dateDraft && dateError !== '' && <Notice tone="error">{dateError}</Notice>}
        </View>
        <View style={styles.divider}>
          {rows.map(({ page, title, detail, value }, index) => (
            <View key={page} style={index > 0 ? styles.divider : undefined}>
              <Tap wide instant style={styles.row} accessibilityLabel={[title, detail, value, page === 'precios' && value && 'tu ganancia'].filter(Boolean).join('. ')}
                onPress={() => { api.setMessage(''); selectPage(page); }}>
                <View style={styles.copy}>
                  <Text style={type.heading}>{title}</Text>
                  {detail && <Text style={page === 'preferencias' ? styles.preferenceDetail : type.small}>{detail}</Text>}
                </View>
                {value && page === 'precios' ? <View style={styles.pricingValue}>
                  <Text style={type.heading}>{value}</Text><Text style={type.small}>tu ganancia</Text>
                </View> : <Icon name="chevron" size={14} tint={color.muted} />}
              </Tap>
            </View>
          ))}
        </View>
      </Screen>
    </View>
  );

  if (keepMounted) {
    const sub = open === 'reglas' ? <QuoteRulesScreen api={api} onDone={close} />
      : open === 'preferencias' ? <PreferencesScreen api={api} onDone={close} />
      : open === 'cuenta' ? <DeviceScreen api={api} onDone={close} onOpenQuote={onOpenQuote} onOpenPrices={() => selectPage('precios')} />
      : open === 'ayuda' ? <HelpScreen api={api} onDone={close} />
      : menu;
    return (
      <View style={styles.flex}>
        <View
          style={[styles.flex, open !== 'precios' && styles.hidden]}
          aria-hidden={open !== 'precios'}
          importantForAccessibility={open === 'precios' ? 'auto' : 'no-hide-descendants'}
        >
          <SettingsScreen api={api} active={active && open === 'precios'} onDone={close} onDirtyChange={setPricesDirty}
            preparedPromo={preparedPromo} onConsumePreparedPromo={onConsumePreparedPromo} />
        </View>
        {open !== 'precios' && <View style={styles.flex}>{sub}</View>}
      </View>
    );
  }

  return menu;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  hidden: { display: 'none' },
  noticeBlock: { gap: space.sm },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  copy: { flex: 1, gap: 2 },
  pricingValue: { alignItems: 'flex-end', maxWidth: '36%' },
  preferenceDetail: { ...type.small, fontSize: 12, lineHeight: 18 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  datesSection: { paddingTop: space.md, gap: space.xs },
  dateRow: { minHeight: TARGET, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  dateName: { flex: 1 },
  editor: { paddingVertical: space.sm, gap: space.sm },
  dayMonthRow: { flexDirection: 'row', gap: space.sm },
  dayMonthField: { flex: 1 },
  addDateRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  addDateLabel: { ...type.button, color: color.ink },
});
