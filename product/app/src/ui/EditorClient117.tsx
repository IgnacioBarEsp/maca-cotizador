import { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  View,
  type ImageSourcePropType,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { EButton, EField, EText, ui117 } from "./EditorControls117";
import { paperTone118 } from "./EditorPaper118";
import type { EditorProps117 } from "./editor117";
import { safeHomePhoto117, type HomeLook117 } from "./quoteHome117";

type IconProps117 = {
  color: string;
};

function HistoryIcon117({ color }: IconProps117) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth={1.6} />
      <Path
        d="M12 7.8V12l2.8 1.7"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function UserIcon117({ color }: IconProps117) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="3.2" stroke={color} strokeWidth={1.6} />
      <Path
        d="M5.5 19c.8-3 3.1-4.5 6.5-4.5s5.7 1.5 6.5 4.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ChevronDownIcon117({ color }: IconProps117) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9l6 6 6-6"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PlusIcon117({ color }: IconProps117) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5v14M5 12h14"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CameraIcon117({ color }: IconProps117) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5h3l1.4-2h7.2l1.4 2h3v10H4z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="13.5" r="3.1" stroke={color} strokeWidth={1.6} />
    </Svg>
  );
}

function LinkText117({
  look,
  color,
  children,
}: {
  look: HomeLook117;
  color: string;
  children: string;
}) {
  return (
    <EText
      look={look}
      size={14.72}
      line={19.13}
      face="semi"
      color={color}
      style={{ textDecorationLine: "underline", flexShrink: 1 }}
    >
      {children}
    </EText>
  );
}

