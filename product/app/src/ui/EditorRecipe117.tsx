import * as React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { HomeGlyph117 } from './HomeGlyph117';
import { mxn117 } from './budgetPanel117';
import { EButton, EDetail, EText, ui117 } from './EditorControls117';
import type { EditorProps117 } from './editor117';

export function EditorRecipe117(props: EditorProps117): React.ReactElement {
  const { opt, look, emit } = props;
  const ui = ui117(look);
  const { sz } = ui;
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

  const tight = look.width <= 360;
  const stackGap = sz(look.width >= 851 ? 13 : 12);
  const lineGap = sz(12);

  const titleSize = look.width >= 1060 ? 24.8 : 22.72;
  const titleLine = look.width >= 1060 ? 30.256 : 27.7184;

  const stepWidth = sz(tight ? 148 : 160);
  const stepHeight = sz(54);
  const buttonSize = sz(48);
  const qtyWidth = sz(tight ? 50 : 62);
  const qtyHeight = sz(50);
  const rowBasis = sz(110);
  const stepWraps = look.width - 40 < stepWidth;

  const rowStyle: ViewStyle = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minHeight: sz(54),
    columnGap: sz(12),
    rowGap: sz(8),
  };

  const leftStyle: ViewStyle = {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: rowBasis,
    gap: sz(2),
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
    borderWidth: sz(1),
    borderColor: ui.edge,
    borderRadius: sz(4),
    backgroundColor: ui.paper,
    ...(stepWraps
      ? { rowGap: sz(4), columnGap: sz(4), paddingVertical: sz(2) }
      : {}),
  };

  const stepButtonStyle: ViewStyle = {
    width: buttonSize,
    minWidth: buttonSize,
    minHeight: sz(52),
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
    color: ui.ink,
    backgroundColor: ui.input,
    borderRadius: sz(4),
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: sz(16),
    lineHeight: sz(24),
    flexGrow: stepWraps ? 1 : 0,
    flexShrink: stepWraps ? 1 : 0,
  };

  const inputFontFamily = ui.body;

  return (
    <View testID="editor-recipe" style={{ gap: stackGap }}>
      <EText
        look={look}
        size={titleSize}
        line={titleLine}
        face="serif"
        color={ui.ink}
        title
      >
        ¿Qué lleva este ramo?
      </EText>

      {!opt.custom ? (
        <EText
          look={look}
          size={13.68}
          line={20.25}
          face="body"
          color={ui.muted}
        >
          Estos ajustes solo cambian tu cotización.
        </EText>
      ) : null}

      {opt.lines.length === 0 ? (
        <EText
          look={look}
          size={15.36}
          line={23.04}
          face="body"
          color={ui.muted}
        >
          Elige las flores, el papel y los detalles.
        </EText>
      ) : (
        <View style={{ gap: lineGap }}>
          {opt.lines.map((line, index) => {
            const nameText =
              typeof line.recipeName === 'string' ? line.recipeName : line.name;
            const detailText =
              typeof line.recipeDetail === 'string'
                ? line.recipeDetail
                : typeof line.detail === 'string'
                  ? line.detail
                  : '';
            return (
            <View key={line.id} style={rowStyle}>
              <View style={leftStyle}>
                <EText
                  look={look}
                  size={15.36}
                  line={23.04}
                  face="semi"
                  color={ui.ink}
                >
                  {nameText}
                </EText>
                {detailText.length > 0 ? (
                  <EText
                    look={look}
                    size={13.68}
                    line={20.25}
                    face="body"
                    color={ui.muted}
                  >
                    {detailText}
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
                  <EText
                    look={look}
                    size={20}
                    line={24}
                    face="semi"
                    color={ui.ink}
                  >
                    −
                  </EText>
                </EButton>

                <TextInput
                  testID={`editor-qty-${index}`}
                  accessibilityLabel={`Cantidad de ${line.name}`}
                  value={
                    qtyDraft !== null && qtyDraft.id === line.id
                      ? qtyDraft.text
                      : line.qty
                  }
                  onChangeText={(value: string) => {
                    changeQty(line.id, value);
                  }}
                  onBlur={() => {
                    blurQty(line.id);
                  }}
                  keyboardType="decimal-pad"
                  allowFontScaling={ui.allow}
                  style={[
                    qtyStyle,
                    inputFontFamily !== undefined
                      ? { fontFamily: inputFontFamily }
                      : null,
                  ]}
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
                  <EText
                    look={look}
                    size={20}
                    line={24}
                    face="semi"
                    color={ui.ink}
                  >
                    +
                  </EText>
                </EButton>
              </View>
            </View>
            );
          })}
        </View>
      )}

      <View
        testID="editor-total"
        style={{
          borderTopWidth: StyleSheet.hairlineWidth,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: ui.border,
          paddingVertical: sz(10),
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: sz(12),
          rowGap: sz(4),
        }}
      >
        <EText
          look={look}
          size={15.36}
          line={23.04}
          face="semi"
          color={ui.ink}
          style={{ flexShrink: 1 }}
        >
          Precio final
        </EText>
        <EText
          look={look}
          size={22.5}
          line={27.45}
          face="serif"
          color={ui.ink}
        >
          {mxn117(opt.final ?? 0)}
        </EText>
      </View>

      <EButton
        look={look}
        label="Añadir flores e insumos"
        id="editor-addLine"
        onPress={() => {
          emit('addLine');
        }}
        style={{ minHeight: sz(56) }}
      >
        <EText
          look={look}
          size={14.72}
          line={19.13}
          face="semi"
          color={ui.link}
          style={{ flexShrink: 1, textAlign: 'center' }}
        >
          <EText
            look={look}
            size={18}
            line={19.13}
            face="semi"
            color={ui.link}
          >
            ＋
          </EText>
          <EText
            look={look}
            size={14.72}
            line={19.13}
            face="semi"
            color={ui.link}
            style={{ textDecorationLine: 'underline' }}
          >
            {' '}Añadir flores e insumos
          </EText>
        </EText>
      </EButton>

      <EDetail
        look={look}
        label="Cómo cambiar cantidades"
        id="editor-how"
        initial={false}
      >
        <EText
          look={look}
          size={13.68}
          line={20.25}
          face="body"
          color={ui.muted}
        >
          Usa − hasta llegar a cero para quitar. También puedes escribir 0.5
          para medio paquete.
        </EText>
      </EDetail>

      <EButton
        look={look}
        label="Guardar como ramo nuevo"
        id="editor-newModel"
        onPress={() => {
          emit('newModel');
        }}
        style={{ minHeight: sz(56) }}
      >
         <HomeGlyph117 icon="flower" color={ui.link} size={18} />
        <EText
          look={look}
          size={14.72}
          line={19.13}
          face="semi"
          color={ui.link}
          style={{ flexShrink: 1, textAlign: 'center' }}
        >
          Guardar como ramo nuevo
        </EText>
      </EButton>
    </View>
  );
}
