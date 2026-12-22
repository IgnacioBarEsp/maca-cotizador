import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

type EntryField117Props = {
  id: string;
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  placeholder?: string;
  email?: boolean;
  secret?: boolean;
  revealed?: boolean;
  night: boolean;
  scale: number;
  fontsReady: boolean;
  onSubmit?: () => void;
  invalid?: boolean;
  editable?: boolean;
  purpose?: 'name' | 'email' | 'current-password' | 'new-password';
};

type WebAriaProps = {
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

type WebOutlineStyle = {
  outlineStyle: 'solid';
  outlineWidth: number;
  outlineColor: string;
  outlineOffset: number;
};

const SYSTEM_FONT =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export function EntryField117({
  id,
  label,
  value,
  onChangeText,
  maxLength,
  purpose,
  placeholder,
  email = false,
  secret = false,
  revealed = false,
  night,
  scale,
  fontsReady,
  onSubmit,
  invalid = false,
  editable = true,
}: EntryField117Props) {
  const { fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (invalid && editable) {
      inputRef.current?.focus();
    }
  }, [invalid, editable]);

  const textColor = night ? '#f2e6d2' : '#183551';
  const backgroundColor = 'transparent';
  const borderColor = invalid
    ? night
      ? '#ffb7ab'
      : '#972e31'
    : night
      ? '#90a2aa'
      : '#7d8a96';
  const placeholderColor = night ? '#b8c6c9' : '#516173';

  const labelFont = fontsReady
    ? 'Jakarta600'
    : Platform.OS === 'web'
      ? SYSTEM_FONT
      : undefined;
  const inputFont = fontsReady
    ? 'Jakarta400'
    : Platform.OS === 'web'
      ? SYSTEM_FONT
      : undefined;

  const labelStyle: TextStyle = {
    color: textColor,
    fontFamily: labelFont,
    fontWeight: fontsReady ? undefined : '600',
    fontSize: 14.4 * scale,
    lineHeight: 21.6 * scale,
  };

  const inputStyle: TextStyle = {
    color: textColor,
    backgroundColor,
    borderColor,
    fontFamily: inputFont,
    fontWeight: fontsReady ? undefined : '400',
    fontSize: 16 * scale,
    lineHeight: 24 * scale,
    height: Math.max(50, 26 + 24 * scale * (Platform.OS === 'web' ? 1 : fontScale)),
  };

  const webOutline: (TextStyle & WebOutlineStyle) | undefined =
    Platform.OS === 'web' && focused
      ? {
          outlineStyle: 'solid',
          outlineWidth: 2,
          outlineColor: night ? '#efc17b' : '#95652a',
          outlineOffset: 2,
        }
      : undefined;

  const showHint = (Platform.OS === 'web' ? scale : scale * fontScale) >= 1.5 && Boolean(placeholder);
  const describedBy = [
    ...(showHint ? [`${id}-hint`] : []),
    ...(invalid ? ['entry-error'] : []),
  ].join(' ');
  const webAria: WebAriaProps =
    Platform.OS === 'web' && (invalid || showHint)
      ? {
          ...(invalid ? { 'aria-invalid': true } : {}),
          'aria-describedby': describedBy,
        }
      : {};

  const secure = secret && !revealed;

  return (
    <View style={styles.field}>
      <Text style={labelStyle}>{label}</Text>
      {showHint ? (
        <Text
          nativeID={`${id}-hint`}
          testID={`${id}-hint`}
          style={[
            {
              color: placeholderColor,
              flexShrink: 1,
              maxWidth: '100%',
              fontFamily: inputFont,
              fontSize: 16 * scale,
              lineHeight: 24 * scale,
            },
            Platform.OS === 'web'
              ? ({ overflowWrap: 'anywhere' } as TextStyle)
              : null,
          ]}
        >
          {placeholder}
        </Text>
      ) : null}
      <TextInput
        ref={inputRef}
        {...(webAria as unknown as TextInputProps)}
        testID={id}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        placeholder={showHint ? undefined : placeholder}
        accessibilityHint={showHint ? placeholder : undefined}
        placeholderTextColor={placeholderColor}
        editable={editable}
        secureTextEntry={secure}
        keyboardType={email ? 'email-address' : 'default'}
        autoCapitalize={email || secret ? 'none' : 'words'}
        autoCorrect={false}
        autoComplete={purpose ?? 'off'}
        textContentType={
          purpose === 'name'
            ? 'name'
            : purpose === 'email'
              ? 'emailAddress'
              : purpose === 'new-password'
                ? 'newPassword'
                : purpose === 'current-password'
                  ? 'password'
                  : 'none'
        }
        importantForAutofill={purpose === undefined ? 'no' : 'yes'}
        spellCheck={false}
        allowFontScaling
        enterKeyHint={onSubmit ? 'done' : undefined}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, inputStyle, webOutline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    width: '100%',
    gap: 6,
  },
  input: {
    width: '100%',
    paddingHorizontal: 2,
    paddingVertical: 10,
    borderWidth: 0,
    borderBottomWidth: 1.5,
    borderRadius: 0,
  },
});
