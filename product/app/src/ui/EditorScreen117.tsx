import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useFonts } from 'expo-font';
import { current117, event117 } from './editor117';
import type { Editor117, EditorProps117, Event117, Kind117, Option117 } from './editor117';
import { EditorPrice117 } from './EditorPrice117';
import { EditorRecipe117 } from './EditorRecipe117';
import { EditorClient117, EditorPhoto117 } from './EditorClient117';
import { EditorCard117 } from './EditorCard117';
import { PaperTablita118, paperTone118 } from './EditorPaper118';
import { HomeGlyph117 } from './HomeGlyph117';
import { EButton, EText, ui117 } from './EditorControls117';
import { mxn117 } from './budgetPanel117';
import type { HomeLook117 } from './quoteHome117';
import { Svg, Path } from 'react-native-svg';

type PanelName117 = 'price' | 'recipe' | 'photo' | 'client';

function PencilIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d="M4 20l4.2-1 10.4-10.4a2.2 2.2 0 0 0 0-3.1l-.1-.1a2.2 2.2 0 0 0-3.1 0L5 15.8 4 20ZM13.5 6.5l4 4"
        stroke={color}
        strokeWidth={1.7}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function optionPrice117(option: Option117): string {
  return option.final === null ? 'Revisar precio' : mxn117(option.final);
}

