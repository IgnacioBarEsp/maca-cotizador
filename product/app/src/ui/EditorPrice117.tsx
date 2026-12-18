import { useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { mxn117 } from './budgetPanel117';
import { EButton, EDetail, EField, EText, ui117 } from './EditorControls117';
import type { EditorProps117 } from './editor117';
import { safeHomePhoto117 } from './quoteHome117';

export function EditorPrice117(props: EditorProps117) {
  const { draft, opt, look, emit } = props;
  const ui = ui117(look);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const photo = safeHomePhoto117(opt.photo ?? undefined);
  const showPhoto = photo != null && photo.length > 0 && failedPhoto !== photo;
  const stackRefs = look.width < 332 || look.scale > 1.3;
  const titleSize = look.width >= 1060 ? 24.8 : 22.72;
  const titleLine = look.width >= 1060 ? 30.25 : 27.72;
  const meta = [opt.size, opt.attached ? 'Foto adjunta' : '']
    .filter((part) => part.length > 0)
    .join(' · ');

  return (
    <View
      testID="editor-price-panel"
      style={{ gap: look.width >= 851 ? 13 : 12, minWidth: 0 }}
    >
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minWidth: 0 }}>
        <View
          style={{
            width: 58,
            height: 72.5,
            flexShrink: 0,
            borderTopLeftRadius: 29,
            borderTopRightRadius: 29,
            borderBottomLeftRadius: 5,
            borderBottomRightRadius: 5,
            backgroundColor: '#efe5d8',
            overflow: 'hidden',
            boxShadow: `0 0 0 2px ${ui.border}, 0 2px 6px rgba(0, 0, 0, 0.08)`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {showPhoto && photo ? (
            <Image
              source={{ uri: photo }}
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
              onError={() => setFailedPhoto(photo)}
            />
          ) : (
            <Svg
              width={24}
              height={25}
              viewBox="0 0 52 54"
              fill="none"
              stroke={ui.accent}
              strokeWidth={1.5}
            >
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
        <View style={{ flex: 1, minWidth: 0 }}>
          <EText
            look={look}
            size={titleSize}
            line={titleLine}
            face="serif"
            color={ui.ink}
            title
          >
            {opt.name || 'Ramo a medida'}
          </EText>
          {meta.length > 0 ? (
            <EText look={look} size={13.68} line={20.25} color={ui.muted}>
              {meta}
            </EText>
          ) : null}
        </View>
      </View>

      <EDetail
        look={look}
        label={draft.job || 'Nombre del encargo'}
        id="editor-job-toggle"
      >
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
            gap: 12,
            paddingHorizontal: 2,
            borderBottomWidth: 1,
            borderBottomColor: ui.border,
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
                style={{
                  minHeight: 48,
                  height: 48,
                  paddingHorizontal: 0,
                  paddingVertical: 0,
                  borderWidth: 0,
                  borderRadius: 0,
                  backgroundColor: 'transparent',
                }}
              >
                <EText
                  look={look}
                  size={14.56}
                  line={19.66}
                  face={selected ? 'semi' : 'body'}
                  color={ui.ink}
                >
                  {size.label}
                </EText>
                {selected ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: -1,
                      height: 3,
                      backgroundColor: ui.ink,
                    }}
                  />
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

      <View
        testID="editor-cost"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          minWidth: 0,
        }}
      >
        <EText look={look} size={15.36} line={23.04} color={ui.ink}>
          Costo del ramo
        </EText>
        <EText
          look={look}
          size={15.36}
          line={23.04}
          face="semi"
          color={ui.ink}
        >
          {mxn117(opt.cost)}
        </EText>
      </View>

      <View
        testID="editor-refs"
        style={{
          flexDirection: stackRefs ? 'column' : 'row',
          gap: look.width >= 851 && look.width <= 911 ? 12 : 7,
          minWidth: 0,
        }}
      >
        {opt.refs.map((ref, index) => {
          const selected = opt.selected === ref.id;
          return (
            <EButton
              key={ref.id}
              look={look}
              label={`${ref.label} ${mxn117(ref.cents)}`}
              id={`editor-rule-${index}`}
              selected={selected}
              onPress={() => emit('rule', ref.id)}
              style={{
                ...(stackRefs ? {} : { flex: 1 }),
                minWidth: 0,
                minHeight: stackRefs ? (look.width <= 320 && look.scale <= 1 ? 48 : 54) : 60.52,
                padding: stackRefs ? (look.width <= 320 && look.scale <= 1 ? 12 : 13) : 8,
                borderWidth: 1,
                borderRadius: 4,
                borderColor: selected ? ui.accent : ui.edge,
                backgroundColor: selected ? ui.active : ui.paper,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: '100%',
                  flexDirection: stackRefs ? 'row' : 'column',
                  flexWrap: look.scale > 1.3 ? 'wrap' : 'nowrap',
                  alignItems: 'center',
                  justifyContent: stackRefs ? 'space-between' : 'center',
                  gap: stackRefs ? 8 : 4,
                  minWidth: 0,
                }}
              >
                <EText
                  look={look}
                  size={13.12}
                  line={17.71}
                  color={ui.ink}
                  style={{ flexShrink: 1 }}
                >
                  {ref.label}
                </EText>
                <EText
                  look={look}
                  size={16}
                  line={20.8}
                  face="serif"
                  color={ui.ink}
                  style={{ flexShrink: 0 }}
                >
                  {mxn117(ref.cents)}
                </EText>
              </View>
              {selected ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 3,
                    backgroundColor: ui.accent,
                  }}
                />
              ) : null}
            </EButton>
          );
        })}
      </View>

      <EField
        look={look}
        label="Precio final · MXN"
        id="editor-price"
        value={opt.price}
        change={(value) => emit('price', null, value)}
        numeric
        big
      />

      <EText look={look} size={15.36} line={23.04} color={ui.muted}>
        {opt.manual
          ? 'Precio fijo al cambiar la receta.'
          : 'Se ajusta al cambiar la receta.'}
      </EText>

      {opt.manual ? (
        <EButton
          look={look}
          label="Volver al precio automático"
          id="editor-auto"
          onPress={() => emit('auto')}
          style={{ alignSelf: 'flex-start' }}
        >
          <EText
            look={look}
            size={15.36}
            line={23.04}
            face="semi"
            color={ui.link}
          >
            Volver al precio automático
          </EText>
        </EButton>
      ) : null}

      {opt.difference.length > 0 ? (
        <EText
          look={look}
          size={15.36}
          line={23.04}
          color={ui.muted}
          style={{ minWidth: 0 }}
        >
          {opt.difference}
        </EText>
      ) : null}

      <EDetail
        look={look}
        label="Ajustes y descuentos"
        id="editor-adjust"
        initial={opt.reason.length > 0 || draft.discounted === true}
      >
        <View style={{ gap: 12, minWidth: 0 }}>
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
            style={{ alignSelf: 'flex-start' }}
          >
            <EText
              look={look}
              size={15.36}
              line={23.04}
              face="semi"
              color={ui.link}
            >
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
              style={{ alignSelf: 'flex-start' }}
            >
              <EText
                look={look}
                size={15.36}
                line={23.04}
                face="semi"
                color={ui.link}
              >
                {promo.name + ' · Aplicar ' + promo.pct + ' %'}
              </EText>
            </EButton>
          ))}
        </View>
      </EDetail>
    </View>
  );
}
