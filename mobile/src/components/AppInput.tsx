import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts, radius, spacing, typography, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

interface Props extends TextInputProps {
  label?: string;
  icon?: IconName;
  error?: string;
  secureToggle?: boolean;
  right?: React.ReactNode;
}

/** TextInput instance interface that exposes the methods we need */
export interface TextInputInstance {
  focus(): void;
  blur(): void;
  clear(): void;
  isFocused(): boolean;
}

export const AppInput = forwardRef<TextInputInstance, Props>(function AppInput(
  { label, icon, error, secureToggle, right, style, onFocus, onBlur, multiline, ...rest },
  ref,
) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureToggle);
  const borderColor = error ? c.danger : focused ? c.accent : c.border;
  const inputRef = useRef<TextInput>(null);

  // Expose the TextInput methods through useImperativeHandle
  useImperativeHandle(ref, () => ({
    focus: () => {
      if (inputRef.current && typeof (inputRef.current as unknown as { focus: () => void }).focus === 'function') {
        (inputRef.current as unknown as { focus: () => void }).focus();
      }
    },
    blur: () => {
      if (inputRef.current && typeof (inputRef.current as unknown as { blur: () => void }).blur === 'function') {
        (inputRef.current as unknown as { blur: () => void }).blur();
      }
    },
    clear: () => {
      if (inputRef.current && typeof (inputRef.current as unknown as { clear: () => void }).clear === 'function') {
        (inputRef.current as unknown as { clear: () => void }).clear();
      }
    },
    isFocused: () => {
      if (inputRef.current && typeof (inputRef.current as unknown as { isFocused: () => boolean }).isFocused === 'function') {
        return (inputRef.current as unknown as { isFocused: () => boolean }).isFocused();
      }
      return false;
    },
  }));

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={[typography.smallBold, { color: c.textSecondary, marginBottom: 6 }]}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          { backgroundColor: c.inputBackground, borderColor, minHeight: multiline ? 110 : 54 },
          multiline && { alignItems: 'flex-start', paddingTop: 12 },
        ]}
      >
        {icon ? <Ionicons name={icon} size={20} color={focused ? c.accent : c.textSecondary} style={{ marginRight: 10 }} /> : null}
        <TextInput
          ref={inputRef as never}
          placeholderTextColor={c.textSecondary}
          secureTextEntry={hidden}
          multiline={multiline}
          accessibilityLabel={label ?? rest.placeholder}
          style={[styles.input, { color: c.text }, multiline && { textAlignVertical: 'top', minHeight: 90 }, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {secureToggle ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Afficher le mot de passe' : 'Masquer le mot de passe'}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color={c.textSecondary} />
          </Pressable>
        ) : null}
        {right}
      </View>
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={c.danger} />
          <Text style={[typography.small, { color: c.danger, marginLeft: 4, flex: 1 }]}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.2,
    paddingHorizontal: spacing.lg,
  },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 15, paddingVertical: 12 },
  errorRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
});
