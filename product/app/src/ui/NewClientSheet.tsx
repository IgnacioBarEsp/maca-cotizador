import { useEffect, useRef, useState, type Ref } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { ClientRelationship } from '../quote/clientRelationship';
import { ownerWithoutPlus, phoneOwner, phoneProblem, sameNameClients, type NewClientDraft } from '../quote/newClient';
import { saveClient, clientInputOf, type ClientRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { Button, editableInputLine, Notice, scalableSize, Tap, TextAction } from './kit';
import { webWriteStyle } from './OrderKit';
import { KeyboardRoom, Modal } from './sheet';
import { cappedSize, LARGE_TEXT } from './textScale';
import { color, fontAssets, radius, space, TARGET, textInputTarget, type } from './theme';

/**
 * P-05 B (#250): a new client in a short sheet of two facts. Nothing is written until «Guardar clienta»; a phone that is
 * already someone's turns the only button into «Usar esa ficha»; an equal name, or a phone that is someone's without its
 * «+», only warns and offers her file.
 */
export function NewClientSheet({ api, clients, relationship, draft, onDraft, onClose, onOpen }: {
  api: SessionApi;
  clients: readonly ClientRecord[];
  relationship: ClientRelationship;
  draft: NewClientDraft;
  onDraft: (draft: NewClientDraft) => void;
  /** Leaves without writing; the caller keeps the draft while the florist stays in Clientes. */
  onClose: () => void;
  /** The client just saved, or the one that already had the phone; `unfinished` when only the name was the same. */
  onOpen: (id: string, unfinished?: boolean) => void;
}) {
  const [startsInPhone] = useState(() => draft.name !== '');
  const nameInput = useRef<TextInput>(null);
  const phoneInput = useRef<TextInput>(null);
  const scroll = useRef<ScrollView>(null);
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Someone with this phone can arrive from the other account between the warning and the save: the repository finds her.
  const [late, setLate] = useState<ClientRecord | null>(null);
  const owner = phoneOwner(clients, draft.phone) ?? (late && phoneOwner([late], draft.phone));
  const withoutPlus = owner ? null : ownerWithoutPlus(clients, draft.phone);
  const sameName = owner ? [] : sameNameClients(clients, draft.name);

  const ownerId = (owner ?? withoutPlus)?.id;
  const told = Boolean(ownerId || problem || failed);
  // The keyboard opens after the focus, so the sheet shrinks under the field: what was just said, or else the field being
  // written, comes back into what is left of it.
  function reveal() {
    if (told) scroll.current?.scrollToEnd({ animated: false });
    else if (Platform.OS === 'web') {
      const field = [nameInput, phoneInput].map((input) => input.current as unknown as HTMLElement | null).find((input) => input === document.activeElement);
      field?.scrollIntoView({ block: 'nearest' });
    }
  }
  useEffect(() => {
    if (told) scroll.current?.scrollToEnd({ animated: false });
  }, [ownerId, problem, failed, told]);

  function change(values: Partial<NewClientDraft>) {
    if (writing.current) return;
    setProblem(null);
    setFailed(false);
    onDraft({ ...draft, ...values });
  }

  function close() {
    if (!writing.current) onClose();
  }

  async function save() {
    if (writing.current || owner || !draft.name.trim()) return;
    const wrong = phoneProblem(draft.phone);
    setProblem(wrong);
    if (wrong) return;
    writing.current = true;
    setSaving(true);
    setFailed(false);
    let saved: string | undefined;
    try {
      const result = await api.change((deps) => saveClient(deps, null, { ...clientInputOf(), name: draft.name, phone: draft.phone }));
      if (result?.status === 'saved') saved = result.id;
      else if (result?.status === 'duplicate') setLate(result.client);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
    if (saved) onOpen(saved);
  }

  const person = (client: ClientRecord) => <>
    <Text style={styles.personName}>{client.name}</Text>
    <Text style={styles.small}>{relationship.figures(client.id).listDatum}</Text>
  </>;

  return (
    <Modal transparent visible animationType="none" onRequestClose={close}
      onShow={() => { if (Platform.OS !== 'web') (startsInPhone ? phoneInput : nameInput).current?.focus(); }}
      aria-label={Platform.OS === 'web' ? 'Clienta nueva' : undefined}>
      <KeyboardRoom style={styles.veil}>
        <SafeAreaView testID="new-client-sheet" edges={['bottom']} style={styles.sheet} accessibilityViewIsModal={Platform.OS !== 'web'}>
          <ScrollView ref={scroll} onLayout={reveal} style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={LARGE_TEXT} style={styles.title}>Clienta nueva</Text>
              <TextAction label="Cancelar" disabled={saving} onPress={close} />
            </View>
            <View>
              <SheetField label="Nombre" inputRef={nameInput} textStyle={styles.name} value={draft.name} onChangeText={(name) => change({ name })}
                autoFocus={!startsInPhone} autoCapitalize="words" maxLength={SHORT_TEXT_MAX} enterKeyHint="next" editable={!saving}
                submitBehavior="submit" onSubmitEditing={() => phoneInput.current?.focus()} />
              <View accessibilityLiveRegion="polite">
                {sameName.map((client) => (
                  <View key={client.id} style={styles.told}>
                    <Text style={styles.small}>Ya está</Text>
                    <Tap wide disabled={saving} accessibilityLabel={`Ya está ${client.name}, abrir su ficha`} onPress={() => onOpen(client.id, true)} style={styles.person}>
                      {person(client)}
                    </Tap>
                  </View>
                ))}
              </View>
            </View>
            <View>
              <SheetField label="Teléfono" inputRef={phoneInput} textStyle={styles.phone} value={draft.phone} onChangeText={(phone) => change({ phone })}
                autoFocus={startsInPhone} inputMode="tel" autoCapitalize="none" accessibilityHint="Opcional" enterKeyHint="done" editable={!saving}
                onSubmitEditing={() => void save()} />
              <View accessibilityLiveRegion="polite">
                {owner && <View style={styles.told}>
                  <Text style={styles.small}>Ese teléfono es de</Text>
                  <View style={[styles.person, styles.owner]}>{person(owner)}</View>
                </View>}
                {withoutPlus && <View style={styles.told}>
                  <Text style={styles.small}>Sin el «+», es el teléfono de</Text>
                  <Tap wide disabled={saving} accessibilityLabel={`Sin el «+», es el teléfono de ${withoutPlus.name}, abrir su ficha`}
                    onPress={() => onOpen(withoutPlus.id)} style={styles.person}>
                    {person(withoutPlus)}
                  </Tap>
                </View>}
                {problem && <View style={styles.told}><Notice tone="error">{problem}</Notice></View>}
                {failed && <View style={styles.told}><Notice tone="error">{api.message || 'No se guardó la clienta.'}</Notice></View>}
              </View>
            </View>
          </ScrollView>
          {/* Outside the scroll: with the keyboard open, also at 200 %, the only button stays in reach. */}
          <View style={styles.action}>
            {owner
              ? <Button variant="filled" label="Usar esa ficha" onPress={() => onOpen(owner.id)} />
              : <Button variant="filled" label={saving ? 'Guardando…' : 'Guardar clienta'} disabled={saving || !draft.name.trim()} onPress={() => void save()}
                reason={!saving && !draft.name.trim() ? 'Escribe el nombre de la clienta.' : undefined} />}
          </View>
        </SafeAreaView>
      </KeyboardRoom>
    </Modal>
  );
}

/** A field of a short sheet: its name over the line it is written on, at least 48 px tall. */
export function SheetField({ label, inputRef, textStyle, ...props }: Omit<TextInputProps, 'style' | 'onFocus' | 'onBlur'> & {
  label: string; inputRef: Ref<TextInput>; textStyle: TextStyle;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Text style={styles.small}>{label}</Text>
      <TextInput {...props} ref={inputRef} accessibilityLabel={label} autoCorrect={false} underlineColorAndroid="transparent"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={[textStyle, editableInputLine, styles.input, focused && styles.inputFocused, Platform.OS === 'web' && webWriteStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  veil: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.ink + '99' },
  sheet: { backgroundColor: color.cream, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, maxHeight: '90%' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fields: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  input: { ...textInputTarget, paddingHorizontal: 0, paddingTop: space.xs, paddingBottom: space.xs + 1 },
  inputFocused: { borderBottomWidth: 2, borderBottomColor: color.ink, paddingBottom: space.xs },
  title: { ...type.title, fontSize: cappedSize(type.title.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.title.lineHeight, LARGE_TEXT) },
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  name: { fontFamily: fontAssets.serif, fontSize: scalableSize(type.heading.fontSize), color: color.ink },
  phone: { fontFamily: fontAssets.sans, fontSize: scalableSize(type.body.fontSize), color: color.text },
  told: { paddingTop: space.sm },
  person: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  owner: { minHeight: 32 },
  personName: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight), flexShrink: 1, minWidth: 0 },
  action: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xl },
});
