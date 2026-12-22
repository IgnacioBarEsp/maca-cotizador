import { useState } from 'react';
import type { ReactNode } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { HomeLook117 } from './quoteHome117';

type Palette117 = {
  ink: string;
  muted: string;
  link: string;
  accent: string;
  border: string;
  paper: string;
  input: string;
  edge: string;
  green: string;
  active: string;
};

const DAY117: Palette117 = {
  ink: '#183551',
  muted: '#516173',
  link: '#204766',
  accent: '#784912',
  border: '#dcd6c9',
  paper: '#fffcf6',
  input: 'rgba(255,254,249,0.6)',
  edge: '#75828d',
  green: '#286048',
  active: '#f6ead2',
};

const NIGHT117: Palette117 = {
  ink: '#f2e6d2',
  muted: '#c1cfce',
  link: '#c9dfec',
  accent: '#efc17b',
  border: '#556976',
  paper: '#1c2c38',
  input: '#1c2c38',
  edge: '#90a2aa',
  green: '#a9d8b7',
  active: '#39454b',
};

export type Ui117 = {
  ink: string;
  muted: string;
  link: string;
  accent: string;
  border: string;
  paper: string;
  input: string;
  edge: string;
  green: string;
  active: string;
  sz: (n: number) => number;
  body: string | undefined;
  semi: string | undefined;
  serif: string | undefined;
  allow: boolean;
  compact: boolean;
};

export function ui117(look: HomeLook117): Ui117 {
  const p = look.night ? NIGHT117 : DAY117;
  const web = Platform.OS === 'web';
  return {
    ink: p.ink,
    muted: p.muted,
    link: p.link,
    accent: p.accent,
    border: p.border,
    paper: p.paper,
    input: p.input,
    edge: p.edge,
    green: p.green,
    active: p.active,
    sz: (n: number) => (web ? n * look.scale : n),
    body: look.fonts ? 'Jakarta400' : undefined,
    semi: look.fonts ? 'Jakarta600' : undefined,
    serif: look.fonts ? 'Caslon400' : undefined,
    allow: !web,
    compact: look.width / look.scale < 300,
  };
}

function focusRing117(look: HomeLook117, c: Ui117, focused: boolean) {
  if (!focused || Platform.OS !== 'web') return null;
  const outline: 'solid' = 'solid';
  const color = look.night ? c.accent : '#855814';
  return {
    outlineStyle: outline,
    outlineWidth: c.sz(look.night ? 3 : 2),
    outlineColor: color,
    borderColor: color,
  };
}

export type Face117 = 'body' | 'semi' | 'serif';

export type ETextProps117 = {
  look: HomeLook117;
  size?: number;
  line?: number;
  face?: Face117;
  color?: string;
  style?: StyleProp<TextStyle>;
  title?: boolean;
  testID?: string;
  children: ReactNode;
};