export function EditorScreen117({
  draft,
  night,
  textScale,
  canBook,
  onEvent,
}: {
  draft: Editor117;
  night: boolean;
  textScale?: number;
  /** #597 · Sin permiso de pedidos el pie solo ofrece «Compartir cotización» (P-122, variante B para esa cuenta). */
  canBook?: boolean;
  onEvent: (e: Event117) => void;
}) {
  const window = useWindowDimensions();
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });

  const rawScale = Platform.OS === 'web' ? textScale ?? 1 : window.fontScale;
  const safeScale = Number.isFinite(rawScale) ? rawScale : 1;
  const scale = Math.max(1, Math.min(2, safeScale));
  const width = window.width;

  const look: HomeLook117 = {
    width,
    night,
    fonts: fontsLoaded === true,
    scale,
  };
  const ui = ui117(look);
  const web = Platform.OS === 'web';
  const px = (value: number): number => (web ? value * scale : value);
  const [editingPrice, setEditingPrice] = useState(false);
  const priceResetKey = `${draft.sessionKey}\n${draft.workshop}\n${draft.proposal}\n${draft.active}`;
  useEffect(() => {
    setEditingPrice(false);
  }, [priceResetKey]);

  const current = current117(draft);
  if (current === null) {
    return null;
  }

  const bodyW = Math.max(0, Math.min(width - 40, 1180));
  const largeText = scale >= 1.25;
  const wide3 = width >= 1160 && !largeText;
  const showTabs = draft.options.length === 2;
  const bookIndex = showTabs ? draft.options.findIndex((option) => option.id === draft.active) : -1;
  const bookLabel = bookIndex >= 0 ? `Apartar opción ${bookIndex + 1}` : 'Apartar pedido';
  const bookOption = draft.options.find((option) => option.id === draft.active);
  const bookWhat = bookOption === undefined
    ? ''
    : [bookIndex >= 0 ? `Opción ${bookIndex + 1}` : '', bookOption.name.trim() || 'Ramo a medida', bookOption.size]
      .filter((part) => part.length > 0)
      .join(' · ');

  const titleSize = width >= 1060 ? 40.96 : width <= 670 ? 29.92 : 32.64;
  const titleLine = titleSize * 1.22;
  const titleMarginBottom = width >= 1060 ? 16 : width <= 670 ? 10 : 14;
  const backTitleGap = width >= 671 ? 6 : 2;

  const emit = (kind: Kind117, id?: string | null, value?: string): void => {
    const event = event117(draft, kind, id, value);
    if (event !== null) {
      onEvent(event);
    }
  };

  const panelProps: EditorProps117 = {
    draft,
    opt: current,
    look,
    emit,
  };

  const renderPanel = (name: PanelName117) => {
    switch (name) {
      case 'price':
        return <EditorPrice117 {...panelProps} />;
      case 'recipe':
        return <EditorRecipe117 {...panelProps} />;
      case 'photo':
        return <EditorPhoto117 {...panelProps} />;
      case 'client':
        return <EditorClient117 {...panelProps} />;
    }
  };

  const back = (
    <EButton
      look={look}
      label="Volver"
      id="editor-back"
      onPress={() => {
        emit('back');
      }}
      style={{ height: 48, minHeight: 48, gap: 4, justifyContent: 'flex-start', paddingHorizontal: 0 }}
    >
      <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '180deg' }] }}>
        <HomeGlyph117 icon="arrow" color={ui.link} size={18} />
      </View>
      <EText look={look} face="semi" size={14.72} line={18.4} color={ui.link}>
        Volver
      </EText>
    </EButton>
  );

  const editorHeading = current.name.trim() || draft.job.trim() || 'Ramo a medida';
  const titleGroup = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1, flexWrap: scale > 1.3 ? 'wrap' : 'nowrap', minWidth: 0 }}>
      <View style={{ flexShrink: 1, minWidth: 0, maxWidth: '100%' }}>
        <EText testID="editor-title" look={look} face="serif" size={titleSize} line={titleLine} color={ui.ink} title style={web ? ({ wordBreak: 'normal', overflowWrap: 'normal', minWidth: 0, maxWidth: '100%' } as unknown as never) : { minWidth: 0, maxWidth: '100%' }}>
          {editorHeading}
        </EText>
      </View>
      <View>
        <EText look={look} face="semi" size={13.12} line={17} color={ui.muted}>
          Borrador
        </EText>
      </View>
    </View>
  );

  const tools = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12, flexShrink: 1, flexWrap: 'wrap' }}>
      <EButton
        look={look}
        label="Más opciones de cotización"
        id="editor-menu"
        onPress={() => {
          emit('menu');
        }}
        style={{ width: 48, height: 48, minWidth: 48, minHeight: 48, paddingHorizontal: 0, justifyContent: 'center', alignItems: 'center' }}
      >
        <View style={{ alignItems: 'center', gap: 2.5 }}>
          <View style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: ui.ink }} />
          <View style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: ui.ink }} />
          <View style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: ui.ink }} />
        </View>
      </EButton>
    </View>
  );

  const header = (
    <View style={{ gap: backTitleGap, marginBottom: titleMarginBottom }}>
      {back}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        {titleGroup}
        {tools}
      </View>
    </View>
  );

  const tabs = showTabs ? (
    <View style={{ flexDirection: 'row', flexWrap: scale > 1.3 ? 'wrap' : 'nowrap', gap: 18, marginBottom: 4, width: '100%', alignItems: 'baseline', borderBottomWidth: 1, borderBottomColor: ui.edge }}>
      {draft.options.map((option, index) => {
        const selected = option.id === draft.active;
        const label = `Opción ${index + 1}`;
        return (
          <EButton
            key={option.id}
            look={look}
            label={label}
            id={`editor-option-${index}`}
            selected={selected}
            onPress={() => {
              emit('option', option.id);
            }}
            style={{
              minHeight: 48,
              paddingHorizontal: 0,
              paddingVertical: 6,
              borderRadius: 0,
              backgroundColor: 'transparent',
              borderBottomWidth: 3,
              borderBottomColor: selected ? ui.accent : 'transparent',
              justifyContent: 'center',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 1,
            }}
          >
            <EText look={look} face="semi" size={15.04} line={18.8} color={selected ? ui.ink : ui.muted}>
              {label}
            </EText>
            <EText look={look} face="serif" size={14.4} line={18} color={selected ? ui.ink : ui.muted}>
              {optionPrice117(option)}
            </EText>
          </EButton>
        );
      })}
    </View>
  ) : null;

  const recipeBoard = (
    <PaperTablita118 look={look} tone="blanca" step={1} testID="editor-recipe-board">
      {renderPanel('recipe')}
    </PaperTablita118>
  );

  const priceBoard = (
    <PaperTablita118 look={look} tone="verde" step={2} testID="editor-price-board">
      {renderPanel('price')}
    </PaperTablita118>
  );

  const cardBoard = (
    <PaperTablita118 look={look} tone="kraft" step={3} testID="editor-card-board">
      <EditorCard117 {...panelProps} />
    </PaperTablita118>
  );

  const photoBoard = (
    <PaperTablita118 look={look} tone="blanca" testID="editor-photo-board">
      {renderPanel('photo')}
    </PaperTablita118>
  );

  const clientBoard = (
    <PaperTablita118 look={look} tone="blanca" testID="editor-client-board">
      {renderPanel('client')}
    </PaperTablita118>
  );

  const receiptPalette = paperTone118(look, 'recibo');
  const receiptIsDesktop = wide3;
  const ticketMask =
    web
      ? ({
          WebkitMaskImage: 'conic-gradient(from 135deg at top, transparent, #000 1deg 89deg, transparent 90deg)',
          maskImage: 'conic-gradient(from 135deg at top, transparent, #000 1deg 89deg, transparent 90deg)',
          WebkitMaskSize: '14px 100%',
          maskSize: '14px 100%',
          WebkitMaskRepeat: 'repeat-x',
          maskRepeat: 'repeat-x',
          WebkitMaskPosition: 'top',
          maskPosition: 'top',
        } as unknown as ViewStyle)
      : undefined;

  const priceControl = editingPrice ? (
    <TextInput
      testID="editor-price"
      accessibilityLabel="Precio final · MXN"
      accessibilityHint="Escribe el precio y pulsa Intro; Esc lo deja como estaba."
      value={current.price}
      onChangeText={(value) => emit('price', null, value)}
      onBlur={() => setEditingPrice(false)}
      onSubmitEditing={() => setEditingPrice(false)}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') setEditingPrice(false);
      }}
      autoFocus
      selectTextOnFocus
      keyboardType="decimal-pad"
      returnKeyType="done"
      selectionColor={ui.accent}
      underlineColorAndroid="transparent"
      style={{
        width: '100%',
        alignSelf: 'stretch',
        color: receiptPalette.ink,
        backgroundColor: look.night ? '#1c2c38' : 'rgba(255,254,250,.61)',
        borderRadius: px(5),
        borderWidth: px(1),
        borderColor: look.night ? '#90a2aa' : '#75828d',
        borderBottomColor: look.night ? '#90a2aa' : '#ad631d',
        paddingHorizontal: px(12),
        paddingVertical: px(11),
        minHeight: px(58),
        fontSize: px(27.2),
        lineHeight: px(32.64),
        fontFamily: look.fonts ? 'Caslon400' : undefined,
      }}
    />
  ) : (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6, rowGap: 2, minWidth: 0 }}>
      <EText
        testID="editor-total"
        look={look}
        size={28}
        line={34}
        face="serif"
        color={receiptPalette.ink}
        style={{ flexShrink: 1, maxWidth: '100%' }}
      >
        {optionPrice117(current)}
      </EText>
      <EButton
        look={look}
        label="Escribir otro precio"
        id="editor-price-edit"
        onPress={() => setEditingPrice(true)}
        style={{ width: 48, height: 48, minWidth: 48, minHeight: 48, paddingHorizontal: 0, justifyContent: 'center', alignItems: 'center', borderRadius: 24 }}
      >
        <PencilIcon color={receiptPalette.ink} size={18} />
      </EButton>
    </View>
  );

  const receiptActions = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'stretch',
        gap: px(10),
        paddingTop: px(12),
        marginTop: px(4),
        borderTopWidth: 1.5,
        borderStyle: 'dashed',
        borderTopColor: receiptPalette.hairline,
        minWidth: 0,
      }}
    >
      <EButton
        look={look}
        label="Guardar y salir"
        id="editor-save"
        onPress={() => {
          setEditingPrice(false);
          emit('save');
        }}
        style={{
          flexGrow: 1,
          flexBasis: px(135),
          minHeight: px(48),
          paddingVertical: 10,
          paddingHorizontal: 10,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1.5,
          borderColor: look.night ? 'rgba(255,255,255,.22)' : 'rgba(50,40,30,.3)',
          borderRadius: 10,
          backgroundColor: look.night ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.55)',
        }}
      >
        <EText look={look} face="semi" size={14.72} line={18.4} color={receiptPalette.ink} style={{ textAlign: 'center' }}>
          Guardar y salir
        </EText>
      </EButton>
      {canBook === false ? null : (
        <EButton
          look={look}
          label={bookLabel}
          id="editor-book"
          onPress={() => {
            setEditingPrice(false);
            emit('book', null, bookWhat);
          }}
          style={{
            flexGrow: 1,
            flexBasis: px(135),
            minHeight: px(48),
            paddingVertical: 10,
            paddingHorizontal: 10,
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 10,
            backgroundColor: look.night ? '#f2e6d2' : '#173654',
          }}
        >
          <EText
            look={look}
            face="serif"
            size={width > 670 ? 17.12 : 15.36}
            line={width > 670 ? 23.1 : 19.2}
            color={look.night ? '#173654' : '#fffcf6'}
            style={{ textAlign: 'center' }}
          >
            {bookLabel}
          </EText>
        </EButton>
      )}
    </View>
  );

  const receiptBody = (
    <>
      <View style={{ gap: px(2), minWidth: 0 }}>
        <EText look={look} size={12.16} line={16} face="semi" color={receiptPalette.muted}>
          Precio
        </EText>
        {priceControl}
      </View>
      {receiptActions}
    </>
  );

  const receiptNode = receiptIsDesktop ? (
    <View testID="editor-footer" style={{ width: '100%', alignSelf: 'stretch' }}>
      <PaperTablita118 look={look} tone="recibo" step={4} testID="editor-receipt" compact={false}>
        <View style={{ gap: px(8), minWidth: 0 }}>{receiptBody}</View>
      </PaperTablita118>
    </View>
  ) : (
    <View
      testID="editor-footer"
      style={{
        width: width <= 850 ? '100%' : bodyW,
        alignSelf: 'center',
        paddingTop: 14,
        paddingHorizontal: width <= 670 ? 7 : 10,
        paddingBottom: 6,
        backgroundColor: 'transparent',
      }}
    >
      <View testID="editor-receipt-ticket" style={[styles.ticket, { backgroundColor: receiptPalette.paper }]}>
        {ticketMask ? (
          <View pointerEvents="none" style={[styles.ticketTeeth, { backgroundColor: receiptPalette.paper }, ticketMask]} />
        ) : null}
        <View
          pointerEvents="none"
          style={[styles.ticketStep, look.night ? styles.ticketStepNight : styles.ticketStepDay]}
        >
          <Text style={[styles.ticketStepText, look.night ? { color: '#ef9a80' } : { color: '#a3402a' }]}>4</Text>
        </View>
        <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: px(6), minWidth: 0 }}>
          {receiptBody}
        </View>
      </View>
    </View>
  );

  const sessionKey = JSON.stringify({
    sessionKey: draft.sessionKey,
    workshop: draft.workshop,
    proposal: draft.proposal,
  });

  const columnGap = width >= 1280 ? 26 : 20;
  const columnWidth = (bodyW - columnGap * 2) / 3;

  const panelArea = wide3 ? (
    <View key={`panels-${draft.active}`} style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', gap: columnGap }}>
      <View style={{ width: columnWidth, flexShrink: 0, gap: 16 }}>
        {recipeBoard}
        {clientBoard}
      </View>
      <View style={{ width: columnWidth, flexShrink: 0, gap: 16 }}>
        {priceBoard}
        {receiptNode}
      </View>
      <View style={{ width: columnWidth, flexShrink: 0, gap: 16 }}>
        {cardBoard}
        {photoBoard}
      </View>
    </View>
  ) : (
    <View key={`panels-${draft.active}`} style={{ width: '100%', gap: 16 }}>
      {recipeBoard}
      {priceBoard}
      {cardBoard}
      {photoBoard}
      {clientBoard}
    </View>
  );

  const body = (
    <View
      key={sessionKey}
      testID="editor-body"
      style={{ width: bodyW, paddingTop: 14, paddingBottom: wide3 ? 28 : 18 }}
    >
      {header}
      {tabs}
      {panelArea}
    </View>
  );

  const footerInScroll = largeText || wide3;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        testID="editor-scroll"
        style={{ flex: 1 }}
        contentContainerStyle={{ alignItems: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        {body}
        {footerInScroll && !receiptIsDesktop ? receiptNode : null}
      </ScrollView>
      {!footerInScroll ? receiptNode : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    position: 'relative',
    width: '100%',
    overflow: 'visible',
  },
  ticketTeeth: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -8,
    height: 9,
  },
  ticketStep: {
    position: 'absolute',
    zIndex: 5,
    left: 12,
    top: -16,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  ticketStepDay: {
    backgroundColor: '#fbf4e6',
    borderColor: '#a3402a',
    boxShadow: 'inset 0 0 0 2px #fbf4e6, inset 0 0 0 3px #a3402a, 0 2px 4px rgba(60,35,10,.35)',
  },
  ticketStepNight: {
    backgroundColor: '#2a2420',
    borderColor: '#ef9a80',
  },
  ticketStepText: {
    fontFamily: 'Caslon400',
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: 18,
    lineHeight: 21,
  },
});
