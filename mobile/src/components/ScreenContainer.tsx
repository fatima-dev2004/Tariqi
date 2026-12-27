import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { GradientBackground } from './GradientBackground';
import { spacing, useTheme } from '../theme';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: ViewStyle;
  keyboard?: boolean;
}

/** Conteneur d'écran : fond dégradé, zones sûres, défilement et clavier. */
export function ScreenContainer({
  children,
  scroll = false,
  padded = true,
  edges = ['top'],
  refreshing,
  onRefresh,
  contentStyle,
  keyboard = false,
}: Props) {
  const c = useTheme();
  const pad = padded ? { paddingHorizontal: spacing.xl } : null;
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[pad, { paddingBottom: 132 }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.accent} colors={[c.primary]} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, pad, contentStyle]}>{children}</View>
  );
  return (
    <GradientBackground>
      <StatusBar style={c.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView style={styles.fill} edges={edges}>
        {keyboard ? (
          <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {body}
          </KeyboardAvoidingView>
        ) : (
          body
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
