import { useState } from 'react';
import { Image, Platform, View, type TextStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { mxn117 } from './budgetPanel117';
import { EButton, EDetail, EField, EText } from './EditorControls117';
import { paperTone118 } from './EditorPaper118';
import type { EditorProps117 } from './editor117';
import { safeHomePhoto117 } from './quoteHome117';

export function EditorPrice117(props: EditorProps117) {
  const { draft, opt, look, emit } = props;
  const palette = paperTone118(look, 'verde');
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const photo = safeHomePhoto117(opt.photo ?? undefined);
  const showPhoto = photo != null && photo.length > 0 && failedPhoto !== photo;
  const web = look.scale > 1;
  const px = (value: number): number => (web ? value * look.scale : value);
  const stackHeader = look.width / look.scale < 300 || look.scale > 1.5;
  const stackRefs = stackHeader;
  const keepWords = Platform.OS === 'web' ? ({ wordBreak: 'normal', overflowWrap: 'normal', maxWidth: '100%' } as unknown as TextStyle) : undefined;
  const gain = opt.final === null ? 0 : opt.final - opt.cost;
  const losing = gain < 0;
  const gainColor = losing ? (look.night ? '#ffb4a8' : '#932d29') : look.night ? palette.ink : '#286048';
  const meta = [opt.size, opt.attached ? 'Foto adjunta' : '']
    .filter((part) => part.length > 0)
    .join(' · ');

  return (
    <View
      testID="editor-price-panel"
      style={{ gap: px(10), minWidth: 0 }}
    >
      <View style={{ flexDirection: stackHeader ? 'column' : 'row', gap: px(12), alignItems: stackHeader ? 'flex-start' : 'center', minWidth: 0 }}>
        <View
          style={{
            width: px(62),
            height: px(78),
            flexShrink: 0,
            padding: px(4),
            paddingBottom: px(11),
            borderRadius: 3,
            borderWidth: 1,
            borderColor: look.night ? 'rgba(0,0,0,.25)' : 'rgba(60,45,30,.12)',
            backgroundColor: look.night ? '#f4ecdf' : '#fffdf8',
            transform: [{ rotate: '-1.2deg' }],
          }}
        >
          <View style={{ flex: 1, overflow: 'hidden', borderRadius: 1, backgroundColor: '#efe5d8', alignItems: 'center', justifyContent: 'center' }}>
            {showPhoto && photo ? (
              <Image
                source={{ uri: photo }}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
                onError={() => setFailedPhoto(photo)}
              />
            ) : (
              <Svg width={24} height={25} viewBox="0 0 52 54" fill="none" stroke={palette.ink} strokeWidth={1.5}>
                <G transform="translate(26 0) scale(1 1)">
                  <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                </G>
                <G transform="translate(26 0) scale(-1 1)">
                  <Path d="M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52" />
                </G>
                <Path d="M26 17v21" />
              </Svg>
            )}
          </View>
        </View>
        <View style={{ flex: stackHeader ? undefined : 1, width: stackHeader ? '100%' : undefined, minWidth: 0 }}>
          <EText testID="editor-price-name" look={look} size={look.width >= 1060 ? 24.8 : 22.72} line={look.width >= 1060 ? 30.25 : 27.72} face="serif" color={palette.ink} title style={keepWords}>
            {opt.name || 'Ramo a medida'}
          </EText>
          {meta.length > 0 ? (
            <EText look={look} size={13.44} line={19.2} color={palette.muted}>
              {meta}
            </EText>
          ) : null}
        </View>
      </View>

      <EDetail look={look} label={draft.job || 'Nombre del encargo'} id="editor-job-toggle">
        <EField
          look={look}
          label="Solo para el taller (opcional)"
          id="editor-job"
          value={draft.job}
          change={(value) => emit('job', null, value.slice(0, 60))}
        />
      </EDetail>

      {opt.sizes.length > 1 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            borderBottomWidth: 1,
            borderBottomColor: palette.hairline,
            minWidth: 0,
          }}
        >
          {opt.sizes.map((size, index) => {
            const selected = opt.sizeId === size.id;
            return (
              <EButton
                key={`${size.id ?? 'none'}-${index}`}
                look={look}
                label={size.label}
                id={`editor-size-${index}`}
                selected={selected}
                onPress={() => emit('size', size.id)}
                style={{ minHeight: 48, paddingHorizontal: 0, paddingVertical: 0, borderRadius: 0, backgroundColor: 'transparent' }}
              >
                <EText look={look} size={14.56} line={19.66} face={selected ? 'semi' : 'body'} color={palette.ink}>
                  {size.label}
                </EText>
                {selected ? (
                  <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, backgroundColor: look.night ? '#efc17b' : '#895d22' }} />
                ) : null}
              </EButton>
            );
          })}
        </View>
      ) : null}

      {opt.custom ? (
        <EField
          look={look}
          label="Nombre del ramo"
          id="editor-name"
          value={opt.name}
          change={(value) => emit('name', null, value)}
          placeholder="Ramo a medida"
        />
      ) : null}

      <View style={{ gap: px(3), minWidth: 0 }}>
        <EText look={look} size={look.width >= 1060 ? 24.8 : 22.72} line={look.width >= 1060 ? 30.25 : 27.72} face="serif" color={palette.ink} title>
          Tu ganancia
        </EText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: px(18), rowGap: px(4), alignItems: 'flex-end' }}>
          <View style={{ minWidth: 0 }}>
            <EText look={look} size={12.8} line={18} color={palette.muted}>
              Te cuesta
            </EText>
            <EText testID="editor-cost" look={look} size={20} line={24.4} face="serif" color={palette.ink}>
              {mxn117(opt.cost)}
            </EText>
          </View>
          <View style={{ minWidth: 0 }}>
            <EText look={look} size={12.8} line={18} face="semi" color={gainColor}>
              {losing ? 'Pierdes' : 'Ganas'}
            </EText>
            <EText look={look} size={20} line={24.4} face="serif" color={gainColor}>
              {mxn117(Math.abs(gain))}
            </EText>
          </View>
        </View>
      </View>

      <View style={{ gap: px(2) }}>
        <EText look={look} size={13.68} line={19.2} face="semi" color={palette.ink}>
          Margen sobre el costo <EText look={look} size={13.68} line={19.2} face="serif" color={palette.muted}>· toca una etiqueta</EText>
        </EText>
      </View>

      <View
        testID="editor-refs"
        style={{
          flexDirection: stackRefs ? 'column' : 'row',
          flexWrap: stackRefs ? 'nowrap' : 'wrap',
          alignItems: 'stretch',
          gap: px(8),
          minWidth: 0,
          paddingTop: px(6),
          borderTopWidth: 1,
          borderTopColor: palette.hairline,
        }}
      >
        {opt.refs.map((ref, index) => {
          const selected = opt.selected === ref.id;
          const rotate = selected ? '0deg' : index % 3 === 0 ? '1.6deg' : index % 3 === 1 ? '-1.8deg' : '2.2deg';
          return (
            <EButton
              key={ref.id}
              look={look}
              label={`${ref.label} sobre el costo, precio ${mxn117(ref.cents)}`}
              id={`editor-rule-${index}`}
              selected={selected}
              onPress={() => emit('rule', ref.id)}
              style={{
                flexGrow: stackRefs ? 0 : 1,
                flexBasis: stackRefs ? undefined : px(78),
                minWidth: 0,
                minHeight: px(70),
                paddingHorizontal: px(6),
                paddingVertical: px(8),
                borderWidth: 1,
                borderColor: selected ? (look.night ? '#efc17b' : '#895d22') : palette.hairline,
                borderRadius: 4,
                backgroundColor: selected
                  ? look.night
                    ? '#5d4a31'
                    : '#fbf1dc'
                  : look.night
                    ? '#4d3d29'
                    : '#f0dcb8',
                transform: [{ rotate }],
                boxShadow: '0 1px 1px rgba(60,40,20,.22), 0 5px 6px rgba(60,40,20,.14)',
              }}
            >
              <View style={{ alignItems: 'center', gap: 2, minWidth: 0 }}>
                <EText look={look} size={15.36} line={20} face="serif" color={selected ? (look.night ? '#f3e4c7' : '#2a1c0c') : look.night ? '#f3e4c7' : '#3a2814'} style={{ textAlign: 'center' }}>
                  {ref.label}
                </EText>
                <EText look={look} size={12.8} line={16} face="semi" color={look.night ? '#d8c3a0' : '#6b5236'} style={{ textAlign: 'center' }}>
                  {mxn117(ref.cents)}
                </EText>
              </View>
            </EButton>
          );
        })}
      </View>

      {opt.difference.length > 0 ? (
        <EText look={look} size={13.68} line={20} color={palette.muted} style={{ minWidth: 0 }}>
          {opt.difference}
        </EText>
      ) : null}

      {opt.manual ? (
        <View style={{ gap: 4 }}>
          <EText look={look} size={13.68} line={20} face="serif" color={palette.muted}>
            Precio escrito a mano: no cambia con la receta.
          </EText>
          <EButton
            look={look}
            label={`Usar ${opt.refs[0]?.label ?? 'precio automático'}`}
            id="editor-auto"
            onPress={() => emit('auto')}
            style={{ alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 4 }}
          >
            <EText look={look} size={14.72} line={20} face="semi" color={palette.ink} style={{ textDecorationLine: 'underline' }}>
              Usar {opt.refs[0]?.label ?? 'precio automático'}
            </EText>
          </EButton>
        </View>
      ) : null}

      <EDetail
        look={look}
        label="Descuento"
        id="editor-adjust"
        initial={opt.reason.length > 0 || draft.discounted === true}
      >
        <View style={{ gap: 10, minWidth: 0 }}>
          <EField
            look={look}
            label="Motivo del ajuste (opcional)"
            id="editor-reason"
            value={opt.reason}
            change={(value) => emit('reason', null, value)}
          />
          <EButton
            look={look}
            label="Aplicar descuento"
            id="editor-discount"
            onPress={() => emit('discount')}
            style={{ alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 4 }}
          >
            <EText look={look} size={14.72} line={20} face="semi" color={palette.ink} style={{ textDecorationLine: 'underline' }}>
              Aplicar descuento
            </EText>
          </EButton>
          {(draft.promos ?? []).map((promo, index) => (
            <EButton
              key={promo.id}
              look={look}
              label={promo.name + ' · Aplicar ' + promo.pct + ' %'}
              id={`editor-promo-${index}`}
              onPress={() => emit('promo', promo.id)}
              style={{ alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 4 }}
            >
              <EText look={look} size={14.72} line={20} face="semi" color={palette.ink} style={{ textDecorationLine: 'underline' }}>
                {promo.name + ' · Aplicar ' + promo.pct + ' %'}
              </EText>
            </EButton>
          ))}
        </View>
      </EDetail>
    </View>
  );
}
