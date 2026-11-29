// «¿Qué vamos a cotizar hoy?»: the three ways of the deck (slide 6). The app opens here because quoting is what MACA
// does every day (plan de experiencia, principle 1).
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SessionApi } from '../shell/useSession';
import { isExpired } from '../../../shared/src/domain/quote';
import type { QuoteRecord } from '../quote/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import { Bouquet } from './art';
import { Button, Eyebrow, Heading, Notice, Row, Screen, Tag, Tap, Title } from './kit';
import { QuoteList } from './QuoteLists';
import { color, radius, shadow, space, type } from './theme';

export function HomeScreen({ api, header, onCatalog, onBouquets, onOpenQuote, onHistory }: {
  api: SessionApi; header: ReactNode; onCatalog: () => void; onBouquets: () => void;
  onOpenQuote: (quote: QuoteRecord) => void; onHistory: () => void;
}) {
  const [soon, setSoon] = useState(false);
  const hasRamos = (api.catalog?.models.filter((model) => model.active).length ?? 0) > 0;
  const quotes = api.quoteData?.quotes ?? [];
  const sent = quotes.filter((quote) => quote.status === 'enviada');
  const drafts = quotes.filter((quote) => quote.status === 'borrador');
  const now = useQuoteClock(sent.length > 0);
  const waiting = sent.filter((quote) => !isExpired(quote, now));
  const expired = sent.filter((quote) => isExpired(quote, now));
  return (
    <View style={styles.flex}>
      {header}
      <Screen>
        <View style={styles.gap}>
          <Eyebrow>Nueva cotización</Eyebrow>
          <Title>¿Qué vamos a cotizar hoy?</Title>
        </View>
        {api.lockNote !== '' && <Notice tone="warn">{api.lockNote}</Notice>}
        <Way
          title="Desde un ramo"
          text="Elige uno de tu catálogo y cámbiale lo que pida el cliente."
          tag={null}
          art={<View style={styles.thumb}><Bouquet kind="blush" seed={11} width={86} height={86} /></View>}
          onPress={onBouquets}
        />
        <Way
          title="Por presupuesto"
          text="Escribe cuánto quiere gastar y te mostramos ramos que se acercan."
          tag={<Tag tone="neutral">Muy pronto</Tag>}
          art={<View style={styles.budget}><Text style={styles.budgetLabel}>Cliente</Text><Text style={styles.budgetValue}>$800</Text></View>}
          onPress={() => setSoon(true)}
        />
        <Way
          title="Ramo especial"
          text="Ármalo desde cero con la foto que te mandaron."
          tag={<Tag tone="neutral">Muy pronto</Tag>}
          art={<View style={styles.blank}><Text style={styles.blankText}>Foto del cliente</Text></View>}
          onPress={() => setSoon(true)}
        />
        {soon && <Notice tone="info">Por ahora puedes cotizar desde un ramo de tu catálogo.</Notice>}
        {waiting.length > 0 && (
          <View style={styles.gap}>
            <Row style={styles.section}><Heading>Por responder</Heading><Text style={type.body}>{waiting.length}</Text></Row>
            <QuoteList quotes={waiting} api={api} onOpen={onOpenQuote} now={now} />
          </View>
        )}
        {expired.length > 0 && (
          <View style={styles.gap}>
            <Row style={styles.section}><Heading>Vencidas</Heading><Text style={type.body}>{expired.length}</Text></Row>
            <QuoteList quotes={expired} api={api} onOpen={onOpenQuote} now={now} />
          </View>
        )}
        {drafts.length > 0 && (
          <View style={styles.gap}><Heading>Borradores</Heading><QuoteList quotes={drafts} api={api} onOpen={onOpenQuote} /></View>
        )}
        <Button variant="secondary" icon="cotizaciones" label="Tus cotizaciones" onPress={onHistory} />
        {!hasRamos && <Button variant="secondary" icon="catalogo" label="Agregar mis ramos" onPress={onCatalog} />}
      </Screen>
    </View>
  );
}

function Way({ title, text, tag, art, onPress }: { title: string; text: string; tag: ReactNode; art: ReactNode; onPress: () => void }) {
  return (
    <Tap wide onPress={onPress} accessibilityLabel={`${title}. ${text}`} style={styles.way}>
      <View style={styles.wayText}>
        <Text style={styles.wayTitle}>{title}</Text>
        <Text style={type.body}>{text}</Text>
        {tag}
      </View>
      {art}
    </Tap>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  gap: { gap: 6, marginTop: space.sm },
  section: { justifyContent: 'space-between', alignItems: 'center' },
  way: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, padding: space.lg, ...shadow },
  wayText: { flex: 1, gap: 6 },
  wayTitle: { ...type.heading, fontSize: 19 },
  thumb: { width: 86, height: 86, borderRadius: radius.md, overflow: 'hidden' },
  budget: { width: 86, height: 86, borderRadius: radius.md, backgroundColor: color.softBlue, alignItems: 'center', justifyContent: 'center' },
  budgetLabel: { ...type.label, fontSize: 10 },
  budgetValue: { ...type.title, fontSize: 24 },
  blank: { width: 86, height: 86, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(46,74,99,0.3)', alignItems: 'center', justifyContent: 'center', padding: space.sm },
  blankText: { ...type.strong, fontSize: 12, textAlign: 'center' },
});
