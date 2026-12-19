// Guardado (#416, 5.2; #174, P-25): cómo va lo que se guarda en este teléfono y lo que necesita que ella lo revise. Solo
// se asoma en Ajustes cuando hay algo que resolver; si todo está bien, se llega desde Cuenta.
import { StyleSheet, Text, View } from 'react-native';
import { changesPricing } from '../../../shared/src/protocol/types';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import type { QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { recoveredSection } from '../sync/recovered';
import { conflictNotice, conflictNoticeAction, failedGroupNotice, failedGroups, failedNoticeAction } from './deviceNotices';
import { unbrokenFolio } from './labels';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemButton } from './system/Button';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';
import { UndoLine, useControlFocus } from './UndoLine';
import { useDeferredNotices } from './useDeferredNotices';
import { useSavingSummary } from './useSavingSummary';

export function SavedScreen({ api, active = true, backLabel, onBack, onOpenQuote, onOpenPrices, onOpenAccount }: {
  api: SessionApi; active?: boolean; backLabel: string; onBack: () => void;
  onOpenQuote: (quote: QuoteRecord) => void; onOpenPrices: () => void; onOpenAccount: () => void;
}) {
  const { c, t } = useSystem();
  const body = [t.body, { color: c.ink }];
  const meta = [t.meta, { color: c.meta }];
  const saving = useSavingSummary(api);
  const linked = api.session?.linkedCode ?? null;
  const needsLink = !linked || api.report?.state === 'needs_password';
  const lost = recoveredSection(api.recovered, { signIn: needsLink, deciding: false });
  const quoteFor = (id: string) => api.quoteData?.quotes.find((item) => item.id === id);
  const paymentsToReview = new Set(paymentReviews(api.failed, api.conflicts).map(({ opId }) => opId));

  const dataScope = api.session?.dataScope;
  const inOrders = (entry: (typeof api.failed)[number]) => !!rejectedOrderCapture(entry) || paymentsToReview.has(entry.op.opId);
  const failed = failedGroups(api.failed).map(({ key, entries }) => {
    // It deletes the record only when it answers every notice of it.
    const { entity, entityId, opId } = entries[0]!.op;
    const whole = api.failed.filter(({ op }) => op.entity === entity && op.entityId === entityId).length === entries.length;
    const erased = whole ? api.erasingFailed.get(opId) : undefined;
    const opIds = entries.map(({ op }) => op.opId);
    return { key, entries, erased, opIds, about: [erased ? 'borra' : 'quita', ...opIds].join() };
  });
  // #262 (M3): its rows go away like any other notice here, with «Deshacer» until she leaves the screen (P-07).
  const shown = new Map([...failed.map(({ key, about }): [string, string] => [key, about]), ...(lost?.rows ?? []).map(({ key }): [string, string] => [key, key])]);
  const { notices, take, undo } = useDeferredNotices({ active, locked: api.phase !== 'lista', shown });
  const { control, focus } = useControlFocus();
  const takeAway = (key: string, notice: NonNullable<Parameters<typeof take>[1]>) => { take(key, notice); focus(key); };
  const undoLine = (key: string) => {
    const notice = notices.get(key);
    return notice && <UndoLine key={key} text={notice.text} spoken={notice.spoken} controlRef={control(key)} onUndo={() => { undo(key); focus(key); }} />;
  };

  return (
    <SettingsPage title="Guardado" backLabel={backLabel} onBack={onBack} compactTitle>
      {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
      <View>
        <Text style={[t.rowTitle, { color: saving.tone === 'warn' ? c.terracota : c.ink }]} accessibilityLiveRegion="polite">{saving.label}</Text>
        {/* #402 (review 5): the line comes from the same counts as the state above, never from its words. */}
        <Text style={meta}>{saving.detail}</Text>
      </View>
      {needsLink ? <SystemButton level="secundario" label={linked ? 'Escribir mi contraseña' : 'Entrar con mi cuenta'} onPress={onOpenAccount} />
        : <SystemButton level="secundario" label="Guardar todo ahora" onPress={() => void api.sync()} />}

      {/* #262 (M3): what a restore of the account took away, kept here to capture again. P-18: with what she needs for
          it, and «Borrar …» because this copy is the only one left. */}
      {lost ? (
        <SettingsGroup title={lost.heading}>
          <Text style={meta}>{lost.intro}</Text>
          {lost.rows.map((row) => undoLine(row.key) ?? (
            <View key={row.key} style={styles.entry}>
              <Text style={body}>{row.label}</Text>
              {row.detail.map((line, index) => <Text key={`${index}:${line}`} style={meta}>{line}</Text>)}
              <Text style={meta}>{row.datum}</Text>
              {/* m3: no action until the account is read after the restore; the datum says how to read it. */}
              {row.action !== null && (
                <View style={styles.recoveredActions}>
                  {/* P-19 B: «Ya lo capturé» first, because it keeps the copy; «Borrar …» stays in danger ink below it. */}
                  {row.hide && (
                    <SystemButton level="terciario" inline style={styles.recoveredAction} controlRef={control(row.key)} label={row.hide.label}
                      onPress={() => { const hide = row.hide!; takeAway(row.key, { text: hide.text, spoken: hide.spoken, about: row.key, write: () => api.hideRecovered(row.entity, row.id, dataScope) }); }} />
                  )}
                  {/* Focus comes back to the row's first step after «Deshacer», never straight to «Borrar». */}
                  <SystemButton level="terciario" inline style={styles.recoveredAction} controlRef={row.hide ? undefined : control(row.key)} label={unbrokenFolio(row.action)} accessibilityLabel={row.action} destructive={row.tone === 'danger'}
                    onPress={() => takeAway(row.key, { text: unbrokenFolio(row.text), spoken: row.spoken, about: row.key, write: () => api.dismissRecovered(row.entity, row.id, dataScope) })} />
                </View>
              )}
            </View>
          ))}
          {/* P-19 B: what she marked «Ya lo capturé» is never out of reach; one step brings it back to the list. */}
          {lost.hidden && (
            <View style={styles.entry}>
              <Text style={meta}>{lost.hidden.text}</Text>
              <View style={styles.actions}>
                <SystemButton level="terciario" inline style={styles.textAction} label={lost.hidden.action} onPress={() => { void api.showHiddenRecovered(dataScope); }} />
              </View>
            </View>
          )}
        </SettingsGroup>
      ) : null}

      {/* #204, alternative A: the sections sit on the cream like «Tu cuenta»; their title and rows order them. */}
      {api.failed.length > 0 ? (
        <SettingsGroup title="Cambios que no se pudieron guardar">
          {failed.map(({ key, entries, erased, opIds, about }) => {
            const entry = entries[0]!;
            const action = failedNoticeAction(entries, erased);
            const notice = failedGroupNotice(entries);
            return undoLine(key) ?? (
            <View key={key} style={styles.entry}>
              <Text style={body}>{notice}</Text>
              {rejectedOrderCapture(entry) ? <Text style={meta}>Revisa esta captura en Pedidos.</Text>
                : paymentsToReview.has(entry.op.opId) ? (notice.includes('en Pedidos.') ? null : <Text style={meta}>Revisa este pago en Pedidos.</Text>)
                : action.datum !== '' ? <Text style={meta}>{action.datum}</Text> : null}
              <View style={styles.actions}>
                {entries.some(({ op }) => changesPricing(op.entity, op.fields)) && <SystemButton level="terciario" inline style={styles.textAction} label="Revisar en Precios" onPress={onOpenPrices} />}
                {!inOrders(entry) && <SystemButton level="terciario" inline style={styles.textAction} controlRef={control(key)} label={action.label} destructive={Boolean(erased)}
                  onPress={() => takeAway(key, { ...action, about, write: () => api.discardFailed(opIds, { dataScope, erases: !!erased }) })} />}
              </View>
            </View>
            );
          })}
        </SettingsGroup>
      ) : null}

      {api.conflicts.length > 0 ? (
        <SettingsGroup title="Cambios al mismo tiempo">
          {api.conflicts.map((entry) => {
            const quote = entry.op.entity === 'quote' ? quoteFor(entry.current?.id ?? '') : undefined;
            return undoLine(entry.opId) ?? (
              <View key={entry.opId} style={styles.entry}>
                <Text style={body}>{conflictNotice(entry)}</Text>
                {paymentsToReview.has(entry.opId) && <Text style={meta}>Revisa este pago en Pedidos.</Text>}
                <View style={styles.actions}>
                  {quote && <SystemButton level="terciario" inline style={styles.textAction} label="Abrir cotización" onPress={() => onOpenQuote(quote)} />}
                  {changesPricing(entry.op.entity, entry.op.fields) && <SystemButton level="terciario" inline style={styles.textAction} label="Revisar en Precios" onPress={onOpenPrices} />}
                  {!paymentsToReview.has(entry.opId) && <SystemButton level="terciario" inline style={styles.textAction} controlRef={control(entry.opId)} label="Entendido"
                    onPress={() => takeAway(entry.opId, { ...conflictNoticeAction(entry), about: '', write: () => api.dismissConflict(entry.opId, dataScope) })} />}
                </View>
              </View>
            );
          })}
        </SettingsGroup>
      ) : null}

      {api.web?.ios && !api.web.standalone ? (
        <Notice tone="ocre" text="En iPhone, agrega esta página a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: así se conserva lo que guardas sin internet." />
      ) : null}
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  textAction: { marginLeft: -spacing.s12 },
  entry: { gap: spacing.s4, paddingVertical: spacing.s8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s16 },
  recoveredAction: { marginLeft: -spacing.s12, maxWidth: '100%' },
  // P56: recovered rows stack their actions vertically so neither label overflows.
  recoveredActions: { flexDirection: 'column', rowGap: spacing.s8 },
});
