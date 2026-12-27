import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { cyberpunkPalette, fonts } from '../theme';
import { initials } from '../utils/format';

export function Avatar({ name, uri, size = 44 }: { name: string; uri?: string | null; size?: number }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        accessibilityLabel={`Photo de ${name}`}
      />
    );
  }
  return (
    <LinearGradient
      colors={[cyberpunkPalette.neonPurple, cyberpunkPalette.neonPink]}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      accessible
      accessibilityLabel={`Avatar de ${name}`}
    >
      <View>
        <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(name) || '?'}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontFamily: fonts.bold },
});
