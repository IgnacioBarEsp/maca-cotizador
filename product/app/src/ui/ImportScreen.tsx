// Import of the supply list (CA-CAT-07): choose a CSV file (web) or paste the cells copied from a spreadsheet, review
// the report (how each price was read, invalid rows and repeated names with their line numbers) and confirm.
// On the web it also loads a whole-catalog file (#43): flowers, supplies and bouquets with their photos.
import * as Crypto from 'expo-crypto';
import { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { IMPORT_COLUMNS, importCatalog, type ImportResult } from '../../../shared/src/domain/catalog-import';
import { PACKAGE_MAX_BYTES, planCatalogPackage, rejectedPlan, TOO_LARGE, type CatalogPlan } from '../../../shared/src/domain/catalog-package';
import type { SessionApi } from '../shell/useSession';
import { formatMoney } from '../catalog/format';
import { importCatalogPackage } from '../catalog/package';
import { importMaterials } from '../catalog/repository';
import { BackBar, Body, Button, Card, Field, Heading, Notice, Row, Screen, Title, useBack } from './kit';
import { color } from './theme';

export function ImportScreen({ api, onDone }: { api: SessionApi; onDone: (notice: string) => void }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  useBack(() => onDone(''), api.phase === 'lista');
  const existing = useMemo(() => (api.catalog?.materials ?? []).map((material) => material.name), [api.catalog]);

  const [fileNote, setFileNote] = useState('');
  const review = () => setResult(importCatalog(text, existing));

  const [plan, setPlan] = useState<CatalogPlan | null>(null);
  const [planFile, setPlanFile] = useState('');
  const pickCatalog = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      // A file over the limit is refused before it is read, so a huge file never fills the browser's memory (review 43, M3).
      if (file.size > PACKAGE_MAX_BYTES) {
        setPlanFile(file.name);
        setPlan(rejectedPlan(TOO_LARGE));
        return;
      }
      void file.text().then((content) => {
        setPlanFile(file.name);
        setPlan(planCatalogPackage(content, existing, (api.catalog?.models ?? []).map((model) => model.name)));
      });
    };
    input.click();
  };
  const loadCatalogFile = async () => {
    if (!plan || (plan.materials.length === 0 && plan.bouquets.length === 0)) return;
    setImporting(true);
    const loaded = await api.change((deps) => importCatalogPackage(deps, plan, (count) => Crypto.getRandomBytes(count)));
    setImporting(false);
    if (loaded !== null) {
      onDone(`Se cargaron ${loaded.materials} flores e insumos y ${loaded.bouquets} ramos (${loaded.photos} con foto). Las fotos se suben solas cuando haya internet.`);
    }
  };

  // Web only: a hidden file input reads a CSV or TSV saved as UTF-8; the phone uses copy and paste.
  const pickFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        setFileNote('El archivo pasa de 2 MB; divídelo en tandas.');
        return;
      }
      void file.text().then((content) => {
        setText(content);
        setResult(null);
        setFileNote(`Se cargó «${file.name}». Revisa el reporte antes de importar.`);
      });
    };
    input.click();
  };

  const confirm = async () => {
    if (!result || result.drafts.length === 0) return;
    setImporting(true);
    const created = await api.change((deps) => importMaterials(deps, result.drafts));
    setImporting(false);
    if (created !== null) onDone(`Se cargaron ${created} flores e insumos.${result.invalid.length > 0 ? ` ${result.invalid.length} filas no se cargaron; corrígelas y cárgalas aparte.` : ''}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
    <BackBar label="Catálogo" onPress={() => onDone('')} />
    <Screen>
      <Title>Cargar mi lista de Excel</Title>
      <Body muted>
        {Platform.OS === 'web' ? 'Elige el archivo de tu lista (guardado como CSV) o copia las celdas de tu hoja, con la fila de títulos, y pégalas aquí.' : 'Copia las celdas de tu hoja, con la fila de títulos, y pégalas aquí.'} Títulos que se leen: {IMPORT_COLUMNS.join(', ')}. Los cuatro primeros son obligatorios.
      </Body>
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
      {Platform.OS === 'web' && (
        <Card>
          <Heading>¿Tienes el archivo de tu catálogo completo?</Heading>
          <Body muted>Trae tus flores, tus insumos y tus ramos con su receta y su foto. Lo que ya tienes en tu catálogo se queda como está.</Body>
          <Button label="Elegir el archivo del catálogo" icon="file" variant="secondary" onPress={pickCatalog} />
          {plan?.fatal && <Notice tone="error">{plan.fatal}</Notice>}
          {plan && !plan.fatal && (
            <>
              <Body>
                «{planFile}»: se agregan {plan.materials.length} flores e insumos y {plan.bouquets.length} ramos ({plan.bouquets.filter((bouquet) => bouquet.photo).length} con foto).
                {plan.existingMaterials.length + plan.existingBouquets.length > 0 ? ` Ya estaban ${plan.existingMaterials.length + plan.existingBouquets.length} y no se tocan.` : ''}
              </Body>
              {plan.problems.map((problem) => <Body key={problem}>{problem}</Body>)}
              <Button
                label={importing ? 'Cargando…' : 'Cargar mi catálogo completo'}
                onPress={() => void loadCatalogFile()}
                disabled={importing || (plan.materials.length === 0 && plan.bouquets.length === 0)}
              />
            </>
          )}
        </Card>
      )}
      {Platform.OS === 'web' && <Button label="Elegir archivo" icon="file" variant="secondary" onPress={pickFile} />}
      {fileNote !== '' && <Notice>{fileNote}</Notice>}
      <Field label="Tu lista" value={text} onChangeText={(value) => { setText(value); setResult(null); }} multiline autoCapitalize="none" />
      <Row>
        <Button label="Revisar la lista" onPress={review} disabled={text.trim() === ''} />
        <Button label="Cancelar" variant="secondary" onPress={() => onDone('')} />
      </Row>
      {result?.fatal && <Notice tone="error">{result.fatal}</Notice>}
      {result && !result.fatal && (
        <>
          <Card>
            <Heading>Reporte</Heading>
            <Body>
              Se leyeron {result.rows} filas: {result.drafts.length} listas para cargar y {result.invalid.length} con algo por corregir.
            </Body>
            {result.duplicates.length > 0 && (
              <Body>{result.duplicates.length === 1 ? 'Hay 1 nombre repetido' : `Hay ${result.duplicates.length} nombres repetidos`}: se cargan igual y conviene revisarlos.</Body>
            )}
          </Card>
          {result.invalid.length > 0 && (
            <Card>
              <Heading>Filas por corregir (no se cargan)</Heading>
              {result.invalid.map((problem) => (
                <Body key={`i${problem.line}`}>Línea {problem.line}: {problem.reason}.</Body>
              ))}
            </Card>
          )}
          {result.duplicates.length > 0 && (
            <Card>
              <Heading>Nombres repetidos</Heading>
              {result.duplicates.map((duplicate) => (
                <Body key={`d${duplicate.line}`}>
                  Línea {duplicate.line}: “{duplicate.name}” {duplicate.firstLine === null ? 'ya está en tu catálogo' : `repite la línea ${duplicate.firstLine}`}.
                </Body>
              ))}
            </Card>
          )}
          {result.drafts.length > 0 && (
            <Card>
              <Heading>Así se van a cargar</Heading>
              {result.drafts.map((draft) => (
                <Body key={`p${draft.line}`}>
                  Línea {draft.line}: {draft.name} · {formatMoney(draft.packagePriceCents)} {draft.unitsPerPackage === 1 ? `por ${draft.recipeUnit}` : `el paquete de ${draft.unitsPerPackage}`}{draft.applyFactor ? '' : ' · se cobra a su precio'}
                </Body>
              ))}
            </Card>
          )}
          {result.drafts.length > 0 && (
            <Button label={importing ? 'Cargando…' : `Cargar ${result.drafts.length} flores e insumos`} onPress={() => void confirm()} disabled={importing} />
          )}
        </>
      )}
    </Screen>
    </View>
  );
}
