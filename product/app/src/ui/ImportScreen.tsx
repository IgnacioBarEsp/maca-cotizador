// «Cargar desde Excel» (P-04 A, #245): Catálogo abre el selector del sistema y esta pantalla llega ya con el plan. Una sola
// decisión: la cifra de lo que entra, lo que queda por corregir y «Así se van a cargar», con el único botón en el pie.
// Sin archivo (se canceló el selector o se cambió) ofrece elegir otro, el catálogo completo o pegar las celdas; lo
// pegado se revisa con «Revisar la lista», para que el plan no cambie mientras se escribe.
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View } from 'react-native';
import { IMPORT_COLUMNS, importCatalog, parseDelimited, type ImportResult } from '../../../shared/src/domain/catalog-import';
import { importCatalogFlexible, importColumnLabels, type SheetReading } from '../../../shared/src/domain/catalog-import-flexible';
import { PACKAGE_MAX_BYTES, planCatalogPackage, rejectedPlan, TOO_LARGE, type CatalogPlan } from '../../../shared/src/domain/catalog-package';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { formatMoney, keepTogether } from '../catalog/format';
import { importCatalogPackage } from '../catalog/package';
import { importMaterialsWithIds, type ImportedMaterial } from '../catalog/repository';
import { looksLikeXlsx, readXlsxText, XLSB_MIME, XLSX_MESSAGES, XLSX_MIME } from '../catalog/xlsx';
import { pickNativeSheet, type PickedSheetFile } from '../platform/import-files';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, BackBar, BackCopy, Body, Button, ConfirmWindow, Field, Heading, Notice, Screen, TextAction, Title, scalableSize, useBack } from './kit';
import { unitWord } from './labels';
import { tabLeave } from './tabLeave';
import { cappedSize, LARGE_TEXT } from './textScale';
import { color, fontAssets, space, type } from './theme';

const SHEET_MAX_BYTES = 2 * 1024 * 1024;
const SHEET_ACCEPT = `.csv,.tsv,.txt,.xlsx,.xlsb,text/csv,text/plain,text/tab-separated-values,${XLSX_MIME},${XLSB_MIME}`;
const PACKAGE_ACCEPT = '.json,application/json';

export type SheetSource =
  | { kind: 'none' }
  | { kind: 'file'; name: string; text: string; format?: 'xlsx' }
  | { kind: 'paste'; text: string };

/** What entered in one sheet load: Catálogo marks it «Nuevo», offers «Deshacer» and names each row that stayed out. */
export interface SheetLoad {
  /** What the load created, with the fields it wrote: «Deshacer» removes only what is still the same (review M1). */
  created: ImportedMaterial[];
  /** Why the load stopped half way, or null when every ready row entered (review Minor 1). */
  stopped: string | null;
  sourceLabel: string;
  skipped: { line: number; name: string | null; reason: string }[];
}

/** How the screen opens: with the file the florist just picked, or empty after a cancelled picker. */
export type ImportStart = { kind: 'file'; file: PickedSheetFile } | { kind: 'empty'; error?: string };

type ListPlan = {
  kind: 'lista';
  sourceLabel: string;
  rowNames: Map<number, string>;
  result: ImportResult;
  reading: SheetReading | null;
};
type Review = ListPlan | { kind: 'catalogo'; name: string; plan: CatalogPlan };

/**
 * Opens the system picker from the tap itself (a browser only opens it inside a gesture). Resolves with the file, or
 * null when the florist cancels. A browser without the cancel event never resolves; `releaseOnReturn` frees the
 * caller's lock when the page gets its focus back, so «Cargar desde Excel» keeps answering (review Minor 2).
 */
