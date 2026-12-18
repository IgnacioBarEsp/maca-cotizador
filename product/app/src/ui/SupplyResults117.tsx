import { Pressable, View } from 'react-native';
import type { Choice117 } from '../quote/pickSupply117';
import { EText, ui117 } from './EditorControls117';
import { HomeGlyph117 } from './HomeGlyph117';
import type { HomeLook117 } from './quoteHome117';

type SupplyResults117Props = {
  look: HomeLook117;
  choices: readonly Choice117[];
  onPick: (choice: Choice117) => void;
  onCreate: () => void;
  seasonLabel?: (id: string) => string | null;
};

const DAY_MAIN_GLYPH = '#335572';
const DAY_PLUS = '#50677c';

function groupThousands(integerText: string): string {
  return integerText.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatMoney(cents: number): string {
  const rounded = Math.round(cents);
  const whole = Math.floor(rounded / 100);
  const fraction = rounded % 100;
  const wholeText = groupThousands(String(whole));

  if (fraction === 0) {
    return `$${wholeText}`;
  }

  return `$${wholeText}.${String(fraction).padStart(2, '0')}`;
}

function formatCount(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }

  const rounded = Math.round(value);
  if (rounded !== value) {
    return String(value);
  }

  return groupThousands(String(rounded));
}

function roundedUnitCents(packagePriceCents: number, unitsPerPackage: number): number {
  const units = unitsPerPackage > 0 ? unitsPerPackage : 1;
  const price = BigInt(packagePriceCents);
  const count = BigInt(units);
  return Number((BigInt(2) * price + count) / (BigInt(2) * count));
}

function buildDetail(choice: Choice117, seasonLabel?: (id: string) => string | null): string {
  const unitCents = roundedUnitCents(choice.packagePriceCents, choice.unitsPerPackage);
  let detail = `${formatMoney(unitCents)} / ${choice.recipeUnit}`;

  if (choice.unitsPerPackage > 1) {
    detail += ` · ${formatMoney(choice.packagePriceCents)} por paquete de ${formatCount(
      choice.unitsPerPackage,
    )}`;
  }

  if (choice.seasonApplied) {
    const end = seasonLabel ? seasonLabel(choice.id) : null;
    detail +=
      typeof end === 'string' && end.trim().length > 0
        ? ` · Temporada hasta ${end}`
        : ' · Temporada';
  }

  if (!choice.applyFactor) {
    detail += ' · Se cobra a su precio';
  }

  return detail;
}

function typeMetrics(width: number): {
  nameSize: number;
  nameLine: number;
  detailSize: number;
  detailLine: number;
} {
  if (width <= 670) {
    return {
      nameSize: 17.6,
      nameLine: 24.28,
      detailSize: 13.68,
      detailLine: 20.25,
    };
  }

  if (width <= 1059) {
    return {
      nameSize: 18.4,
      nameLine: 25.39,
      detailSize: 14.08,
      detailLine: 20.84,
    };
  }

  return {
    nameSize: 19.84,
    nameLine: 27.38,
    detailSize: 14.72,
    detailLine: 21.78,
  };
}

export function SupplyResults117({
  look,
  choices,
  onPick,
  onCreate,
  seasonLabel,
}: SupplyResults117Props) {
  const ui = ui117(look);
  const glyphColor = look.night ? ui.ink : DAY_MAIN_GLYPH;
  const plusColor = look.night ? ui.ink : DAY_PLUS;

  if (choices.length === 0) {
    return (
      <View
        testID="supply-empty"
        style={{
          width: '100%',
          alignItems: 'center',
          paddingVertical: 32,
          gap: 12,
        }}
      >
        <HomeGlyph117 icon="flower" color={glyphColor} size={ui.sz(30)} />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            maxWidth: '100%',
            minHeight: 48,
          }}
        >
          <EText
            look={look}
            size={15.2}
            line={22.8}
            face="body"
            color={ui.ink}
            style={{ textAlign: 'center', flexShrink: 1 }}
          >
            {'No se encontró. '}
          </EText>
          <Pressable
            testID="supply-create-empty"
            accessibilityRole="button"
            accessibilityLabel="Añadir insumo"
            accessible
            onPress={onCreate}
            style={{
              maxWidth: '100%',
              minHeight: Math.max(48, ui.sz(48)),
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <EText
              look={look}
              size={14.72}
              line={19.14}
              face="semi"
              color={ui.link}
              style={{ textAlign: 'center' }}
            >
              Añadir insumo
            </EText>
          </Pressable>
        </View>
      </View>
    );
  }

  const metrics = typeMetrics(look.width);

  return (
    <View style={{ width: '100%' }}>
      {choices.map((choice, index) => {
        const detail = buildDetail(choice, seasonLabel);

        return (
          <Pressable
            key={choice.id}
            testID={`supply-row-${choice.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${choice.name} ${detail}`}
            accessible
            onPress={() => onPick(choice)}
            style={{
              width: '100%',
              minHeight: Math.max(48, ui.sz(48)),
              flexDirection: 'row',
              alignItems: 'center',
              gap: ui.sz(12),
              paddingVertical: ui.sz(16),
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: ui.border,
            }}
          >
            <HomeGlyph117
              icon={choice.applyFactor ? 'flower' : 'bag'}
              color={glyphColor}
              size={ui.sz(24)}
            />
            <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
              <EText
                look={look}
                size={metrics.nameSize}
                line={metrics.nameLine}
                face="serif"
                color={ui.ink}
              >
                {choice.name}
              </EText>
              <EText
                look={look}
                size={metrics.detailSize}
                line={metrics.detailLine}
                face="body"
                color={ui.muted}
                style={{ marginTop: ui.sz(4) }}
              >
                {detail}
              </EText>
            </View>
            <HomeGlyph117 icon="plus" color={plusColor} size={ui.sz(19)} />
          </Pressable>
        );
      })}
    </View>
  );
}
