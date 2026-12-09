import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { IMPORT_COLUMNS, importCatalog, parseDelimited, type ImportResult } from '../../../shared/src/domain/catalog-import';
import { PACKAGE_MAX_BYTES, planCatalogPackage, rejectedPlan, TOO_LARGE, type CatalogPlan } from '../../../shared/src/domain/catalog-package';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { formatMoney, keepTogether } from '../catalog/format';
import { importCatalogPackage } from '../catalog/package';
import { importMaterials } from '../catalog/repository';
import { pickNativeSheet, type PickedSheetFile } from '../platform/import-files';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, BackBar, Body, Button, Field, Heading, Notice, Screen, Title, useBack } from './kit';
import { GoldRibbon } from './OrderKit';
import { pricingMoney } from './pricingPreview';
import { color, fontAssets, space } from './theme';

const SHEET_MAX_BYTES = 2 * 1024 * 1024;
export const IMPORT_STEPS = ['Elegir archivo', 'Revisar el plan', 'Cargar'] as const;
type Step = 1 | 2 | 3;

export type SheetSource =
  | { kind: 'none' }
  | { kind: 'file'; name: string; text: string }
  | { kind: 'paste'; text: string };

type Review =
  | { kind: 'lista'; sourceLabel: string; rowNames: Map<number, string>; result: ImportResult }
  | { kind: 'catalogo'; name: string; plan: CatalogPlan };

export function importStep(step: Step, direction: 'back' | 'next', canLoad: boolean): Step | null {
  if (direction === 'back') return step === 3 ? 2 : step === 2 ? 1 : null;
  return step === 1 ? 2 : step === 2 && canLoad ? 3 : step;
}

