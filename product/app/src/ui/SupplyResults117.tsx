import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Choice117 } from '../quote/pickSupply117';
import { EText, ui117 } from './EditorControls117';
import { HomeGlyph117 } from './HomeGlyph117';
import type { HomeLook117 } from './quoteHome117';
import { usePresentationView117 } from './usePresentationView117';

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

function isPending(choice: Choice117): boolean {
  return (
    choice.pending === true ||
    choice.presentationPending === true ||
    choice.packagePriceCents === null ||
    choice.unitsPerPackage === null
  );
}

function isExpandable(choice: Choice117): boolean {
  return Array.isArray(choice.presentations) && choice.presentations.length > 1;
}

function isUnavailable(choice: Choice117): boolean {
  return (
    isPending(choice) ||
    choice.disabled === true ||
    choice.selectable === false
  );
}

type SeparateRow117 = {
  key: string;
  testID: string;
  choice: Choice117;
};

function separateRows117(choices: readonly Choice117[]): SeparateRow117[] {
  return choices.flatMap((choice) => {
    if (
      Array.isArray(choice.presentations) &&
      choice.presentations.length > 0
    ) {
      return choice.presentations.map((option) => {
        const presentationKey = option.presentationId ?? 'base';
        return {
          key: `${choice.id}-${presentationKey}`,
          testID: `supply-presentation-${option.id}-${presentationKey}`,
          choice: option,
        };
      });
    }
    if (choice.presentationId != null) {
      const presentationKey = choice.presentationId;
      return [
        {
          key: `${choice.id}-${presentationKey}`,
          testID: `supply-presentation-${choice.id}-${presentationKey}`,
          choice,
        },
      ];
    }
    return [
      {
        key: choice.id,
        testID: `supply-row-${choice.id}`,
        choice,
      },
    ];
  });
}

function presentationText(choice: Choice117): string {
  const rawLabel =
    typeof choice.presentationLabel === 'string'
      ? choice.presentationLabel.trim()
      : '';
  if (rawLabel.length === 0) {
    return '';
  }
  const parts = [rawLabel];
  const size =
    typeof choice.presentationSize === 'string'
      ? choice.presentationSize.trim()
      : '';
  if (size.length > 0 && !rawLabel.includes(size)) {
    parts.push(size);
  }
  const extra = choice as Choice117 & {
    colorLabel?: unknown;
    presentationColorLabel?: unknown;
  };
  const color =
    typeof extra.colorLabel === 'string'
      ? extra.colorLabel.trim()
      : typeof extra.presentationColorLabel === 'string'
        ? extra.presentationColorLabel.trim()
        : '';
  if (color.length > 0 && !rawLabel.includes(color) && !parts.includes(color)) {
    parts.push(color);
  }
  return parts.join(' · ');
}

