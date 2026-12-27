import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { LogoMark } from '../components/Logo';
import { SmartRoadIllustration } from '../components/Illustrations';
import { cyberpunkPalette, fonts } from '../theme';

/** Écran 1 — Splash : logo, nom, illustration de route intelligente, chargement de session. */
export function SplashScreen() {
  const appear = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(appear, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 1200, delay: 200, easing: Easing.out(Easing.exp), useNativeDriver: true }),
    ]).start();
  }, [appear, rise]);

  return (
    <View style={styles.fill} accessibilityLabel="TARIQI Smart City Mobility, chargement de la session">
      <StatusBar style="light" />
      <LinearGradient colors={[cyberpunkPalette.deepPurple, cyberpunkPalette.darkPurple, '#24113E']} style={StyleSheet.absoluteFill} />
      <Animated.View
        style={[
          styles.center,
          { opacity: appear, transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] },
        ]}
      >
        <LogoMark size={96} />
        <Text style={styles.title}>TARIQI</Text>
        <Text style={styles.subtitle}>SMART CITY MOBILITY</Text>
      </Animated.View>
      <Animated.View
        style={[
          styles.illustration,
          { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] },
        ]}
      >
        <SmartRoadIllustration width={360} height={250} />
      </Animated.View>
      <View style={styles.loader}>
        <ActivityIndicator color={cyberpunkPalette.neonPink} />
        <Text style={styles.loading}>Chargement de votre session…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: cyberpunkPalette.deepPurple },
  center: { alignItems: 'center', marginTop: '32%' },
  title: { fontFamily: fonts.extrabold, fontSize: 44, color: cyberpunkPalette.neonPurple, letterSpacing: 4, marginTop: 18 },
  subtitle: { fontFamily: fonts.semibold, fontSize: 14, color: cyberpunkPalette.white, letterSpacing: 5, marginTop: 4 },
  illustration: { position: 'absolute', bottom: 70, alignSelf: 'center' },
  loader: { position: 'absolute', bottom: 36, alignSelf: 'center', flexDirection: 'row', alignItems: 'center' },
  loading: { color: cyberpunkPalette.textMuted, fontFamily: fonts.medium, fontSize: 13, marginLeft: 10 },
});
