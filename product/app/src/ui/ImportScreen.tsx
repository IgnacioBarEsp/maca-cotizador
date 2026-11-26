// Import of the supply list (CA-CAT-07): choose a CSV file (web) or paste the cells copied from a spreadsheet, review
// the report (how each price was read, invalid rows and repeated names with their line numbers) and confirm.
import { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { IMPORT_COLUMNS, importCatalog, type ImportResult } from '../../../shared/src/domain/catalog-import';
import type { SessionApi } from '../shell/useSession';
import { formatMoney } from '../catalog/format';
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
    <BackBar label="Más" onPress={() => onDone('')} />
    <Screen>
      <Title>Cargar mi lista de Excel</Title>
      <Body muted>
        {Platform.OS === 'web' ? 'Elige el archivo de tu lista (guardado como CSV) o copia las celdas de tu hoja, con la fila de títulos, y pégalas aquí.' : 'Copia las celdas de tu hoja, con la fila de títulos, y pégalas aquí.'} Títulos que se leen: {IMPORT_COLUMNS.join(', ')}. Los cuatro primeros son obligatorios.
      </Body>
      {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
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