export function pickSheetFile(wholeCatalog = false): Promise<PickedSheetFile | null> {
  if (Platform.OS !== 'web') return wholeCatalog ? Promise.resolve(null) : pickNativeSheet();
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = wholeCatalog ? PACKAGE_ACCEPT : SHEET_ACCEPT;
    input.onchange = () => {
      const file = input.files?.[0];
      resolve(file ? {
        name: file.name,
        size: file.size,
        type: file.type,
        text: () => file.text(),
        bytes: async () => new Uint8Array(await file.arrayBuffer()),
      } : null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/**
 * Calls `release` a moment after the page gets its focus back from the system picker (focus or visibility), so a
 * picker closed without any event never leaves the caller locked. The delay lets a late `change` arrive first. Web
 * only; returns the cleanup.
 */
export function releaseOnReturn(release: () => void, delayMs = 1000): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  let timer: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { cleanup(); release(); }, delayMs);
  };
  const cleanup = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    window.removeEventListener('focus', schedule);
    document.removeEventListener('visibilitychange', schedule);
  };
  window.addEventListener('focus', schedule);
  document.addEventListener('visibilitychange', schedule);
  return cleanup;
}

export function sheetImportNotice(created: number, invalid: number): string {
  const count = created === 1 ? 'Se cargó 1 flor o insumo.' : `Se cargaron ${created} flores e insumos.`;
  if (invalid === 0) return count;
  return count + (invalid === 1 ? ' 1 fila quedó por corregir.' : ` ${invalid} filas quedaron por corregir.`);
}

/** «11 flores e insumos», «1 flor o insumo»: the figure of the plan and the label of its only button. */
export function materialsCount(count: number): string {
  return count === 1 ? '1 flor o insumo' : `${count} flores e insumos`;
}

/** The line under the figure: what is ready and what stays out, in one line. */
export function planSummary(ready: number, invalid: number): string {
  const head = ready === 1 ? 'lista para cargar' : 'listos para cargar';
  if (invalid === 0) return head;
  return `${head} · ${invalid === 1 ? '1 fila por corregir' : `${invalid} filas por corregir`}`;
}

export function sourceLabelFor(source: SheetSource): string {
  if (source.kind === 'file') return source.name;
  if (source.kind === 'paste') return 'Lista pegada';
  return '';
}

export function rowNamesFromSheet(text: string): Map<number, string> {
  const names = new Map<number, string>();
  const firstLine = text.replace(/^﻿/, '').split(/\r?\n/).find((line) => line.trim() !== '') ?? '';
  if (!firstLine) return names;
  const counts = ['\t', ';', ','].map((delimiter) => ({ delimiter, count: firstLine.split(delimiter).length - 1 }));
  counts.sort((a, b) => b.count - a.count);
  const delimiter = counts[0] && counts[0].count > 0 ? counts[0].delimiter : ',';
  const [header, ...rows] = parseDelimited(text, delimiter);
  if (!header) return names;
  const nameCol = header.cells.findIndex((cell) => normalizeName(cell).replace(/[\s-]+/g, '_') === 'nombre');
  if (nameCol < 0) return names;
  for (const row of rows) {
    const value = (row.cells[nameCol] ?? '').replace(/\s+/g, ' ').trim();
    if (value) names.set(row.line, value);
  }
  return names;
}

export function formatErrorReason(reason: string): string {
  const trimmed = reason.trim();
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return capitalized.endsWith('.') ? capitalized : `${capitalized}.`;
}

