import * as Crypto from 'expo-crypto';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { IMPORT_COLUMNS, importCatalog, type ImportResult } from '../../../shared/src/domain/catalog-import';
import { PACKAGE_MAX_BYTES, planCatalogPackage, rejectedPlan, TOO_LARGE, type CatalogPlan } from '../../../shared/src/domain/catalog-package';
import { formatMoney } from '../catalog/format';
import { importCatalogPackage } from '../catalog/package';
import { importMaterials } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Field, Heading, Notice, Screen, Title, useBack } from './kit';
import { GoldRibbon } from './OrderKit';
import { color } from './theme';

const SHEET_MAX_BYTES = 2 * 1024 * 1024;
export const IMPORT_STEPS = ['Elegir archivo', 'Revisar el plan', 'Cargar'] as const;
type Step = 1 | 2 | 3;
type Review = { kind: 'lista'; result: ImportResult } | { kind: 'catalogo'; name: string; plan: CatalogPlan };

export function importStep(step: Step, direction: 'back' | 'next', canLoad: boolean): Step | null {
  if (direction === 'back') return step === 3 ? 2 : step === 2 ? 1 : null;
  return step === 1 ? 2 : step === 2 && canLoad ? 3 : step;
}

export function ImportScreen({ api, onDone }: { api: SessionApi; onDone: (notice: string) => void }) {
  const [step, setStep] = useState<Step>(1);
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [importing, setImporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const writing = useRef(false);
  const fileRequest = useRef(0);
  const web = Platform.OS === 'web';
  const materials = (api.catalog?.materials ?? []).map((material) => material.name);
  const models = (api.catalog?.models ?? []).map((model) => model.name);
  const canLoad = review?.kind === 'lista' ? !review.result.fatal && review.result.drafts.length > 0
    : review?.kind === 'catalogo' && !review.plan.fatal && review.plan.materials.length + review.plan.bouquets.length > 0;

  const back = () => {
    if (writing.current) return;
    fileRequest.current += 1;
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

  function pickFile(wholeCatalog: boolean) {
    const request = ++fileRequest.current;
    setFileError('');
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = wholeCatalog ? '.json,application/json' : '.csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || fileRequest.current !== request) return;
      if (file.size > (wholeCatalog ? PACKAGE_MAX_BYTES : SHEET_MAX_BYTES)) {
        if (wholeCatalog) showReview({ kind: 'catalogo', name: file.name, plan: rejectedPlan(TOO_LARGE) });
        else setFileError('El archivo pasa de 2 MB. Divídelo en tandas.');
        return;
      }
      try {
        const content = await file.text();
        if (fileRequest.current !== request) return;
        if (wholeCatalog) showReview({ kind: 'catalogo', name: file.name, plan: planCatalogPackage(content, materials, models) });
        else {
          setText(content);
          setFileName(file.name);
        }
      } catch {
        if (fileRequest.current === request) setFileError('No pude leer el archivo. Elígelo otra vez.');
      }
    };
    input.click();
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
          onDone(`Se cargaron ${created} flores e insumos.${review.result.invalid.length > 0 ? ` ${review.result.invalid.length} filas no se cargaron. Corrígelas y cárgalas aparte.` : ''}`);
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

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label={step === 1 ? 'Catálogo' : step === 2 ? (web ? IMPORT_STEPS[0] : 'Pegar lista') : IMPORT_STEPS[1]} onPress={back} />
      <Screen scrollKey={step}>
        <Title>Cargar desde Excel</Title>
        <Body muted>Paso {step} de {IMPORT_STEPS.length}</Body>
        <GoldRibbon progress={step / IMPORT_STEPS.length} />
        <Heading>{step === 1 && !web ? 'Pegar lista de Excel' : IMPORT_STEPS[step - 1]}</Heading>
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {step === 1 && <>
          {web && <>
            <Button label="Elegir archivo CSV" icon="file" variant="secondary" onPress={() => pickFile(false)} />
            <Button label="Elegir archivo del catálogo completo" icon="file" variant="quiet" onPress={() => pickFile(true)} />
          </>}
          {fileError !== '' && <Notice tone="error">{fileError}</Notice>}
          {fileName !== '' && <Body>Archivo elegido: {fileName}</Body>}
          <Body muted>Copia las celdas de tu hoja con sus títulos. Los cuatro primeros son obligatorios: {IMPORT_COLUMNS.join(', ')}.</Body>
          <Field plain label="Tu lista" value={text} onChangeText={(value) => { fileRequest.current += 1; setText(value); setFileName(''); setFileError(''); }} multiline autoCapitalize="none" />
          <Button label="Revisar el plan" onPress={() => {
            fileRequest.current += 1;
            showReview({ kind: 'lista', result: importCatalog(text, materials) });
          }} disabled={text.trim() === ''} />
        </>}
        {step === 2 && review && <>
          {review.kind === 'catalogo' ? <PackageReview name={review.name} plan={review.plan} /> : <ListReview result={review.result} />}
          <Button label="Continuar a la carga" onPress={() => setStep(importStep(step, 'next', canLoad)!)} disabled={!canLoad || failed} />
        </>}
        {step === 3 && review && <>
          <Body>{review.kind === 'catalogo'
            ? `Se agregarán ${review.plan.materials.length} flores e insumos y ${review.plan.bouquets.length} ramos.`
            : `Se agregarán ${review.result.drafts.length} flores e insumos.`}</Body>
          {failed && <Notice tone="error">Revisa en Catálogo qué se alcanzó a guardar antes de cargar otra vez.</Notice>}
          {failed && <Button variant="secondary" label="Volver a Catálogo" onPress={() => { api.setMessage(''); onDone(''); }} />}
          {!failed && <Button label={importing ? 'Cargando' : 'Cargar ahora'} onPress={() => void confirm()} disabled={importing} />}
        </>}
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

function ListReview({ result }: { result: ImportResult }) {
  if (result.fatal) return <Notice tone="error">{result.fatal}</Notice>;
  return <>
    <Body>Se leyeron {result.rows} filas: {result.drafts.length} listas para cargar y {result.invalid.length} por corregir.</Body>
    {result.invalid.length > 0 && <>
      <Heading>Filas por corregir</Heading>
      {result.invalid.map((problem) => <Body key={problem.line}>Línea {problem.line}: {problem.reason}.</Body>)}
    </>}
    {result.duplicates.length > 0 && <>
      <Heading>Nombres repetidos</Heading>
      <Body muted>Las filas repetidas se cargarán. Revísalas antes de continuar.</Body>
      {result.duplicates.map((duplicate) => <Body key={duplicate.line}>
        Línea {duplicate.line}: «{duplicate.name}» {duplicate.firstLine === null ? 'ya está en tu catálogo' : `repite la línea ${duplicate.firstLine}`}.
      </Body>)}
    </>}
    {result.drafts.length > 0 && <>
      <Heading>Así se van a cargar</Heading>
      {result.drafts.map((draft) => <Body key={draft.line}>
        Línea {draft.line}: {draft.name} · {formatMoney(draft.packagePriceCents)} {draft.unitsPerPackage === 1 ? `por ${draft.recipeUnit}` : `el paquete de ${draft.unitsPerPackage}`}{draft.applyFactor ? '' : ' · se cobra a su precio'}
      </Body>)}
    </>}
  </>;
}