export function EditorClient117({
  draft,
  opt,
  look,
  emit,
}: EditorProps117) {
  const ui = ui117(look);
  const [channelOpen, setChannelOpen] = useState(false);
  const channelButtonRef = useRef<View>(null);
  const panelGap = look.width >= 851 ? 13 : 12;
  const hasClient =
    draft.clientName !== null && draft.clientName.trim().length > 0;
  const clientLabel = hasClient ? draft.clientName ?? "" : "";
  const hasChannel = draft.channel.trim().length > 0;
  const channelText = hasChannel ? draft.channel : "Elige un canal";

  return (
    <View
      testID="editor-client-panel"
      style={{ minWidth: 0, gap: panelGap }}
    >
      {hasClient ? (
        <View style={{ minWidth: 0, gap: 6 }}>
          <EText
            look={look}
            size={15.36}
            line={23.04}
            face="semi"
            color={ui.ink}
            style={{ flexShrink: 1 }}
          >
            {clientLabel}
          </EText>
          <View
            style={{
              minWidth: 0,
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            <EButton
              look={look}
              label="Ver historial"
              id="editor-history"
              onPress={() => emit("history")}
              style={{ minHeight: 56 }}
            >
              <HistoryIcon117 color={ui.link} />
              <LinkText117 look={look} color={ui.link}>
                Ver historial
              </LinkText117>
            </EButton>
            <EButton
              look={look}
              label="Cambiar cliente"
              id="editor-client"
              onPress={() => emit("client")}
              style={{ minHeight: 56 }}
            >
              <UserIcon117 color={ui.link} />
              <LinkText117 look={look} color={ui.link}>
                Cambiar cliente
              </LinkText117>
            </EButton>
          </View>
        </View>
      ) : (
        <EButton
          look={look}
          label="Añadir cliente"
          id="editor-client"
          onPress={() => emit("client")}
          style={{ minHeight: 56, alignSelf: "center" }}
        >
          <UserIcon117 color={ui.link} />
          <LinkText117 look={look} color={ui.link}>
            Añadir cliente
          </LinkText117>
        </EButton>
      )}

      <View style={{ minWidth: 0, gap: 6 }}>
        <EText
          look={look}
          size={14.4}
          line={21.6}
          face="semi"
          color={ui.ink}
        >
          Canal
        </EText>
        <Pressable
          ref={channelButtonRef}
          testID="editor-channel"
          accessibilityRole="button"
          accessibilityLabel={hasChannel ? `Canal: ${draft.channel}` : "Canal"}
          accessibilityState={{ expanded: channelOpen }}
          aria-expanded={channelOpen}
          onPress={() => setChannelOpen((previous) => !previous)}
          style={({ pressed }) => [
            {
              minWidth: 0,
              minHeight: 48,
              borderWidth: 1,
              borderColor: ui.edge,
              borderRadius: 6,
              backgroundColor: pressed ? ui.active : ui.input,
              paddingHorizontal: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            },
          ]}
        >
          <EText
            look={look}
            size={15.36}
            line={23.04}
            face="body"
            color={hasChannel ? ui.ink : ui.muted}
            style={{ flexShrink: 1 }}
          >
            {channelText}
          </EText>
          <ChevronDownIcon117 color={ui.muted} />
        </Pressable>
        {channelOpen ? (
          <View style={{ minWidth: 0, gap: 6 }}>
            {draft.channels.map((channel, index) => {
              const selected = channel === draft.channel;
              return (
                <EButton
                  key={`${channel}-${index}`}
                  look={look}
                  label={channel}
                  id={`editor-channel-${index}`}
                  selected={selected}
                  onPress={() => {
                    emit("channel", channel);
                    setChannelOpen(false);
                    if (Platform.OS === "web") {
                      requestAnimationFrame(() => {
                        channelButtonRef.current?.focus();
                      });
                    }
                  }}
                >
                  <EText
                    look={look}
                    size={15.36}
                    line={23.04}
                    face={selected ? "semi" : "body"}
                    color={ui.ink}
                    style={{ flexShrink: 1 }}
                  >
                    {channel}
                  </EText>
                </EButton>
              );
            })}
          </View>
        ) : null}
      </View>

      <EField
        look={look}
        label="Descripción para el cliente"
        id="editor-description"
        value={opt.description}
        change={(value) => emit("description", null, value)}
        placeholder="Diseño floral a medida"
        area
      />

      {draft.options.length === 1 ? (
        <EButton
          look={look}
          label="Añadir segunda opción"
          id="editor-compare"
          onPress={() => emit("compare")}
          style={{ minHeight: 56, alignSelf: "center" }}
        >
          <PlusIcon117 color={ui.link} />
          <LinkText117 look={look} color={ui.link}>
            Añadir segunda opción
          </LinkText117>
        </EButton>
      ) : draft.options.length === 2 ? (
        <EButton
          look={look}
          label="Quitar esta opción"
          id="editor-removeOpt"
          onPress={() => emit("removeOpt")}
          style={{ minHeight: 56, alignSelf: "center" }}
        >
          <LinkText117 look={look} color={ui.link}>
            Quitar esta opción
          </LinkText117>
        </EButton>
      ) : null}
    </View>
  );
}

export function EditorPhoto117({
  opt,
  look,
  emit,
}: EditorProps117) {
  const ui = ui117(look);
  const palette = paperTone118(look, "blanca");
  const web = look.scale > 1;
  const px = (value: number): number => (web ? value * look.scale : value);
  const panelGap = px(10);
  const attached = opt.attached;
  const retryPhoto = opt.retryPhoto;
  const safePhoto = attached
    ? safeHomePhoto117(opt.photo ?? undefined)
    : undefined;
  const photoSource: ImageSourcePropType | undefined = safePhoto
    ? typeof safePhoto === "string"
      ? { uri: safePhoto }
      : safePhoto
    : undefined;
  const actionLabel = attached ? "Cambiar foto" : "Adjuntar foto";

  return (
    <View
      testID="editor-photo-panel"
      style={{ minWidth: 0, gap: panelGap }}
    >
      <EText
        look={look}
        size={22.72}
        line={27.72}
        face="serif"
        color={palette.ink}
        title
      >
        Foto del ramo
      </EText>
      <EText
        look={look}
        size={13.44}
        line={19.2}
        face="body"
        color={palette.muted}
        style={{ flexShrink: 1 }}
      >
        La foto adjunta es privada. Puedes incluirla al revisar el mensaje.
      </EText>

      <View style={{ alignItems: "center", paddingVertical: px(2) }}>
        <View
          style={{
            width: "100%",
            maxWidth: px(250),
            padding: px(6),
            paddingBottom: px(20),
            borderRadius: 3,
            borderWidth: 1,
            borderColor: look.night ? "rgba(0,0,0,.25)" : "rgba(60,45,30,.14)",
            backgroundColor: look.night ? "#f4ecdf" : "#fffdf8",
            transform: [{ rotate: "-1.2deg" }],
            boxShadow: "0 1px 1px rgba(60,45,30,.08), 0 10px 18px -12px rgba(60,45,30,.45)",
          }}
        >
          <View
            style={{
              width: "100%",
              aspectRatio: 4 / 5,
              overflow: "hidden",
              borderRadius: 1,
              backgroundColor: "#efe5d8",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {attached && photoSource ? (
              <Image
                testID="editor-photo-preview"
                accessibilityLabel="Foto del ramo adjunta"
                source={photoSource}
                resizeMode="cover"
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <View style={{ alignItems: "center", gap: 6, paddingHorizontal: 12 }}>
                <CameraIcon117 color="#895d22" />
                <EText look={look} size={13.28} line={18} color="#56432b" style={{ textAlign: "center" }}>
                  {attached ? "Foto guardada" : "Sin foto todavía"}
                </EText>
              </View>
            )}
          </View>
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: px(-8),
              left: "29%",
              width: "42%",
              height: px(16),
              transform: [{ rotate: "-3deg" }],
              backgroundColor: look.night ? "rgba(200,190,165,.45)" : "rgba(240,232,210,.86)",
            }}
          />
        </View>
      </View>

      {attached && !photoSource && retryPhoto ? (
        <>
          <EText
            look={look}
            size={13.44}
            line={19.8}
            face="body"
            color={palette.muted}
            style={{ flexShrink: 1 }}
          >
            Foto guardada. No se pudo cargar la vista previa.
          </EText>
          <EButton
            look={look}
            label="Reintentar"
            id="editor-photo-retry"
            onPress={retryPhoto}
            style={{ minHeight: 48, alignSelf: "center" }}
          >
            <LinkText117 look={look} color={ui.link}>
              Reintentar
            </LinkText117>
          </EButton>
        </>
      ) : null}
      {attached ? (
        <EButton
          look={look}
          label="Quitar foto"
          id="editor-noPhoto"
          onPress={() => emit("noPhoto")}
          style={{ minHeight: 48, alignSelf: "center" }}
        >
          <LinkText117 look={look} color={ui.link}>
            Quitar foto
          </LinkText117>
        </EButton>
      ) : null}

      <EButton
        look={look}
        label={actionLabel}
        id="editor-photo"
        onPress={() => emit("photo")}
        style={{ minHeight: 48, alignSelf: "center" }}
      >
        <CameraIcon117 color={ui.link} />
        <EText
          look={look}
          size={14.72}
          line={19.13}
          face="semi"
          color={ui.link}
          style={{ flexShrink: 1, textDecorationLine: "underline" }}
        >
          {actionLabel}
        </EText>
      </EButton>
    </View>
  );
}
