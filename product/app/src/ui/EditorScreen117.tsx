import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFonts } from 'expo-font';
import { current117, event117 } from './editor117';
import type { Editor117, EditorProps117, Event117, Kind117 } from './editor117';
import { EditorPrice117 } from './EditorPrice117';
import { EditorRecipe117 } from './EditorRecipe117';
import { EditorClient117, EditorPhoto117 } from './EditorClient117';
import { HomeGlyph117 } from './HomeGlyph117';
import { EButton, EText, ui117 } from './EditorControls117';
import type { HomeLook117 } from './quoteHome117';
import { Svg, Path } from 'react-native-svg';
type PanelName117 = 'price' | 'recipe' | 'photo' | 'client';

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
  /** #597 · Sin permiso de pedidos el pie solo ofrece «Revisar mensaje» (P-122, variante B para esa cuenta). */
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

  const current = current117(draft);
  if (current === null) {
    return null;
  }

  const bodyW = Math.max(0, Math.min(width - 40, 980));
  const increased = scale > 1;
  const largeText = scale >= 1.25;
  const showTabs = draft.options.length === 2;
  const bookIndex = showTabs ? draft.options.findIndex((option) => option.id === draft.active) : -1;
  const bookLabel = bookIndex >= 0 ? `Apartar opción ${bookIndex + 1}` : 'Apartar pedido';
  const bookOption = draft.options.find((option) => option.id === draft.active);
  const bookWhat = bookOption === undefined
    ? ''
    : [bookIndex >= 0 ? `Opción ${bookIndex + 1}` : '', bookOption.name.trim() || 'Ramo a medida', bookOption.size]
      .filter((part) => part.length > 0)
      .join(' · ');

  const titleSize = width >= 1060 ? 43.52 : width <= 670 ? 30.56 : 33.28;
  const titleLine = titleSize * 1.22;
  const titleMarginBottom = width >= 1060 ? 28 : width <= 670 ? 16 : 20;
  const backTitleGap = width >= 671 ? 10 : 4;
  const rowGap = 6;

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

  const isSubordinate = (name: PanelName117): boolean => name === 'client' || name === 'photo';
  const subPad = 10;
  const subStyle = (gap: number) => ({
    marginTop: Math.max(0, gap - 1 - subPad),
    borderTopWidth: 1,
    borderTopColor: ui.border,
    paddingTop: subPad,
  });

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

  const titleGroup = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        flexShrink: 1,
        flexWrap: increased ? 'wrap' : 'nowrap',
      }}
    >
      <View testID="editor-title" style={{ flexShrink: 1, ...(Platform.OS === 'web' && scale >= 1.75 && width < 360 ? { width: width - 20, marginHorizontal: -10 } : {}) }}>
        <EText look={look} face="serif" size={titleSize} line={titleLine} color={ui.ink} title={true} style={Platform.OS === 'web' && scale >= 1.75 && width < 360 ? { letterSpacing: -2.1 } : undefined}>
          Cotización
        </EText>
      </View>
      <View>
        <EText look={look} face="semi" size={13.44} line={16.128} color={ui.ink}>
          Borrador
        </EText>
      </View>
    </View>
  );

  const tools = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        flexShrink: 1,
        flexWrap: increased ? 'wrap' : 'nowrap',
      }}
    >
      <EButton
        look={look}
        label="Guardar y salir"
        id="editor-save"
        onPress={() => {
          emit('save');
        }}
        style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 0 }}
      >
        <HomeGlyph117 icon="check" color={ui.link} size={18} />
        <EText look={look} face="semi" size={14.72} line={18.4} color={ui.link} style={{ flexShrink: 1 }}>
          Guardar y salir
        </EText>
      </EButton>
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

  const titleRow = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: rowGap,
      }}
    >
      {titleGroup}
      {tools}
    </View>
  );

  const header = (
    <View style={{ gap: backTitleGap, marginBottom: titleMarginBottom }}>
      {back}
      {titleRow}
    </View>
  );

  const tabs = showTabs ? (
    <View style={{ flexDirection: 'row', flexWrap: increased ? 'wrap' : 'nowrap', gap: 20, marginBottom: 18, width: '100%', alignItems: 'baseline', borderBottomWidth: 1, borderBottomColor: ui.edge }}>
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
              borderRadius: 0,
              backgroundColor: 'transparent',
              borderBottomWidth: 3,
              borderBottomColor: selected ? ui.accent : 'transparent',
              justifyContent: 'center',
            }}
          >
            <EText look={look} face="semi" size={15.36} line={19.2} color={selected ? ui.ink : ui.muted}>
              {label}
            </EText>
          </EButton>
        );
      })}
    </View>
  ) : null;

  const desktopTwoColumn = width >= 912 && !largeText;

  let panelArea: import('react').ReactElement;

  if (desktopTwoColumn) {
    const columnGap = width >= 1060 ? 40 : 30;
    const leftWidth = (bodyW - columnGap) * 1.12 / 2.12;
    const rightPad = 28;
    const groupGap = 13;
    const groupSubStyle = { ...subStyle(groupGap), paddingTop: 21, marginTop: 13 };

    panelArea = (
      <View
        key={`panels-${draft.active}`}
        style={{ width: '100%', flexDirection: 'row', alignItems: 'stretch', gap: columnGap }}
      >
        <View style={{ width: leftWidth, flexShrink: 0 }}>
          <View key={`price-${draft.active}`}>{renderPanel('price')}</View>
          <View key={`client-${draft.active}`} style={groupSubStyle}>
            {renderPanel('client')}
          </View>
        </View>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            borderLeftWidth: 1,
            borderLeftColor: ui.border,
            paddingLeft: rightPad,
          }}
        >
          <View key={`recipe-${draft.active}`}>{renderPanel('recipe')}</View>
          <View key={`photo-${draft.active}`} style={groupSubStyle}>
            {renderPanel('photo')}
          </View>
        </View>
      </View>
    );
  } else {
    const singleGap = width > 850 ? 13 : width > 670 ? 30 : 20;
    const narrowOrder: readonly PanelName117[] = current.custom
      ? ['recipe', 'price', 'photo', 'client']
      : ['price', 'recipe', 'photo', 'client'];
    const panelOrder: readonly PanelName117[] = width <= 850 ? narrowOrder : ['price', 'client', 'recipe', 'photo'];

    panelArea = (
      <View style={{ width: '100%' }}>
        {panelOrder.map((name, index) => {
          const style =
            index === 0
              ? undefined
              : isSubordinate(name)
                ? subStyle(singleGap)
                : { marginTop: singleGap };
          return (
            <View key={`${name}-${draft.active}`} style={style}>
              {renderPanel(name)}
            </View>
          );
        })}
      </View>
    );
  }

  const sessionKey = JSON.stringify({
    sessionKey: draft.sessionKey,
    workshop: draft.workshop,
    proposal: draft.proposal,
  });

  const body = (
    <View
      key={sessionKey}
      testID="editor-body"
      style={{ width: bodyW, paddingTop: 20, paddingBottom: 30 }}
    >
      {header}
      {tabs}
      {panelArea}
    </View>
  );

  const showFooterIcons = width > 370;
  const footerWidth = width <= 850 ? ('100%' as const) : bodyW;
  const previewBackground = look.night ? '#f2e6d2' : '#204766';
  const previewInk = look.night ? '#183551' : '#fffcf6';

  const footer = (
    <View
      testID="editor-footer"
      style={{
        width: footerWidth,
        alignSelf: 'center',
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'stretch',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: width > 850 ? 12 : 16,
        borderTopWidth: 1,
        borderTopColor: ui.border,
        backgroundColor: ui.paper,
      }}
    >
      {canBook === false ? null : <EButton
        look={look}
        label={bookLabel}
        id="editor-book"
        onPress={() => {
          emit('book', null, bookWhat);
        }}
        style={{
          flexGrow: 1,
          flexBasis: increased ? 180 : 0,
          minHeight: 56,
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: 8,
          paddingHorizontal: 8,
        }}
      >
        {showFooterIcons ? <HomeGlyph117 icon="cal" color={ui.link} size={18} /> : null}
        <EText
          look={look}
          face="semi"
          size={width > 670 ? 15.04 : 14.4}
          line={width > 670 ? 21.808 : 18}
          color={ui.link}
          style={{ textDecorationLine: 'underline', textAlign: 'center' }}
        >
          {bookLabel}
        </EText>
      </EButton>}
      <EButton
        look={look}
        label="Revisar mensaje"
        id="editor-preview"
        onPress={() => {
          emit('preview');
        }}
        style={{
          flexGrow: 1,
          flexBasis: increased ? 180 : 0,
          minHeight: 56,
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: 8,
          paddingHorizontal: 8,
          backgroundColor: previewBackground,
          borderRadius: 5,
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.18)',
        }}
      >
        {showFooterIcons ? (
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path
              d="M12 15V3M8 7l4-4 4 4M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"
              stroke={previewInk}
              strokeWidth={1.7}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ) : null}
        <EText
          look={look}
          face="serif"
          size={width > 670 ? 17.12 : 15.36}
          line={width > 670 ? 23.112 : 19.2}
          color={previewInk}
          style={{ textAlign: 'center' }}
        >
          Revisar mensaje
        </EText>
      </EButton>
    </View>
  );

  const footerInScroll = increased;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        testID="editor-scroll"
        style={{ flex: 1 }}
        contentContainerStyle={{ alignItems: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        {body}
        {footerInScroll ? footer : null}
      </ScrollView>
      {footerInScroll ? null : footer}
    </View>
  );
}