/** «Fila 7: falta el precio.»: the row and its reason, in the florist's words, under the row's name. */
export function rowProblem(line: number, reason: string): string {
  const text = formatErrorReason(reason);
  return `Fila ${line}: ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

/** «$450.00 × 25 tallos», «$70.00 por tallo»: how one row will be read, beside its name. */
export function draftPriceLine(draft: { packagePriceCents: number; unitsPerPackage: number; recipeUnit: string; applyFactor: boolean }): string {
  const amount = formatMoney(draft.packagePriceCents);
  const per = draft.unitsPerPackage === 1 ? `por ${draft.recipeUnit}` : `× ${draft.unitsPerPackage} ${unitWord(draft.recipeUnit, draft.unitsPerPackage)}`;
  return `${amount} ${per}${draft.applyFactor ? '' : ' · a su precio'}`;
}

/** The plan of a sheet or pasted list, or null while there is nothing to read. */
export function planSheet(source: SheetSource, existingNames: string[]): ListPlan | null {
  if (source.kind === 'none' || source.text.trim() === '') return null;
  const flexible = source.kind === 'file' && source.format === 'xlsx'
    ? importCatalogFlexible(source.text, existingNames)
    : null;
  return {
    kind: 'lista',
    sourceLabel: sourceLabelFor(source),
    rowNames: rowNamesFromSheet(flexible ? flexible.reading.text : source.text),
    result: flexible?.result ?? importCatalog(source.text, existingNames),
    reading: flexible?.reading ?? null,
  };
}

/** A readable list with no row ready, or a list the import cannot read at all: «Corrige el archivo en Excel». */
export function needsExcelFix(result: ImportResult): boolean {
  return Boolean(result.fatal) || (result.drafts.length === 0 && result.rows > 0);
}

/**
 * #264: what touching another tab or «‹ Catálogo» would lose. Rows ready to load, or a list being pasted by hand.
 * After a failed load, «Corrige el archivo en Excel» or a rejected catalog there is nothing to lose (review M1, m1),
 * and text left in the paste field only counts while that field is on screen (review m2).
 */
export function importHasProgress({ canLoad, failed, pasting, pasteText }: {
  canLoad: boolean; failed: boolean; pasting: boolean; pasteText: string;
}): boolean {
  if (pasting) return pasteText.trim() !== '';
  return canLoad && !failed;
}

/** #264: «‹ Catálogo» stays still while loading, closes an open window, asks with progress, else leaves. */
export function importBack({ writing, leaving, progress }: {
  writing: boolean; leaving: boolean; progress: boolean;
}): 'quedarse' | 'cerrar' | 'preguntar' | 'salir' {
  if (writing) return 'quedarse';
  if (leaving) return 'cerrar';
  return progress ? 'preguntar' : 'salir';
}

export function ImportScreen({ api, start, onDone, onGuardChange }: {
  api: SessionApi; start: ImportStart; onDone: (notice: string, load?: SheetLoad) => void;
  onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
}) {
  const [source, setSource] = useState<SheetSource>({ kind: 'none' });
  const [pasting, setPasting] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [reading, setReading] = useState(start.kind === 'file');
  const [fileError, setFileError] = useState(start.kind === 'empty' ? start.error ?? '' : '');
  const [packageReview, setPackageReview] = useState<Review | null>(null);
  const [importing, setImporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const writing = useRef(false);
  const mounted = useRef(true);
  const request = useRef(0);
  const web = Platform.OS === 'web';
  const materials = (api.catalog?.materials ?? []).map((material) => material.name);
  const models = (api.catalog?.models ?? []).map((model) => model.name);

  const review: Review | null = pasting ? null : packageReview ?? planSheet(source, materials);
  const canLoad = review?.kind === 'lista' ? !review.result.fatal && review.result.drafts.length > 0
    : review?.kind === 'catalogo' && !review.plan.fatal && review.plan.materials.length + review.plan.bouquets.length > 0;
  const isRecovery = review?.kind === 'lista' && needsExcelFix(review.result);

  useEffect(() => {
    mounted.current = true;
    if (start.kind === 'file') void readFile(start.file, false);
    return () => {
      mounted.current = false;
      request.current += 1;
    };
  }, []);

  const clear = () => {
    request.current += 1;
    setSource({ kind: 'none' });
    setPackageReview(null);
    setFileError('');
    setFailed(false);
    setReading(false);
    setPasting(false);
    api.setMessage('');
  };

  // #264: touching another tab or «‹ Catálogo» with a plan in progress asks first, like the bouquet and supply sheets.
  const progress = importHasProgress({ canLoad: Boolean(canLoad), failed, pasting, pasteText });
  const backControl = useRef<View>(null);
  const [leaving, setLeaving] = useState(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const leaveTo = useRef<(() => void) | null>(null);
  const requestTabLeave = useCallback((onLeave?: () => void) => {
    const next = tabLeave(writing.current, progressRef.current);
    if (next !== 'preguntar') return next === 'salir';
    leaveTo.current = onLeave ?? null;
    setLeaving(true);
    return false;
  }, []);
  useEffect(() => {
    onGuardChange?.(requestTabLeave);
    return () => onGuardChange?.(null);
  }, [onGuardChange, requestTabLeave]);

  // Review M2: closing the window gives the focus back to «‹ Catálogo», like the bouquet and supply sheets.
  const focusBack = () => {
    const node = backControl.current;
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  };

  const back = () => {
    const next = importBack({ writing: writing.current, leaving, progress: progressRef.current });
    if (next === 'quedarse') return;
    if (next === 'cerrar') {
      setLeaving(false);
      focusBack();
      return;
    }
    // #264: with a plan in progress, «‹ Catálogo» asks the same as touching another tab.
    if (next === 'preguntar') {
      leaveTo.current = null;
      setLeaving(true);
      return;
    }
    request.current += 1;
    api.setMessage('');
    onDone('');
  };
  useBack(back, api.phase === 'lista');

  async function readFile(file: PickedSheetFile, wholeCatalog: boolean) {
    const mine = ++request.current;
    const current = () => mounted.current && request.current === mine;
    setSource({ kind: 'none' });
    setPackageReview(null);
    setFileError('');
    setFailed(false);
    setPasting(false);
    setReading(true);
    try {
      const limit = wholeCatalog ? PACKAGE_MAX_BYTES : SHEET_MAX_BYTES;
      if (file.size === null || file.size > limit) {
        if (!current()) return;
        if (wholeCatalog) setPackageReview({ kind: 'catalogo', name: file.name, plan: rejectedPlan(TOO_LARGE) });
        else setFileError(file.size === null
          ? 'No pude comprobar cuánto pesa el archivo. Prueba con otro o pega tus celdas.'
          : 'El archivo pasa de 2 MB. Divídelo en tandas.');
        return;
      }
      if (!wholeCatalog && (/\.xlsb$/i.test(file.name) || file.type?.toLowerCase() === XLSB_MIME)) {
        setFileError(XLSX_MESSAGES.unsupported);
        return;
      }
      if (!wholeCatalog) {
        const bytes = await file.bytes();
        if (!current()) return;
        if (looksLikeXlsx(bytes) || /\.xlsx$/i.test(file.name) || file.type?.toLowerCase() === XLSX_MIME) {
          const workbook = await readXlsxText(bytes);
          if (!current()) return;
          if ('error' in workbook) setFileError(workbook.error);
          else setSource({ kind: 'file', name: file.name, text: workbook.text, format: 'xlsx' });
          return;
        }
      }
      const content = await file.text();
      if (!current()) return;
      if (wholeCatalog) setPackageReview({ kind: 'catalogo', name: file.name, plan: planCatalogPackage(content, materials, models) });
      else setSource({ kind: 'file', name: file.name, text: content });
    } catch {
      if (current()) setFileError(wholeCatalog ? 'No pude leer el archivo. Elígelo otra vez.' : 'No pude leer el archivo. Elígelo otra vez o pega tus celdas.');
    } finally {
      if (current()) setReading(false);
    }
  }

  // Choosing another file keeps the current plan until a new file arrives: a cancelled picker changes nothing.
  async function choose(wholeCatalog: boolean) {
    if (writing.current) return;
    const mine = ++request.current;
    try {
      const file = await pickSheetFile(wholeCatalog);
      if (!mounted.current || request.current !== mine || !file) return;
      await readFile(file, wholeCatalog);
    } catch {
      if (mounted.current && request.current === mine) {
        clear();
        setFileError('No pude leer el archivo. Elígelo otra vez o pega tus celdas.');
      }
    }
  }

  async function confirm() {
    if (!review || !canLoad || failed || writing.current) return;
    writing.current = true;
    setImporting(true);
    try {
      if (review.kind === 'catalogo') {
        const loaded = await api.change((deps) => importCatalogPackage(deps, review.plan, (count) => Crypto.getRandomBytes(count)));
        if (loaded !== null) {
          onDone(`Se cargaron ${loaded.materials} flores e insumos y ${loaded.bouquets} ramos (${loaded.photos} con foto). Las fotos se suben solas cuando haya internet.`);
          return;
        }
      } else {
        const loaded = await api.change((deps) => importMaterialsWithIds(deps, review.result.drafts));
        // A load stopped half way still hands over what entered, so it is marked «Nuevo» and can be undone.
        if (loaded !== null && (loaded.failure === null || loaded.created.length > 0)) {
          onDone(sheetImportNotice(loaded.created.length, review.result.invalid.length), {
            created: loaded.created,
            stopped: loaded.failure?.message ?? null,
            sourceLabel: review.sourceLabel,
            skipped: review.result.invalid.map((problem) => ({
              line: problem.line, name: review.rowNames.get(problem.line) ?? null, reason: formatErrorReason(problem.reason),
            })),
          });
          return;
        }
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      writing.current = false;
      setImporting(false);
    }
  }

  const loadLabel = review?.kind === 'catalogo'
    ? `Cargar ${materialsCount(review.plan.materials.length)} y ${review.plan.bouquets.length === 1 ? '1 ramo' : `${review.plan.bouquets.length} ramos`}`
    : review?.kind === 'lista' ? `Cargar ${materialsCount(review.result.drafts.length)}` : '';

  const reviewPaste = () => {
    if (pasteText.trim() === '') return;
    request.current += 1;
    setReading(false);
    setFileError('');
    setPackageReview(null);
    setSource({ kind: 'paste', text: pasteText });
    setPasting(false);
  };

  // One action per state, at the foot: load the plan, review what was pasted, or go back to choosing when the file
  // cannot load at all.
  const footer = pasting ? (
    <View style={styles.footer}>
      <Button variant="outline" wrapLabel label="Revisar la lista" onPress={reviewPaste} disabled={pasteText.trim() === ''} />
    </View>
  ) : isRecovery ? (
    <View style={styles.footer}>
      <Button variant="outline" wrapLabel label="Elegir archivo o pegar celdas" onPress={clear} />
    </View>
  ) : canLoad && !failed ? (
    <View style={styles.footer}>
      <Button variant="outline" wrapLabel label={importing ? 'Cargando…' : loadLabel} onPress={() => void confirm()} disabled={importing} />
    </View>
  ) : undefined;

  const sourceLabel = pasting ? '' : review?.kind === 'catalogo' ? review.name : sourceLabelFor(source);

  return (
    <View style={styles.flex}>
      <BackBar label="Catálogo" onPress={back} controlRef={backControl} />
      <ConfirmWindow open={leaving} anchor={() => backControl.current} label="¿Salir sin cargar la lista?"
        raised={<BackCopy label="Catálogo" />}
        choices={[
          {
            label: 'Descartar la carga', danger: true, onPress: () => {
              const target = leaveTo.current;
              leaveTo.current = null;
              request.current += 1;
              api.setMessage('');
              onDone('');
              target?.();
            },
          },
          { label: 'Seguir con la carga', onPress: () => { leaveTo.current = null; } },
        ]}
        onClose={() => {
          setLeaving(false);
          focusBack();
        }} />
      <Screen scrollKey={isRecovery ? 'corregir' : 'plan'} footer={footer} contentStyle={styles.content}>
        <Title>{isRecovery ? 'Corrige el archivo en Excel' : 'Cargar desde Excel'}</Title>
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}

        {sourceLabel !== '' && (
          <View style={styles.sourceRow}>
            <Text style={styles.sourceName}>{sourceLabel}</Text>
            <TextAction label="Cambiar" disabled={importing} accessibilityLabel={`Cambiar ${sourceLabel}`}
              onPress={() => (source.kind === 'paste' && review?.kind !== 'catalogo' ? setPasting(true) : void choose(review?.kind === 'catalogo'))} />
          </View>
        )}
        {reading && <Body muted>Leyendo el archivo…</Body>}
        {fileError !== '' && <Notice tone="error">{fileError}</Notice>}

        {review === null && !pasting && <>
          <ActionRows>
            <ActionRow label="Elegir archivo" icon="file" onPress={() => void choose(false)} />
            {web && <ActionRow label="Elegir archivo del catálogo completo" icon="file" tone="blue" onPress={() => void choose(true)} />}
            <ActionRow label="Pegar celdas" tone="blue" onPress={() => { clear(); setPasting(true); }} />
          </ActionRows>
          <Body muted>Excel (.xlsx) o CSV</Body>
        </>}

        {pasting && <>
          <View style={styles.sourceRow}>
            <Text style={styles.sourceName}>Lista pegada</Text>
            <TextAction label="Elegir archivo" disabled={importing} onPress={() => void choose(false)} />
          </View>
          <Body muted>Copia las celdas de tu hoja con sus títulos. Los cuatro primeros son obligatorios: {IMPORT_COLUMNS.join(', ')}.</Body>
          <Field plain label="Tu lista" value={pasteText} multiline autoCapitalize="none" onChangeText={setPasteText} />
        </>}

        {review?.kind === 'catalogo' && <PackageReview name={review.name} plan={review.plan} />}
        {review?.kind === 'lista' && (isRecovery
          ? <Recovery review={review} />
          : <ListReview review={review} />)}

        {failed && <>
          <Notice tone="error">Revisa en Catálogo qué se alcanzó a guardar antes de cargar otra vez.</Notice>
          <ActionRows><ActionRow label="Volver a Catálogo" onPress={() => { api.setMessage(''); onDone(''); }} /></ActionRows>
        </>}
      </Screen>
    </View>
  );
}

function Recovery({ review }: { review: ListPlan }) {
  if (review.result.fatal) return <Notice tone="error">{review.result.fatal}</Notice>;
  return (
    <View style={styles.errorList}>
      <Text style={styles.diagnosisCount}>{`0 de ${review.result.rows} ${review.result.rows === 1 ? 'fila lista' : 'filas listas'} para cargar`}</Text>
      {review.result.invalid.map((problem) => {
        const rowName = review.rowNames.get(problem.line);
        return (
          <View key={problem.line} style={styles.errorItem}>
            <Text style={styles.errorTitle}>{`Fila ${problem.line}${rowName ? ' · ' + rowName : ''}`}</Text>
            <Text style={styles.errorReason}>{formatErrorReason(problem.reason)}</Text>
          </View>
        );
      })}
    </View>
  );
}

function PackageReview({ name, plan }: { name: string; plan: CatalogPlan }) {
  if (plan.fatal) return <Notice tone="error">{plan.fatal}</Notice>;
  const existing = plan.existingMaterials.length + plan.existingBouquets.length;
  return <>
    <Body>«{name}» trae {plan.materials.length} flores e insumos y {plan.bouquets.length} ramos ({plan.bouquets.filter((bouquet) => bouquet.photo).length} con foto).</Body>
    {existing > 0 && <Body>Ya tienes {existing} y se conservan como están.</Body>}
    {plan.problems.map((problem, index) => <Body key={index}>{problem}</Body>)}
  </>;
}

export function ListReview({ review: { rowNames, result, reading } }: { review: ListPlan }) {
  if (result.fatal) return <Notice tone="error">{result.fatal}</Notice>;
  // [Local] P-23 B: one line per Excel column, grouped by whether it was used.
  const usedColumns = reading?.columns.filter(({ column }) => column !== null) ?? [];
  const ignoredColumns = reading?.columns.filter(({ column }) => column === null) ?? [];
  return <>
    <View style={styles.figure}>
      <Text maxFontSizeMultiplier={LARGE_TEXT} style={styles.figureText} accessibilityRole="header">{materialsCount(result.drafts.length)}</Text>
      <Text style={styles.small}>{planSummary(result.drafts.length, result.invalid.length)}</Text>
    </View>
    {usedColumns.length > 0 && (
      <View style={styles.section}>
        <Text style={styles.groupLabel}>Usé:</Text>
        {usedColumns.map(({ index, header, column }) => column && (
          <Body muted key={index}>{header.trim() || `Columna ${index + 1}`} → {importColumnLabels[column]}</Body>
        ))}
      </View>
    )}
    {ignoredColumns.length > 0 && (
      <View style={styles.section}>
        <Text style={styles.groupLabel}>Dejé fuera:</Text>
        {ignoredColumns.map(({ index, header, why }) => (
          <Body muted key={index}>{header.trim() || `Columna ${index + 1}`}: {why}</Body>
        ))}
      </View>
    )}
    {result.invalid.length > 0 && (
      <View style={styles.section}>
        <Text style={styles.small}>Por corregir</Text>
        {result.invalid.map((problem) => (
          <View key={problem.line} style={styles.problem}>
            <Text style={styles.rowName}>{rowNames.get(problem.line) ?? `Fila ${problem.line}`}</Text>
            <Text style={styles.problemReason}>{keepTogether(rowProblem(problem.line, problem.reason))}</Text>
          </View>
        ))}
      </View>
    )}
    {result.duplicates.length > 0 && (
      <View style={styles.section}>
        <Heading>Nombres repetidos</Heading>
        <Body muted>Las filas repetidas se cargarán. Revísalas antes de continuar.</Body>
        {result.duplicates.map((duplicate) => <Body key={duplicate.line}>
          {keepTogether(`«${duplicate.name}» ${duplicate.firstLine === null ? 'ya está en tu catálogo' : `repite la fila ${duplicate.firstLine} de tu hoja`}.`)}
        </Body>)}
      </View>
    )}
    {result.drafts.length > 0 && (
      <View style={styles.section}>
        <Text style={styles.small}>Así se van a cargar</Text>
        <View>
          {result.drafts.map((draft, index) => (
            <View key={draft.line} style={[styles.draftRow, index > 0 && result.drafts.length >= 4 && styles.draftDivider]}>
              <Text style={styles.draftName}>{draft.name}</Text>
              <Text style={styles.draftPrice}>{keepTogether(draftPriceLine(draft))}</Text>
            </View>
          ))}
        </View>
      </View>
    )}
  </>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  content: { paddingBottom: space.xxl },
  sourceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  sourceName: { flexShrink: 1, fontFamily: fontAssets.sans, fontSize: scalableSize(15), lineHeight: scalableSize(22), color: color.text },
  figure: { gap: space.xs },
  // The figure grows at most to 1.5× with large text, like the Catálogo title, so the plan still fits under it (#190).
  figureText: { ...type.bigPrice, fontSize: cappedSize(type.bigPrice.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.bigPrice.lineHeight, LARGE_TEXT) },
  small: { fontFamily: fontAssets.sans, fontSize: scalableSize(13), lineHeight: scalableSize(19), color: color.muted },
  groupLabel: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), lineHeight: scalableSize(22) },
  section: { gap: space.xs },
  problem: { gap: space.xs },
  rowName: { fontFamily: fontAssets.serif, fontSize: scalableSize(18), lineHeight: scalableSize(24), color: color.ink },
  problemReason: { fontFamily: fontAssets.sans, fontSize: scalableSize(13), lineHeight: scalableSize(19), color: color.danger },
  draftRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: space.md, paddingVertical: space.sm },
  draftDivider: { borderTopWidth: 1, borderTopColor: color.line },
  draftName: { flexShrink: 1, fontFamily: fontAssets.sans, fontSize: scalableSize(15), lineHeight: scalableSize(22), color: color.text },
  draftPrice: { fontFamily: fontAssets.serif, fontSize: scalableSize(15), lineHeight: scalableSize(22), color: color.ink },
  diagnosisCount: { fontFamily: fontAssets.sansSemibold, fontSize: 16, lineHeight: 22, color: color.danger },
  errorList: { borderLeftWidth: 3, borderLeftColor: color.danger, paddingLeft: space.md, gap: space.md },
  errorItem: { gap: 2 },
  errorTitle: { fontFamily: fontAssets.sansSemibold, fontSize: 15, lineHeight: 21, color: color.ink },
  errorReason: { fontFamily: fontAssets.sans, fontSize: 14, lineHeight: 20, color: color.text },
  footer: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
});