function buildDetail(
  choice: Choice117,
  seasonLabel?: (id: string) => string | null,
  includePresentationLabel = true,
): string {
  if (isExpandable(choice)) {
    return 'Elige una presentación';
  }

  const presentation = presentationText(choice);
  const labelPrefix =
    includePresentationLabel && presentation.length > 0
      ? `${presentation} · `
      : '';

  if (isPending(choice)) {
    return `${labelPrefix}Costo pendiente`;
  }

  const packagePriceCents = choice.packagePriceCents as number;
  const unitsPerPackage = choice.unitsPerPackage as number;
  const unitCents = roundedUnitCents(packagePriceCents, unitsPerPackage);
  let detail = `${labelPrefix}${formatMoney(unitCents)} / ${choice.recipeUnit}`;

  if (unitsPerPackage > 1) {
    detail += ` · ${formatMoney(packagePriceCents)} por paquete de ${formatCount(
      unitsPerPackage,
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
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const view = usePresentationView117();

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
  const listWidth = Math.max(0, Math.min(look.width, 530) - 40);
  const infoMinWidth = Math.min(ui.sz(112), Math.max(88, listWidth * 0.4));
  const rowColumnGap = ui.sz(12);
  const rowRowGap = ui.sz(8);

  const renderDirectRow = (
    choice: Choice117,
    key: string,
    testID: string,
    index: number,
  ) => {
    const detail = buildDetail(choice, seasonLabel);
    const disabled = isUnavailable(choice);
    return (
      <Pressable
        key={key}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${choice.name} ${detail}`}
        accessibilityState={{ disabled }}
        accessible
        disabled={disabled}
        onPress={() => {
          if (disabled) return;
          onPick(choice);
        }}
        style={{
          width: '100%',
          minHeight: Math.max(48, ui.sz(48)),
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: rowColumnGap,
          rowGap: rowRowGap,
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
        <View
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 0,
            minWidth: 0,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: rowColumnGap,
            rowGap: rowRowGap,
          }}
        >
          <View
            style={{
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: infoMinWidth,
              minWidth: infoMinWidth,
            }}
          >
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
          {!disabled ? (
            <HomeGlyph117 icon="plus" color={plusColor} size={ui.sz(19)} />
          ) : null}
        </View>
      </Pressable>
    );
  };

  if (view === 'separate') {
    const rows = separateRows117(choices);
    return (
      <View style={{ width: '100%' }}>
        {rows.map((row, index) =>
          renderDirectRow(row.choice, row.key, row.testID, index),
        )}
      </View>
    );
  }

  return (
    <View style={{ width: '100%' }}>
      {choices.map((choice, index) => {
        const detail = buildDetail(choice, seasonLabel);
        const expandable = isExpandable(choice);
        const disabled = !expandable && isUnavailable(choice);
        const expanded = expandable && expandedId === choice.id;
        const accessibleLabel = expandable
          ? `${choice.name} ${choice.presentations?.length ?? 0} presentaciones`
          : `${choice.name} ${detail}`;

        return (
          <View key={choice.id} style={{ width: '100%' }}>
            <Pressable
              testID={`supply-row-${choice.id}`}
              accessibilityRole="button"
              accessibilityLabel={accessibleLabel}
              accessibilityState={
                expandable
                  ? { expanded, disabled: false }
                  : { disabled }
              }
              aria-expanded={expandable ? expanded : undefined}
              accessible
              disabled={disabled}
              onPress={() => {
                if (disabled) return;
                if (expandable) {
                  setExpandedId((current) =>
                    current === choice.id ? null : choice.id,
                  );
                  return;
                }
                onPick(choice);
              }}
              style={{
                width: '100%',
                minHeight: Math.max(48, ui.sz(48)),
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: rowColumnGap,
                rowGap: rowRowGap,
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
              <View
                style={{
                  flexGrow: 1,
                  flexShrink: 1,
                  flexBasis: 0,
                  minWidth: 0,
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  columnGap: rowColumnGap,
                  rowGap: rowRowGap,
                }}
              >
                <View
                  style={{
                    flexGrow: 1,
                    flexShrink: 1,
                    flexBasis: infoMinWidth,
                    minWidth: infoMinWidth,
                  }}
                >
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
                {expandable ? (
                  <EText
                    look={look}
                    size={metrics.detailSize}
                    line={metrics.detailLine}
                    face="semi"
                    color={ui.link}
                    style={{
                      flexGrow: 0,
                      flexShrink: 1,
                      minWidth: 0,
                      maxWidth: '100%',
                    }}
                  >
                    {expanded ? 'Ocultar presentaciones' : 'Ver presentaciones'}
                  </EText>
                ) : !disabled ? (
                  <HomeGlyph117 icon="plus" color={plusColor} size={ui.sz(19)} />
                ) : null}
              </View>
            </Pressable>

            {expanded && Array.isArray(choice.presentations) ? (
              <View
                testID={`supply-presentations-${choice.id}`}
                style={{
                  width: '100%',
                  paddingLeft: ui.sz(36),
                  paddingBottom: ui.sz(8),
                }}
              >
                {choice.presentations.map((option) => {
                  const optionDisabled = isUnavailable(option);
                  const optionDetail = buildDetail(option, seasonLabel, false);
                  const optionPresentation = presentationText(option);
                  const optionLabel =
                    optionPresentation.length > 0
                      ? optionPresentation
                      : option.name;
                  const optionTestId = `supply-presentation-${option.id}-${
                    option.presentationId ?? 'base'
                  }`;
                  return (
                    <Pressable
                      key={option.presentationId ?? `${option.id}-base`}
                      testID={optionTestId}
                      accessibilityRole="button"
                      accessibilityLabel={`${optionLabel} ${optionDetail}`}
                      accessibilityState={{ disabled: optionDisabled }}
                      accessible
                      disabled={optionDisabled}
                      onPress={() => {
                        if (optionDisabled) return;
                        onPick(option);
                      }}
                      style={{
                        width: '100%',
                        minHeight: Math.max(48, ui.sz(48)),
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: ui.sz(10),
                        paddingVertical: ui.sz(10),
                        borderTopWidth: 1,
                        borderTopColor: ui.border,
                      }}
                    >
                      <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
                        <EText
                          look={look}
                          size={metrics.nameSize - 2}
                          line={metrics.nameLine - 2.4}
                          face="semi"
                          color={ui.ink}
                        >
                          {optionLabel}
                        </EText>
                        <EText
                          look={look}
                          size={metrics.detailSize}
                          line={metrics.detailLine}
                          face="body"
                          color={ui.muted}
                          style={{ marginTop: ui.sz(2) }}
                        >
                          {optionDetail}
                        </EText>
                      </View>
                      {!optionDisabled ? (
                        <HomeGlyph117
                          icon="plus"
                          color={plusColor}
                          size={ui.sz(17)}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
