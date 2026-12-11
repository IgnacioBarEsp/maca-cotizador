// A flower or supply of the catalog, edited in place like the client and bouquet sheets: the approved round 3 of the
// supply sheet (alternative A, rows that open in place) under the photo of #120 (D-01). Name and price are underlined
// with a pencil, «Compra», «Unidad en la receta» and «Tipo» open their options under the row, and «Más detalles» keeps
// the synonyms, the note, availability and deleting. How it is bought (by piece or by package), its price and season
// price, and whether it is charged with profit (CA-CAT-01, CA-CAT-02, CA-CAT-06). No white boxes: actions are text.
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle } from 'react-native';
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { formatMoney, moneyInput, parseCount, parseMoney } from '../catalog/format';
import { base64Bytes, IMAGE_MAX_BYTES, keepImage, newImageKey, toDataUri, type StoredImage } from '../catalog/images';
import { deactivateMaterial, materialInputOf, removeMaterial, saveMaterial, type BouquetPriceImpact, type MaterialInput, type MaterialRecord } from '../catalog/repository';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { tabLeave } from './tabLeave';
import { BackBar, BackCopy, ConfirmWindow, displayTitle, EditableUnderline, editableInputLine, Notice, PhotoPicker, Screen, Tap, TextAction, Toggle, useBack, styles as kit } from './kit';
import { KIND_NAMES, unitPriceCents, unitWord, type Kind, type Unit } from './labels';
import { TITLE_MAX_SCALE } from './textScale';
import { color, fontAssets, space, TARGET, textInputTarget, type } from './theme';
import { rememberImage, useImageSource } from './useImage';

type Panel = null | 'photo' | 'name' | 'price' | 'units' | 'season' | 'buy' | 'unit' | 'kind';
type Buy = 'pieza' | 'paquete';

const BUY: readonly Buy[] = ['pieza', 'paquete'];
const BUY_NAMES: Record<Buy, string> = { pieza: 'Por pieza', paquete: 'Por paquete' };
const UNITS_COLLAPSED = 3;
const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const UNIT_NAMES = Object.fromEntries(RECIPE_UNITS.map((unit) => [unit, capitalized(unitWord(unit, 2))])) as Record<Unit, string>;

const bouquetCount = (count: number) => `${count} ${count === 1 ? 'ramo' : 'ramos'}`;

function priceNotes(impact: BouquetPriceImpact): string[] {
  const notes: string[] = [];
  if (impact.priceChanges) notes.push(`Cambió el precio de ${bouquetCount(impact.priceChanges)}.`);
  if (impact.seasonalPriceChanges) notes.push(`Cambió el precio de temporada de ${bouquetCount(impact.seasonalPriceChanges)}.`);
  if (impact.needsReview) {
    notes.push(impact.needsReview === 1 ? 'Todavía lo lleva 1 ramo. Revisa su receta.' : `Todavía lo llevan ${bouquetCount(impact.needsReview)}. Revisa sus recetas.`);
  }
  return notes;
}

/** A row whose value opens its options right under it, as in the sheets of the house (round 3, P2). */
function SelectRow({ label, value, open, disabled, controlRef, onPress }: {
  label: string; value: string; open: boolean; disabled: boolean; controlRef: (node: View | null) => void; onPress: () => void;
}) {
  return (
    <Tap ref={controlRef} wide instant expanded={open} disabled={disabled} accessibilityLabel={`${label}, ${value}`}
      onPress={onPress} style={[styles.row, styles.line]}>
      <Text style={[styles.rowLabel, open && styles.rowLabelOpen]}>{label}</Text>
      <View style={styles.rowValue}>
        <Text style={styles.rowValueText}>{value}</Text>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={16} tint={color.muted} />
        </View>
      </View>
    </Tap>
  );
}