export function EText({
  look,
  size = 16,
  line = 23.2,
  face,
  color,
  style,
  title = false,
  testID,
  children,
}: ETextProps117) {
  const c = ui117(look);
  const actualFace: Face117 = face ?? (title ? 'semi' : 'body');
  const family = actualFace === 'serif' ? c.serif : actualFace === 'semi' ? c.semi : c.body;
  const familyStyle = family === undefined ? null : { fontFamily: family };
  return (
    <Text
      testID={testID}
      accessibilityRole={title ? 'header' : undefined}
      style={[
        {
          color: color ?? c.ink,
          fontSize: c.sz(size),
          lineHeight: c.sz(line),
          flexShrink: 1,
        },
        familyStyle,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export type EButtonProps117 = {
  look: HomeLook117;
  label: string;
  id: string;
  onPress: () => void;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

function buttonBase117(c: Ui117): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: c.sz(6),
    minWidth: c.sz(48),
    minHeight: c.sz(48),
    maxWidth: '100%',
    flexShrink: 1,
    borderRadius: c.sz(5),
  };
}

export function EButton({
  look,
  label,
  id,
  onPress,
  selected,
  style,
  children,
}: EButtonProps117) {
  const c = ui117(look);
  const [focused, setFocused] = useState(false);
  const ring = focusRing117(look, c, focused);

  const webProps =
    Platform.OS === 'web'
      ? selected === undefined
        ? {
            accessible: true,
            onFocus: () => setFocused(true),
            onBlur: () => setFocused(false),
          }
        : {
            accessible: true,
            onFocus: () => setFocused(true),
            onBlur: () => setFocused(false),
            'aria-pressed': selected,
          }
      : null;

  const nativeState =
    Platform.OS !== 'web' && selected !== undefined ? { selected } : undefined;
  const selectedStyle = selected === true ? { backgroundColor: c.active } : null;

  return (
    <Pressable
      {...(webProps ?? {})}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={nativeState}
      testID={id}
      onPress={onPress}
      style={[buttonBase117(c), selectedStyle, ring, style]}
    >
      {children}
    </Pressable>
  );
}

export type EFieldProps117 = {
  look: HomeLook117;
  label: string;
  id: string;
  value: string;
  change: (value: string) => void;
  placeholder?: string;
  area?: boolean;
  numeric?: boolean;
  big?: boolean;
};

export function EField({
  look,
  label,
  id,
  value,
  change,
  placeholder,
  area = false,
  numeric = false,
  big = false,
}: EFieldProps117) {
  const c = ui117(look);
  const [focused, setFocused] = useState(false);
  const ring = focusRing117(look, c, focused);
  const family = big ? c.serif : c.body;
  const familyStyle = family === undefined ? null : { fontFamily: family };
  const textSize = big ? 27.2 : 16;
  const textLine = big ? 32.64 : 23.2;
  const minHeight = area ? Math.max(70, big ? 58 : 48) : big ? 58 : 48;
  const vertical: 'top' | 'auto' = area ? 'top' : 'auto';
  const keyboard: 'decimal-pad' | 'default' = numeric ? 'decimal-pad' : 'default';

  return (
    <View style={{ alignSelf: 'stretch', gap: c.sz(6) }}>
      <EText look={look} size={14.4} line={21.6} face="semi" color={c.ink}>
        {label}
      </EText>
      <TextInput
        accessibilityLabel={label}
        testID={id}
        value={value}
        onChangeText={change}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        multiline={area}
        keyboardType={keyboard}
        textAlignVertical={vertical}
        selectionColor={c.accent}
        underlineColorAndroid="transparent"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          {
            width: '100%',
            alignSelf: 'stretch',
            color: c.ink,
            backgroundColor: c.input,
            borderRadius: c.sz(5),
            borderWidth: c.sz(1),
            borderColor: c.edge,
            borderBottomColor: big && !look.night ? '#ad631d' : c.edge,
            paddingHorizontal: c.sz(12),
            paddingVertical: c.sz(11),
            minHeight: c.sz(minHeight),
            fontSize: c.sz(textSize),
            lineHeight: c.sz(textLine),
          },
          familyStyle,
          ring,
        ]}
      />
    </View>
  );
}

export type EDetailProps117 = {
  look: HomeLook117;
  label: string;
  id: string;
  initial?: boolean;
  children: ReactNode;
};

function detailBase117(c: Ui117): ViewStyle {
  return {
    minHeight: c.sz(49),
    borderTopWidth: c.sz(1),
    borderColor: c.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: c.sz(6),
    paddingVertical: c.sz(12),
  };
}

export function EDetail({
  look,
  label,
  id,
  initial = false,
  children,
}: EDetailProps117) {
  const c = ui117(look);
  const [open, setOpen] = useState(initial);
  const [focused, setFocused] = useState(false);
  const ring = focusRing117(look, c, focused);

  const webProps =
    Platform.OS === 'web'
      ? {
          accessible: true,
          onFocus: () => setFocused(true),
          onBlur: () => setFocused(false),
        }
      : null;

  return (
    <View style={{ alignSelf: 'stretch' }}>
      <Pressable
        {...(webProps ?? {})}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        testID={id}
        onPress={() => setOpen((prev) => !prev)}
        style={[detailBase117(c), ring]}
      >
        <EText look={look} size={12} line={23.04} face="semi" color={c.ink}>
          {open ? '▼' : '▶'}
        </EText>
        <EText
          look={look}
          size={15.36}
          line={23.04}
          face="semi"
          color={c.ink}
          style={{ flexShrink: 1 }}
        >
          {label}
        </EText>
      </Pressable>
      {open ? (
        <View style={{ paddingTop: c.sz(6), paddingBottom: c.sz(12) }}>{children}</View>
      ) : null}
    </View>
  );
}