export function sheetImportNotice(created: number, invalid: number): string {
  const count = created === 1 ? 'Se cargó 1 flor o insumo.' : `Se cargaron ${created} flores e insumos.`;
  if (invalid === 0) return count;
  return count + (invalid === 1 ? ' 1 fila quedó por corregir.' : ` ${invalid} filas quedaron por corregir.`);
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

function formatErrorReason(reason: string): string {
  const trimmed = reason.trim();
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return capitalized.endsWith('.') ? capitalized : `${capitalized}.`;
}

export function ImportScreen({ api, onDone }: { api: SessionApi; onDone: (notice: string) => void }) {
  const [step, setStep] = useState<Step>(1);
  const [source, setSource] = useState<SheetSource>({ kind: 'none' });
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [importing, setImporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const writing = useRef(false);
  const mounted = useRef(true);
  const pickerToken = useRef(0);
  const fileRequest = useRef(0);
  const sourceVersion = useRef(0);
  const web = Platform.OS === 'web';
  const materials = (api.catalog?.materials ?? []).map((material) => material.name);
  const models = (api.catalog?.models ?? []).map((model) => model.name);
  const text = source.kind === 'none' ? '' : source.text;
  const canLoad = review?.kind === 'lista' ? !review.result.fatal && review.result.drafts.length > 0
    : review?.kind === 'catalogo' && !review.plan.fatal && review.plan.materials.length + review.plan.bouquets.length > 0;
  const zeroValidRows = review?.kind === 'lista' && !review.result.fatal && review.result.drafts.length === 0 && review.result.rows > 0;
  const fatalListReview = review?.kind === 'lista' && Boolean(review.result.fatal);
  const isRecovery = step === 2 && (zeroValidRows || fatalListReview) && review?.kind === 'lista';
  const ribbon = <GoldRibbon progress={step / IMPORT_STEPS.length} />;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      pickerToken.current += 1;
      fileRequest.current += 1;
    };
  }, []);

  const cancelPendingPickerAndRead = () => {
    pickerToken.current += 1;
    fileRequest.current += 1;
    setReading(false);
  };

  const returnToInput = () => {
    if (writing.current) return;
    cancelPendingPickerAndRead();
    api.setMessage('');
    setStep(1);
  };

  const back = () => {
    if (writing.current) return;
    cancelPendingPickerAndRead();
    api.setMessage('');
    const previous = importStep(step, 'back', false);
    if (previous === null) onDone('');
    else setStep(previous);
  };
  useBack(back, api.phase === 'lista');

  const showReview = (next: Review) => {
    setReview(next);
    setFailed(false);
    setStep(importStep(1, 'next', false)!);
  };

  async function readSheet(file: PickedSheetFile, opened: number, request: number, version: number) {
    const isCurrent = () => mounted.current && pickerToken.current === opened && fileRequest.current === request && sourceVersion.current === version;
    try {
      if (file.size === null || file.size > SHEET_MAX_BYTES) {
        if (isCurrent()) {
          setSource({ kind: 'none' });
          setReview(null);
          setFileError(file.size === null
            ? 'No pude comprobar cuánto pesa el archivo. Prueba con otro o pega tus celdas.'
            : 'El archivo pasa de 2 MB. Divídelo en tandas.');
        }
        return;
      }
      const content = await file.text();
      if (!isCurrent()) return;
      setSource({ kind: 'file', name: file.name, text: content });
    } catch {
      if (isCurrent()) {
        setSource({ kind: 'none' });
        setReview(null);
        setFileError('No pude leer el archivo. Elígelo otra vez o pega tus celdas.');
      }
    } finally {
      if (isCurrent()) {
        setReading(false);
      }
    }
  }

  function pickFile(wholeCatalog: boolean) {
    const opened = ++pickerToken.current;
    fileRequest.current += 1;
    setReading(false);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = wholeCatalog ? '.json,application/json' : '.csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values';
    input.onchange = async () => {
      if (!mounted.current || pickerToken.current !== opened) return;
      const file = input.files?.[0];
      if (!file) return;
      const request = ++fileRequest.current;
      const version = ++sourceVersion.current;
      const isCurrent = () => mounted.current && pickerToken.current === opened && fileRequest.current === request && sourceVersion.current === version;
      setSource({ kind: 'none' });
      setReview(null);
      setFileError('');
      setReading(true);
      if (!wholeCatalog) {
        await readSheet(file, opened, request, version);
        return;
      }
      try {
        if (file.size === null || file.size > PACKAGE_MAX_BYTES) {
          if (isCurrent()) {
            setReading(false);
            showReview({ kind: 'catalogo', name: file.name, plan: rejectedPlan(TOO_LARGE) });
          }
          return;
        }
        const content = await file.text();
        if (isCurrent()) {
          setReading(false);
          showReview({ kind: 'catalogo', name: file.name, plan: planCatalogPackage(content, materials, models) });
        }
      } catch {
        if (isCurrent()) {
          setReading(false);
          setFileError('No pude leer el archivo. Elígelo otra vez.');
        }
      }
    };
    input.click();
  }

  async function chooseSheet() {
    if (web) return pickFile(false);
    const opened = ++pickerToken.current;
    fileRequest.current += 1;
    setReading(false);
    try {
      const file = await pickNativeSheet();
      if (!mounted.current || pickerToken.current !== opened || !file) return;
      const request = ++fileRequest.current;
      const version = ++sourceVersion.current;
      setSource({ kind: 'none' });
      setReview(null);
      setFileError('');
      setReading(true);
      await readSheet(file, opened, request, version);
    } catch {
      if (mounted.current && pickerToken.current === opened) {
        fileRequest.current += 1;
        sourceVersion.current += 1;
        setSource({ kind: 'none' });
        setReview(null);
        setReading(false);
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
        const created = await api.change((deps) => importMaterials(deps, review.result.drafts));
        if (created !== null) {
          onDone(sheetImportNotice(created, review.result.invalid.length));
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

  const recoveryFooter = isRecovery ? (
    <View style={styles.recoveryFooter}>
      <Button compact variant="quiet" style={styles.recoverButton} label="Elegir archivo o pegar celdas" onPress={returnToInput} />
    </View>
  ) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label={step === 1 ? 'Catálogo' : step === 2 ? IMPORT_STEPS[0] : IMPORT_STEPS[1]} onPress={back} />
      <Screen scrollKey={step} footer={recoveryFooter} contentStyle={isRecovery ? styles.recoveryContent : undefined}>
        {isRecovery && review?.kind === 'lista' ? (
          <>
            {ribbon}
            <Title>Corrige el archivo en Excel</Title>
            {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
            <View style={styles.sourceRow}>
              <Text style={styles.sourceName}>{review.sourceLabel}</Text>
            </View>
            {fatalListReview ? (
              <Notice tone="error">{review.result.fatal}</Notice>
            ) : (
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
            )}
          </>
        ) : (
          <>
            <Title>Cargar desde Excel</Title>
            <Body muted>Paso {step} de {IMPORT_STEPS.length}</Body>
            {ribbon}
            <Heading>{IMPORT_STEPS[step - 1]}</Heading>
            {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
            {step === 1 && <>
              <ActionRows>
                <ActionRow label="Elegir archivo CSV" icon="file" onPress={() => void chooseSheet()} />
                {web && <ActionRow label="Elegir archivo del catálogo completo" icon="file" tone="blue" onPress={() => pickFile(true)} />}
              </ActionRows>
              {reading && <Body muted>Leyendo el archivo…</Body>}
              {fileError !== '' && <Notice tone="error">{fileError}</Notice>}
              {source.kind === 'file' && <Body>Archivo elegido: {source.name}</Body>}
              <Body muted>Copia las celdas de tu hoja con sus títulos. Los cuatro primeros son obligatorios: {IMPORT_COLUMNS.join(', ')}.</Body>
              <Field plain label="Tu lista" value={text} onChangeText={(value) => {
                  cancelPendingPickerAndRead();
                  sourceVersion.current += 1;
                  setReview(null);
                  setFileError('');
                  setSource(value === '' ? { kind: 'none' } : { kind: 'paste', text: value });
                }} multiline autoCapitalize="none" />
              <Button
                label="Revisar el plan"
                onPress={() => {
                  if (reading || source.kind === 'none' || source.text.trim() === '') return;
                  cancelPendingPickerAndRead();
                  showReview({
                    kind: 'lista',
                    sourceLabel: sourceLabelFor(source),
                    rowNames: rowNamesFromSheet(source.text),
                    result: importCatalog(source.text, materials),
                  });
                }}
                disabled={reading || text.trim() === ''}
              />
            </>}
            {step === 2 && review && <>
              {review.kind === 'catalogo'
                ? <PackageReview name={review.name} plan={review.plan} />
                : <ListReview sourceLabel={review.sourceLabel} result={review.result} />}
              <Button label="Continuar a la carga" onPress={() => setStep(importStep(step, 'next', canLoad)!)} disabled={!canLoad || failed} />
            </>}
            {step === 3 && review && <>
              <Body>{review.kind === 'catalogo'
                ? `Se agregarán ${review.plan.materials.length} flores e insumos y ${review.plan.bouquets.length} ramos.`
                : `Se agregarán ${review.result.drafts.length} flores e insumos.`}</Body>
              {failed && <Notice tone="error">Revisa en Catálogo qué se alcanzó a guardar antes de cargar otra vez.</Notice>}
              {failed && <ActionRows><ActionRow label="Volver a Catálogo" onPress={() => { api.setMessage(''); onDone(''); }} /></ActionRows>}
              {!failed && <Button label={importing ? 'Cargando' : 'Cargar ahora'} onPress={() => void confirm()} disabled={importing} />}
            </>}
          </>
        )}
      </Screen>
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

function ListReview({ sourceLabel, result }: { sourceLabel: string; result: ImportResult }) {
  if (result.fatal) return <Notice tone="error">{result.fatal}</Notice>;
  return <>
    <View style={styles.sourceRow}>
      <Text style={styles.sourceName}>{sourceLabel}</Text>
    </View>
    <Body>Se leyeron {result.rows} filas: {result.drafts.length} listas para cargar y {result.invalid.length} por corregir.</Body>
    {result.invalid.length > 0 && <>
      <Heading>Filas por corregir</Heading>
      {result.invalid.map((problem) => <Body key={problem.line}>{keepTogether(`Fila ${problem.line} de tu hoja: ${problem.reason}.`)}</Body>)}
    </>}
    {result.duplicates.length > 0 && <>
      <Heading>Nombres repetidos</Heading>
      <Body muted>Las filas repetidas se cargarán. Revísalas antes de continuar.</Body>
      {result.duplicates.map((duplicate) => <Body key={duplicate.line}>
        {keepTogether(`«${duplicate.name}» ${duplicate.firstLine === null ? 'ya está en tu catálogo' : `repite la fila ${duplicate.firstLine} de tu hoja`}.`)}
      </Body>)}
    </>}
    {result.drafts.length > 0 && <>
      <Heading>Así se van a cargar</Heading>
      {result.drafts.map((draft) => <Body key={draft.line}>
        {keepTogether(`${draft.name} · ${pricingMoney(draft.packagePriceCents)} por ${draft.unitsPerPackage === 1 ? draft.recipeUnit : draft.unitsPerPackage}${draft.applyFactor ? '' : ' · se cobra a su precio'}`)}
      </Body>)}
    </>}
  </>;
}

const styles = StyleSheet.create({
  recoveryContent: { paddingBottom: space.xxl },
  sourceRow: { borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: space.xs },
  sourceName: { fontFamily: fontAssets.sansSemibold, fontSize: 15, lineHeight: 22, color: color.ink },
  diagnosisCount: { fontFamily: fontAssets.sansSemibold, fontSize: 16, lineHeight: 22, color: color.danger },
  errorList: { borderLeftWidth: 3, borderLeftColor: color.danger, paddingLeft: space.md, gap: space.md },
  errorItem: { gap: 2 },
  errorTitle: { fontFamily: fontAssets.sansSemibold, fontSize: 15, lineHeight: 21, color: color.ink },
  errorReason: { fontFamily: fontAssets.sans, fontSize: 14, lineHeight: 20, color: color.text },
  recoveryFooter: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  recoverButton: { borderWidth: 1, borderColor: color.blue, backgroundColor: color.paper },
});