/** The options of a row: lines from edge to edge, the chosen one on the price cream with an ink check. */
function Options<T extends string>({ label, options, value, names, onChange, after }: {
  label: string; options: readonly T[]; value: T; names: Record<T, string>; onChange: (value: T) => void; after?: ReactNode;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.options}>
      {options.map((option, index) => {
        const chosen = option === value;
        return (
          <Tap key={option} wide instant accessibilityRole="radio" checked={chosen} accessibilityLabel={names[option]}
            onPress={() => onChange(option)} style={[styles.option, index > 0 && styles.line, chosen && styles.optionChosen]}>
            <Text style={chosen ? styles.optionTextChosen : styles.optionText}>{names[option]}</Text>
            {chosen && <Icon name="check" size={16} />}
          </Tap>
        );
      })}
      {after}
    </View>
  );
}

/** A value written in place: underlined with a pencil, and a field of the same size while it is being written. */
function ValueRow({ label, shown, placeholder, editing, invalid, disabled, controlRef, onOpen, children }: {
  label: string; shown: string; placeholder: string; editing: boolean; invalid: boolean; disabled: boolean;
  controlRef: (node: View | null) => void; onOpen: () => void; children: ReactNode;
}) {
  return (
    <View style={[styles.row, styles.line]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {editing ? children : (
        <Tap ref={controlRef} instant disabled={disabled} accessibilityLabel={`${label}, ${shown || placeholder}`}
          onPress={onOpen} style={styles.valueTap}>
          <Text style={[shown ? styles.valueText : styles.valueEmpty, invalid && styles.invalidText]}>{shown || placeholder}</Text>
          <Icon name="pencil" size={14} />
        </Tap>
      )}
    </View>
  );
}

/**
 * A field as wide as what it holds, underlined like the value it replaces, so the pencil stays beside it. The width
 * comes from a hidden copy of the text, as in the quote editor's price.
 */
function SizedInput({ textStyle, invalid, inputRef, bare = false, value, placeholder, ...props }: TextInputProps & {
  textStyle: StyleProp<TextStyle>; invalid: boolean; inputRef?: (node: TextInput | null) => void; bare?: boolean;
}) {
  const [width, setWidth] = useState(0);
  return (
    <View style={styles.sized}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={styles.measureBox}>
        <Text numberOfLines={1} maxFontSizeMultiplier={props.maxFontSizeMultiplier} style={[textStyle, styles.measure]}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>{value || placeholder}</Text>
      </View>
      <TextInput ref={inputRef} value={value} placeholder={placeholder} placeholderTextColor={color.muted} {...props}
        style={[textStyle, styles.sizedInput, { width: Math.ceil(width) + 6 }, bare ? styles.bareInput : invalid && styles.invalidLine]} />
    </View>
  );
}

export function InsumoScreen({ api, material, initialName = '', onDone, onGuardChange }: {
  api: SessionApi; material: MaterialRecord | null; initialName?: string; onDone: (notice: string) => void;
  onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
}) {
  // «Agregar» on a row a sheet load left out opens a new supply with that row's name already written (#245).
  const [name, setName] = useState(material?.name ?? initialName);
  const [kind, setKind] = useState<Kind>((material?.kind as Kind) ?? 'flor');
  const [unit, setUnit] = useState<Unit>((material?.recipeUnit as Unit) ?? 'tallo');
  const [byPackage, setByPackage] = useState<Buy>((material?.unitsPerPackage ?? 1) > 1 ? 'paquete' : 'pieza');
  const [price, setPrice] = useState(moneyInput(material?.packagePriceCents));
  const [units, setUnits] = useState(String(material && material.unitsPerPackage > 1 ? material.unitsPerPackage : 10));
  const [season, setSeason] = useState(moneyInput(material?.seasonPriceCents));
  const [applyFactor, setApplyFactor] = useState(material?.applyFactor ?? true);
  const initialSynonyms = (material?.synonyms ?? []).join(', ');
  const [synonyms, setSynonyms] = useState(initialSynonyms);
  const [notes, setNotes] = useState(material?.notes ?? '');
  const [active, setActiveState] = useState(material?.active ?? true);
  const [problem, setProblem] = useState('');
  const [inUse, setInUse] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [base] = useState(() => (material ? materialInputOf(material) : undefined));
  const [attempted, setAttempted] = useState(false);
  const [panel, setPanel] = useState<Panel>(material === null && initialName !== '' ? 'price' : null);
  const [allUnits, setAllUnits] = useState(false);
  const [more, setMore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [photoKey, setPhotoKey] = useState<string | null>(material?.photoKey ?? null);
  const [photoNote, setPhotoNote] = useState('');
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ key: string; image: StoredImage; uri: string } | null>(null);
  const photoSeq = useRef(0);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  const controls = useRef(new Map<string, View | TextInput>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: string } | null>(null);
  const focus = useCallback((target: string) => setFocusRequest({ target }), []);
  const control = (target: string) => (node: View | TextInput | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const node = controls.get(focusRequest.target);
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [controls, focusRequest]);

  const snapshot = JSON.stringify([name, kind, unit, byPackage, price, units, season, applyFactor, synonyms, notes, active, photoKey]);
  const [initial] = useState(snapshot);
  const dirty = snapshot !== initial;

  // #264: touching another tab with unsaved changes asks first, as the bouquet sheet does (#168).
  const guardRef = useRef({ saving, dirty });
  guardRef.current = { saving, dirty };
  const leaveTo = useRef<(() => void) | null>(null);
  const requestTabLeave = useCallback((onLeave?: () => void) => {
    const next = tabLeave(guardRef.current.saving, guardRef.current.dirty);
    if (next !== 'preguntar') return next === 'salir';
    leaveTo.current = onLeave ?? null;
    setConfirmDelete(false);
    setPanel(null);
    setLeaving(true);
    return false;
  }, []);
  useEffect(() => {
    onGuardChange?.(requestTabLeave);
    return () => onGuardChange?.(null);
  }, [onGuardChange, requestTabLeave]);

  const { uri: storedPhotoUri, pending: storedPhotoPending } = useImageSource(api, photoKey);
  const photoUri = pendingPhoto && pendingPhoto.key === photoKey ? pendingPhoto.uri : storedPhotoUri;
  const photoRejected = Boolean(photoKey && !(pendingPhoto && pendingPhoto.key === photoKey) && api.rejectedPhotoKeys?.has(photoKey));

  const choosePhoto = async (source: 'camera' | 'library') => {
    if (saving) return;
    const session = api.session;
    const seq = ++photoSeq.current;
    setPickingPhoto(true);
    setPhotoNote('');
    try {
      const result = await takePhoto(source);
      if (!mounted.current || seq !== photoSeq.current) return;
      if ('cancelled' in result) return;
      if ('problem' in result) {
        setPhotoNote(result.problem);
        return;
      }
      if (!session) return;
      if (base64Bytes(result.image.base64) > IMAGE_MAX_BYTES) {
        setPhotoNote('La foto sigue pesando más de 400 KB. Prueba con otra.');
        return;
      }
      const key = newImageKey((count) => Crypto.getRandomBytes(count));
      const uri = toDataUri(result.image);
      setPendingPhoto({ key, image: result.image, uri });
      setPhotoKey(key);
      setPanel(null);
      focus('photoButton');
    } catch (error) {
      if (mounted.current && seq === photoSeq.current) {
        setPhotoNote(error instanceof Error ? error.message : 'No se pudo cargar la foto.');
      }
    } finally {
      if (mounted.current && seq === photoSeq.current) setPickingPhoto(false);
    }
  };

  const priceCents = parseMoney(price);
  const unitsCount = byPackage === 'pieza' ? 1 : parseCount(units);
  const seasonCents = season.trim() === '' ? null : parseMoney(season);
  const errors = {
    name: name.trim() === '' ? 'Escribe el nombre.' : null,
    price: priceCents === null ? 'Escribe el precio en pesos, por ejemplo 250 o 250.50.' : null,
    units: unitsCount === null ? 'Escribe cuántos trae el paquete, por ejemplo 12.' : null,
    season: season.trim() !== '' && seasonCents === null ? 'Escribe un precio en pesos o déjalo vacío.' : null,
  };
  const valid = !errors.name && !errors.price && !errors.units && !errors.season;
  // A new sheet starts clean: a value shows its error once it has text or after a save attempt.
  const shown = (error: string | null, value: string) => (attempted || value.trim() !== '' ? error : null);
  const nameError = attempted ? errors.name : null;
  const priceError = shown(errors.price, price);
  const unitsError = byPackage === 'paquete' ? shown(errors.units, units) : null;
  const seasonError = shown(errors.season, season);
  const each = priceCents !== null && unitsCount !== null && unitsCount > 1 ? unitPriceCents({ packagePriceCents: priceCents, unitsPerPackage: unitsCount }) : null;
  const unitOne = unitWord(unit, 1);

  const save = async () => {
    if (saving || pickingPhoto) return;
    if (!valid || priceCents === null || unitsCount === null) {
      setAttempted(true);
      setProblem('Revisa lo que está marcado en rojo.');
      return;
    }
    setSaving(true);
    setPanel(null);
    const input: MaterialInput = {
      name,
      kind,
      recipeUnit: unit,
      packagePriceCents: priceCents,
      unitsPerPackage: unitsCount,
      seasonPriceCents: seasonCents,
      applyFactor,
      // Untouched text keeps the stored list as is, so an edit of another field never rewrites the synonyms (review N3).
      synonyms: synonyms === initialSynonyms && material ? material.synonyms : synonyms.split(','),
      notes,
      photoKey,
      active,
    };
    let result: Awaited<ReturnType<typeof saveMaterial>> | null;
    try {
      if (pendingPhoto && pendingPhoto.key === photoKey && api.session) {
        await keepImage(api.session.store, pendingPhoto.key, pendingPhoto.image);
        rememberImage(pendingPhoto.key, pendingPhoto.uri);
        setPendingPhoto(null);
      }
      result = await api.change((deps) => saveMaterial(deps, material?.id ?? null, input, base));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar.');
      return;
    } finally {
      setSaving(false);
    }
    if (!result) return;
    const noticeLines = priceNotes(result.impact);
    const confirmation = noticeLines.length > 0 ? 'Listo.' : `Se guardó «${name.trim()}».`;
    if (result.duplicates.length > 0) noticeLines.push('Ojo: ya había otro con ese nombre. Revisa si es el mismo.');
    onDone([confirmation, ...noticeLines].join(' '));
  };

  const remove = async () => {
    if (!material || saving) return;
    setSaving(true);
    const result = await api.change((deps) => removeMaterial(deps, material.id));
    setSaving(false);
    if (!result) return;
    if (result.status === 'in_use') setInUse(result.models);
    else onDone(`Se borró «${material.name}».`);
  };

  const stopUsing = async () => {
    if (!material || saving) return;
    setSaving(true);
    const impact = await api.change((deps) => deactivateMaterial(deps, material.id));
    setSaving(false);
    if (impact) onDone([`«${material.name}» ya no aparece al armar ramos nuevos.`, ...priceNotes(impact)].join(' '));
  };

  /** Close the open row or field and give the focus back to the control that opened it. */
  const close = (target: string) => {
    setPanel(null);
    focus(target);
  };
  const toggle = (next: Exclude<Panel, null>, target: string) => {
    if (panel === next) close(target);
    else setPanel(next);
  };

  /** «Dejar de ofrecer» in the delete window: with unsaved changes it only turns the switch off, as the bouquet sheet does. */
  const stopOffering = () => {
    if (dirty) {
      setActiveState(false);
      focus('delete');
      return;
    }
    void stopUsing();
  };

  const goBack = () => {
    if (saving) return;
    if (leaving) {
      setLeaving(false);
      focus('back');
      return;
    }
    if (confirmDelete) {
      setConfirmDelete(false);
      focus('delete');
      return;
    }
    if (panel !== null && panel !== 'name' && panel !== 'price' && panel !== 'units' && panel !== 'season') {
      close(panel === 'photo' ? 'photoButton' : `${panel}Row`);
      return;
    }
    if (dirty) {
      leaveTo.current = null;
      setPanel(null);
      setLeaving(true);
      return;
    }
    onDone('');
  };
  useBack(goBack, api.phase === 'lista');

  const pickKind = (value: Kind) => {
    setKind(value);
    // A gift or extra starts without profit when it is new, as in the previous form.
    if (!material) setApplyFactor(value !== 'adicional');
    close('kindRow');
  };
  const unitOptions = allUnits || RECIPE_UNITS.indexOf(unit) >= UNITS_COLLAPSED ? RECIPE_UNITS : RECIPE_UNITS.slice(0, UNITS_COLLAPSED);
  const hiddenUnits = RECIPE_UNITS.length - unitOptions.length;
  const nameEditing = panel === 'name' || name.trim() === '';
  const priceEditing = panel === 'price' || price.trim() === '';

  return (
    <View style={styles.flex}>
      <BackBar label="Catálogo" onPress={goBack} controlRef={control('back')} />
      {/* #204: the house window of the bouquet sheet (#201), grown from «‹ Catálogo». */}
      <ConfirmWindow open={leaving} anchor={() => controls.get('back') as View | undefined} label="¿Salir sin guardar los cambios?"
        raised={<BackCopy label="Catálogo" />}
        choices={[
          { label: 'Descartar cambios', danger: true, onPress: () => {
            const target = leaveTo.current;
            leaveTo.current = null;
            onDone('');
            target?.();
          } },
          { label: 'Seguir editando', onPress: () => { leaveTo.current = null; } },
        ]}
        onClose={() => { setLeaving(false); focus('back'); }} />
      <Screen
        contentStyle={styles.content}
        footer={<View style={styles.footer}>
          <TextAction label={saving ? 'Guardando…' : 'Guardar insumo'} disabled={saving || pickingPhoto} onPress={() => void save()} />
        </View>}
      >
        <View style={styles.gapXs}>
          <PhotoPicker
            ref={control('photoButton')}
            uri={photoUri}
            pending={!photoUri && storedPhotoPending}
            fallback={{ material: kind }}
            height={172}
            open={panel === 'photo'}
            hasPhoto={Boolean(photoKey)}
            rejected={photoRejected}
            disabled={saving}
            onOpen={() => setPanel('photo')}
            onClose={() => close('photoButton')}
            onTake={() => void choosePhoto('camera')}
            onPick={() => void choosePhoto('library')}
            onRemove={() => {
              photoSeq.current += 1;
              setPickingPhoto(false);
              setPendingPhoto(null);
              setPhotoKey(null);
              close('photoButton');
            }}
          />
          {photoRejected && (
            <Notice tone="warn">Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.</Notice>
          )}
          {photoNote !== '' && <Notice tone="warn">{photoNote}</Notice>}
        </View>

        <View>
          {nameEditing ? (
            <View style={styles.nameRow}>
              <SizedInput
                inputRef={control('nameInput')}
                textStyle={displayTitle}
                maxFontSizeMultiplier={TITLE_MAX_SCALE}
                invalid={nameError !== null}
                autoFocus={panel === 'name'}
                accessibilityLabel="Nombre"
                value={name}
                editable={!saving}
                onChangeText={setName}
                placeholder="Nueva flor o insumo"
                autoCapitalize="sentences"
                returnKeyType="done"
                onSubmitEditing={() => { if (name.trim() !== '') close('nameButton'); }}
                onBlur={() => { if (panel === 'name' && name.trim() !== '') setPanel(null); }}
              />
              <Icon name="pencil" size={14} />
            </View>
          ) : (
            <Tap ref={control('nameButton')} instant disabled={saving} accessibilityLabel={`Nombre, ${name}`}
              onPress={() => setPanel('name')} style={styles.nameRow}>
              <EditableUnderline maxFontSizeMultiplier={TITLE_MAX_SCALE} style={styles.nameText}>{name}</EditableUnderline>
            </Tap>
          )}
          {nameError && <Text style={styles.error}>{nameError}</Text>}
        </View>

        <View>
          <View style={styles.heroMain}>
            {priceEditing ? (
              <View style={styles.priceRow}>
                <View style={[styles.priceEntry, priceError !== null && styles.invalidLine]}>
                <Text style={[styles.priceText, price.trim() === '' && styles.mutedText]}>$</Text>
                <SizedInput
                  inputRef={control('priceInput')}
                  textStyle={styles.priceText}
                  invalid={priceError !== null}
                  bare
                  autoFocus={panel === 'price'}
                  accessibilityLabel={byPackage === 'paquete' ? 'Precio del paquete' : `Precio de cada ${unitOne}`}
                  value={price}
                  editable={!saving}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  returnKeyType="done"
                  onSubmitEditing={() => { if (price.trim() !== '') close('priceButton'); }}
                  onBlur={() => { if (panel === 'price' && price.trim() !== '') setPanel(null); }}
                />
                </View>
                <Icon name="pencil" size={14} />
              </View>
            ) : (
              <Tap ref={control('priceButton')} instant disabled={saving}
                accessibilityLabel={`Precio, ${priceCents !== null ? formatMoney(priceCents) : price}`}
                onPress={() => setPanel('price')} style={styles.priceRow}>
                <Text style={[styles.priceText, styles.underlined, priceError !== null && styles.invalidText]}>
                  {priceCents !== null ? formatMoney(priceCents) : `$${price}`}
                </Text>
                <Icon name="pencil" size={14} />
              </Tap>
            )}
            <Text style={styles.heroUnit}>{byPackage === 'paquete' ? 'el paquete' : `cada ${unitOne}`}</Text>
          </View>
          {each !== null && <Text style={styles.heroCalc}>{formatMoney(each)} cada {unitOne}</Text>}
          {priceError && <Text style={styles.error}>{priceError}</Text>}
        </View>

        <View style={styles.rows}>
          <SelectRow label="Compra" value={BUY_NAMES[byPackage]} open={panel === 'buy'} disabled={saving}
            controlRef={control('buyRow')} onPress={() => toggle('buy', 'buyRow')} />
          {panel === 'buy' && (
            <Options label="Compra" options={BUY} value={byPackage} names={BUY_NAMES}
              onChange={(value) => { setByPackage(value); close('buyRow'); }} />
          )}
          {byPackage === 'paquete' && (
            <ValueRow label="Cuántos trae" shown={units.trim()} placeholder="10" editing={panel === 'units'}
              invalid={unitsError !== null} disabled={saving} controlRef={control('unitsRow')} onOpen={() => setPanel('units')}>
              <SizedInput
                textStyle={styles.valueType}
                invalid={unitsError !== null}
                autoFocus
                accessibilityLabel="Cuántos trae el paquete"
                value={units}
                editable={!saving}
                onChangeText={setUnits}
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={() => close('unitsRow')}
                onBlur={() => setPanel((open) => (open === 'units' ? null : open))}
              />
            </ValueRow>
          )}
          {unitsError && <Text style={styles.error}>{unitsError}</Text>}
          <SelectRow label="Unidad en la receta" value={UNIT_NAMES[unit]} open={panel === 'unit'} disabled={saving}
            controlRef={control('unitRow')} onPress={() => toggle('unit', 'unitRow')} />
          {panel === 'unit' && (
            <Options label="Unidad en la receta" options={unitOptions} value={unit} names={UNIT_NAMES}
              onChange={(value) => { setUnit(value); close('unitRow'); }}
              after={hiddenUnits > 0 && (
                <Tap wide instant accessibilityLabel={`Ver ${hiddenUnits} más`} onPress={() => setAllUnits(true)} style={[styles.option, styles.line]}>
                  <Text style={styles.moreText}>Ver {hiddenUnits} más</Text>
                  <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={16} tint={color.blue} /></View>
                </Tap>
              )} />
          )}
          <SelectRow label="Tipo" value={KIND_NAMES[kind]} open={panel === 'kind'} disabled={saving}
            controlRef={control('kindRow')} onPress={() => toggle('kind', 'kindRow')} />
          {panel === 'kind' && (
            <Options label="Tipo" options={MATERIAL_KINDS} value={kind} names={KIND_NAMES} onChange={pickKind} />
          )}
          <ValueRow label="Precio de temporada" shown={season.trim() === '' ? '' : seasonCents !== null ? formatMoney(seasonCents) : season}
            placeholder="Opcional" editing={panel === 'season'} invalid={seasonError !== null} disabled={saving}
            controlRef={control('seasonRow')} onOpen={() => setPanel('season')}>
            <SizedInput
              textStyle={styles.valueType}
              invalid={seasonError !== null}
              autoFocus
              accessibilityLabel="Precio de temporada"
              value={season}
              editable={!saving}
              onChangeText={setSeason}
              keyboardType="decimal-pad"
              placeholder="Opcional"
              returnKeyType="done"
              onSubmitEditing={() => close('seasonRow')}
              onBlur={() => setPanel((open) => (open === 'season' ? null : open))}
            />
          </ValueRow>
          {seasonError && <Text style={styles.error}>{seasonError}</Text>}
          <View style={styles.line}>
            <Toggle label="Se cobra con ganancia" value={applyFactor} disabled={saving} onChange={setApplyFactor} />
          </View>
          <Tap ref={control('more')} wide instant expanded={more} accessibilityLabel="Más detalles"
            onPress={() => setMore((open) => {
              if (open) setConfirmDelete(false);
              return !open;
            })}
            style={[styles.row, styles.line]}>
            <Text style={styles.rowLabelOpen}>Más detalles</Text>
            <View style={{ transform: [{ rotate: more ? '-90deg' : '0deg' }] }}>
              <Icon name="chevron" size={16} tint={color.muted} />
            </View>
          </Tap>
        </View>

        {more && (
          <View style={styles.morePanel}>
            <View style={styles.gapXs}>
              <Text style={type.small}>También le dicen</Text>
              <TextInput accessibilityLabel="También le dicen" value={synonyms} editable={!saving} onChangeText={setSynonyms}
                autoCapitalize="none" placeholder="rosa roja, rosa" placeholderTextColor={color.muted} style={styles.inlineNote} />
            </View>
            <View style={styles.gapXs}>
              <Text style={type.small}>Nota</Text>
              <TextInput accessibilityLabel="Nota" value={notes} editable={!saving} onChangeText={setNotes} multiline
                placeholder="Agregar nota" placeholderTextColor={color.muted} style={[styles.inlineNote, styles.multilineNote]} />
            </View>
            {material && <Toggle label="Disponible para ramos nuevos" value={active} disabled={saving} onChange={setActiveState} />}
            {material && !inUse && (
              <View style={styles.actions}>
                <TextAction label="Borrar" tone="danger" disabled={saving} controlRef={control('delete')}
                  onPress={() => { setPanel(null); setConfirmDelete(true); }} />
              </View>
            )}
            {material && !inUse && (
              <ConfirmWindow open={confirmDelete} anchor={() => controls.get('delete') as View | undefined} side="above"
                label={`¿Borrar «${material.name}»?`} disabled={saving}
                raised={<View style={kit.textAction}><Text style={[kit.textActionText, kit.textActionDanger]}>Borrar</Text></View>}
                choices={[
                  { label: `Sí, borrar «${material.name}»`, danger: true, onPress: () => void remove() },
                  ...(active ? [{ label: 'Dejar de ofrecer', onPress: stopOffering }] : []),
                ]}
                onClose={() => { setConfirmDelete(false); focus('delete'); }} />
            )}
            {inUse && (
              <View style={styles.confirm}>
                <Text style={type.body}>No se puede borrar porque lo llevan estos ramos: {inUse.join(', ')}.</Text>
                <View style={styles.actions}>
                  <TextAction label="Dejar de ofrecer" disabled={saving} onPress={stopOffering} />
                </View>
              </View>
            )}
          </View>
        )}

        {problem !== '' && <Text style={styles.error}>{problem}</Text>}
        {api.message !== '' && <Text style={styles.error}>{api.message}</Text>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.md },
  gapXs: { gap: space.xs },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.sm, alignItems: 'flex-end', backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.xl },
  nameRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  // The name is the title of the screen, with its cap (r2-1).
  nameText: { ...displayTitle },
  sized: { flexShrink: 1, minWidth: 0, overflow: 'hidden' },
  measureBox: { position: 'absolute', left: 0, top: 0, width: 2000, flexDirection: 'row', opacity: 0 },
  measure: { flexShrink: 0 },
  bareInput: { borderBottomWidth: 0 },
  sizedInput: { ...textInputTarget, maxWidth: '100%', minWidth: 24, padding: 0, ...editableInputLine },
  heroMain: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm },
  priceRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  priceEntry: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, minWidth: 0, borderBottomWidth: 1.5, borderBottomColor: color.priceEditable },
  priceText: { ...type.bigPrice, fontVariant: ['tabular-nums'] },
  underlined: { textDecorationLine: 'underline', textDecorationColor: color.priceEditable },
  mutedText: { color: color.muted },
  heroUnit: { ...type.body, color: color.muted },
  heroCalc: { fontFamily: fontAssets.serif, fontSize: 17, lineHeight: 22, color: color.ink, fontVariant: ['tabular-nums'] },
  rows: { borderBottomWidth: 1, borderBottomColor: color.line },
  line: { borderTopWidth: 1, borderTopColor: color.line },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingVertical: space.xs },
  rowLabel: { ...type.body, flexShrink: 1 },
  rowLabelOpen: { ...type.strong, flexShrink: 1 },
  rowValue: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  rowValueText: { ...type.strong, textAlign: 'right', flexShrink: 1 },
  valueTap: { minHeight: TARGET, minWidth: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.xs, paddingLeft: space.sm, flexShrink: 1 },
  valueText: { ...type.heading, fontVariant: ['tabular-nums'], textDecorationLine: 'underline', textDecorationColor: color.priceEditable },
  valueEmpty: { ...type.body, color: color.muted, textDecorationLine: 'underline', textDecorationColor: color.priceEditable },
  valueType: { ...type.heading, fontVariant: ['tabular-nums'] },
  invalidLine: { borderBottomColor: color.danger },
  invalidText: { color: color.danger, textDecorationColor: color.danger },
  options: { marginHorizontal: -space.xl, borderTopWidth: 1, borderTopColor: color.line },
  option: { minHeight: TARGET, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  optionChosen: { backgroundColor: color.priceSelected },
  optionText: { ...type.body },
  optionTextChosen: { ...type.strong },
  moreText: { ...type.strong, color: color.blue },
  morePanel: { gap: space.md },
  inlineNote: { ...textInputTarget, ...type.body, borderBottomWidth: 1, borderBottomColor: color.clientEditable, paddingVertical: space.xs },
  multilineNote: { minHeight: 68, textAlignVertical: 'top' },
  confirm: { gap: space.xs, borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.sm },
  error: { ...type.small, fontFamily: fontAssets.sansSemibold, color: color.danger },
});
