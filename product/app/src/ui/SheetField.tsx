import { useState, type Ref } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import { editableInputLine, scalableSize } from './kit';
import { webWriteStyle } from './OrderKit';
import { color, space, textInputTarget, type } from './theme';

/** A field of a short sheet of the old kit: its name over the line it is written on, at least 48 px tall. */
export function SheetField({ label, inputRef, textStyle, ...props }: Omit<TextInputProps, 'style' | 'onFocus' | 'onBlur'> & {
  label: string; inputRef: Ref<TextInput>; textStyle: TextStyle;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Text style={styles.small}>{label}</Text>
      <TextInput {...props} ref={inputRef} accessibilityLabel={label} autoCorrect={false} underlineColorAndroid="transparent"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={[textStyle, editableInputLine, styles.input, focused && styles.inputFocused, Platform.OS === 'web' && webWriteStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  small: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  input: { ...textInputTarget, paddingHorizontal: 0, paddingTop: space.xs, paddingBottom: space.xs + 1 },
  inputFocused: { borderBottomWidth: 2, borderBottomColor: color.ink, paddingBottom: space.xs },
});
