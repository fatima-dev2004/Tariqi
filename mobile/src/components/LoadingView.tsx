import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LogoMark } from './Logo';
import { spacing, typography, useTheme } from '../theme';

/** Indicateur de chargement élégant : logo pulsant + anneau. */
export function LoadingView({ message = 'Chargement…', compact = false }: { message?: string; compact?: boolean }) {
  const c = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] });
  const ring = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });
  return (
    <View style={[styles.wrap, compact && { flex: 0, paddingVertical: spacing.xl }]} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[styles.ring, { borderColor: c.accent, opacity: ring, transform: [{ scale: Animated.add(scale, 0.35) }] }]}
        />
        <Animated.View style={{ transform: [{ scale }] }}>
          <LogoMark size={compact ? 36 : 52} />
        </Animated.View>
      </View>
      <Text style={[typography.small, { color: c.textSecondary, marginTop: spacing.lg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: 2 },
});
