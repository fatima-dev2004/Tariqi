import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { fonts, neonGlow, radius, shadow, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  size?: 'md' | 'lg';
  accessibilityHint?: string;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  size = 'lg',
  accessibilityHint,
}: Props) {
  const c = useTheme();
  const inactive = disabled || loading;
  const height = size === 'lg' ? 56 : 46;
  const textColor =
    variant === 'primary' || variant === 'danger' ? c.textOnPrimary : variant === 'secondary' ? c.primary : c.text;

  const content = (
    <View style={[styles.inner, { height }]}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={20} color={textColor} style={{ marginRight: 8 }} />}
          <Text style={[styles.text, { color: textColor, fontSize: size === 'lg' ? 17 : 15 }]}>{title}</Text>
        </>
      )}
    </View>
  );

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        { borderRadius: radius.lg, opacity: inactive ? 0.55 : pressed ? 0.88 : 1 },
        variant === 'primary' && neonGlow.pink,
        variant === 'secondary' && { borderWidth: 1.5, borderColor: c.primary, backgroundColor: 'transparent' },
        variant === 'ghost' && { backgroundColor: c.inputBackground },
        variant === 'danger' && { backgroundColor: c.danger },
        pressed && { transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={c.buttonGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.lg }}>
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  text: { fontFamily: fonts.bold },
});
