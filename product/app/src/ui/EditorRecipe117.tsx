import * as React from 'react';
import { TextInput, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { HomeGlyph117 } from './HomeGlyph117';
import { EButton, EText } from './EditorControls117';
import { paperTone118 } from './EditorPaper118';
import type { EditorProps117 } from './editor117';

function splitDetail117(detail: string): [string, string] {
  const cut = detail.lastIndexOf(' · ');
  if (cut <= 0) return [detail, ''];
  return [detail.slice(0, cut), detail.slice(cut + 3)];
}

export function EditorRecipe117(props: EditorProps117): React.ReactElement {
  const { opt, look, emit } = props;
  const palette = paperTone118(look, 'blanca');
  const [qtyDraft, setQtyDraft] = React.useState<{ id: string; text: string } | null>(null);

  const changeQty = (id: string, value: string) => {
    if (value === '') {
      setQtyDraft({ id, text: value });
      return;
    }
    if (/^0(?:[.,]0{0,2})?$/.test(value)) {
      setQtyDraft({ id, text: value });
      return;
    }
    if (/^[1-9]\d{0,3}[.,]$/.test(value)) {
      setQtyDraft({ id, text: value });
      return;
    }
    const valid = /^(?:[1-9]\d{0,3}(?:[.,]\d{1,2})?|0[.,]\d{1,2})$/.test(value);
    const numeric = valid ? Number(value.replace(',', '.')) : NaN;
    if (!valid || !Number.isFinite(numeric) || numeric <= 0 || numeric > 9999) {
      return;
    }
    emit('qty', id, value);
    setQtyDraft((current) => (current?.id === id ? null : current));
  };

  const blurQty = (id: string) => {
    if (qtyDraft?.id !== id) {
      return;
    }
    if (/^0(?:[.,]0{1,2})?$/.test(qtyDraft.text)) {
      emit('qty', id, '0');
    }
    setQtyDraft(null);
  };

  const web = look.scale > 1;
  const px = (value: number): number => (web ? value * look.scale : value);
  const tight = look.width <= 360;
  const stepWidth = Math.max(148, px(tight ? 148 : 156));
  const stepHeight = px(50);
  const buttonSize = Math.max(48, px(48));
  const qtyWidth = Math.max(48, px(tight ? 48 : 52));
  const qtyHeight = Math.max(48, px(46));
  const rowBasis = px(126);
  const stepWraps = look.width / look.scale <= 340 || look.width / look.scale - 42 < 292;

  const rowStyle: ViewStyle = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minHeight: px(54),
    columnGap: px(10),
    rowGap: px(6),
    paddingVertical: px(7),
    borderBottomWidth: 1,
    borderBottomColor: palette.hairline,
  };

  const leftStyle: ViewStyle = {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: rowBasis,
    gap: px(2),
    minWidth: 0,
  };

  const stepStyle: ViewStyle = {
    width: stepWraps ? '100%' : stepWidth,
    maxWidth: '100%',
    minHeight: stepHeight,
    flexDirection: 'row',
    flexWrap: stepWraps ? 'wrap' : 'nowrap',
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 0,
    flexShrink: 0,
    borderWidth: px(1),
    borderColor: palette.hairline,
    borderRadius: px(6),
    backgroundColor: look.night ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.55)',
    ...(stepWraps ? { rowGap: px(2), columnGap: px(2), paddingVertical: px(2) } : {}),
  };

  const stepButtonStyle: ViewStyle = {
    width: buttonSize,
    minWidth: buttonSize,
    minHeight: px(48),
    paddingHorizontal: 0,
    paddingVertical: 0,
    flexGrow: 0,
    flexShrink: 0,
  };

  const qtyStyle: TextStyle = {
    width: qtyWidth,
    minHeight: qtyHeight,
    paddingHorizontal: 0,
    paddingVertical: 0,
    color: palette.ink,
    backgroundColor: look.night ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.65)',
    borderRadius: px(4),
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: px(15.36),
    lineHeight: px(22),
    flexGrow: stepWraps ? 1 : 0,
    flexShrink: stepWraps ? 1 : 0,
  };

  const inputFontFamily = look.fonts ? 'Jakarta400' : undefined;

  return (
    <View testID="editor-recipe" style={{ gap: px(9) }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <EText look={look} size={look.width >= 1060 ? 24.8 : 22.72} line={look.width >= 1060 ? 30.26 : 27.72} face="serif" color={palette.ink} title>
          Receta
        </EText>
        <EText look={look} size={13.44} line={19.2} color={palette.muted}>
          {`${opt.lines.length} flores e insumos`}
        </EText>
      </View>

      {opt.lines.length === 0 ? (
        <EText look={look} size={15.04} line={22} color={palette.muted}>
          Elige las flores, el papel y los detalles.
        </EText>
      ) : (
        <View>
          {opt.lines.map((line, index) => {
            const nameText = typeof line.recipeName === 'string' ? line.recipeName : line.name;
            const detailText =
              typeof line.recipeDetail === 'string'
                ? line.recipeDetail
                : typeof line.detail === 'string'
                  ? line.detail
                  : '';
            const [detailLine, lineAmount] = splitDetail117(detailText);
            return (
              <View key={line.id} style={rowStyle}>
                <View style={leftStyle}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
                    <EText look={look} size={15.36} line={22} face="semi" color={palette.ink} style={{ flexShrink: 1 }}>
                      {nameText}
                    </EText>
                    {lineAmount.length > 0 ? (
                      <EText look={look} size={14.72} line={22} face="semi" color={palette.ink} style={{ marginLeft: 'auto' }}>
                        {lineAmount}
                      </EText>
                    ) : null}
                  </View>
                  {detailLine.length > 0 ? (
                    <EText look={look} size={13.28} line={19} color={palette.muted}>
                      {detailLine}
                    </EText>
                  ) : null}
                </View>

                <View style={stepStyle}>
                  <EButton
                    look={look}
                    label={`Quitar ${line.name}`}
                    id={`editor-minus-${index}`}
                    onPress={() => {
                      emit('minus', line.id);
                    }}
                    style={stepButtonStyle}
                  >
                    <EText look={look} size={20} line={24} face="semi" color={palette.ink}>
                      −
                    </EText>
                  </EButton>

                  <TextInput
                    testID={`editor-qty-${index}`}
                    accessibilityLabel={`Cantidad de ${line.name}`}
                    value={qtyDraft !== null && qtyDraft.id === line.id ? qtyDraft.text : line.qty}
                    onChangeText={(value: string) => {
                      changeQty(line.id, value);
                    }}
                    onBlur={() => {
                      blurQty(line.id);
                    }}
                    keyboardType="decimal-pad"
                    allowFontScaling={!web}
                    style={[qtyStyle, inputFontFamily !== undefined ? { fontFamily: inputFontFamily } : null]}
                  />

                  <EButton
                    look={look}
                    label={`Añadir ${line.name}`}
                    id={`editor-plus-${index}`}
                    onPress={() => {
                      emit('plus', line.id);
                    }}
                    style={stepButtonStyle}
                  >
                    <EText look={look} size={20} line={24} face="semi" color={palette.ink}>
                      +
                    </EText>
                  </EButton>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <EButton
        look={look}
        label="Añadir flores e insumos"
        id="editor-addLine"
        onPress={() => {
          emit('addLine');
        }}
        style={{ minHeight: 48, alignSelf: 'flex-start', paddingHorizontal: 4 }}
      >
        <HomeGlyph117 icon="plus" color={palette.ink} size={18} />
        <EText look={look} size={14.72} line={19.13} face="semi" color={palette.ink} style={{ textDecorationLine: 'underline', flexShrink: 1 }}>
          Añadir flores e insumos
        </EText>
      </EButton>

    </View>
  );
}
