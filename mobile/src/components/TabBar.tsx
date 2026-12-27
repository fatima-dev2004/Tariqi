import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fonts, shadow, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

const ICONS: Record<string, { label: string; icon: IconName; active: IconName }> = {
  Home: { label: 'Accueil', icon: 'home-outline', active: 'home' },
  Map: { label: 'Carte', icon: 'map-outline', active: 'map' },
  Report: { label: 'Signaler', icon: 'add', active: 'add' },
  Assistant: { label: 'Assistant', icon: 'chatbubbles-outline', active: 'chatbubbles' },
  Profile: { label: 'Profil', icon: 'person-outline', active: 'person' },
};

/** Barre de navigation inférieure fixe, bouton central « Signaler » mis en évidence. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: c.tabBar, borderColor: c.border, paddingBottom: Math.max(insets.bottom, 10) },
        shadow(18, c.mode === 'dark' ? '#000000' : '#6F39E8'),
      ]}
      accessibilityRole="tablist"
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const meta = ICONS[route.name];
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        if (route.name === 'Report') {
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.centerWrap}
              accessibilityRole="tab"
              accessibilityLabel="Signaler un problème"
              accessibilityState={{ selected: focused }}
            >
              <LinearGradient colors={c.buttonGradient} style={[styles.center, shadow(10, c.primary)]}>
                <Ionicons name="add" size={32} color="#fff" />
              </LinearGradient>
            </Pressable>
          );
        }
        const color = focused ? c.accent : c.textSecondary;
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityLabel={meta.label}
            accessibilityState={{ selected: focused }}
          >
            <Ionicons name={focused ? meta.active : meta.icon} size={23} color={color} />
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.bold : fonts.medium }]}>{meta.label}</Text>
            {focused ? <View style={[styles.activeDot, { backgroundColor: c.accent }]} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2, minHeight: 48 },
  label: { fontSize: 10, marginTop: 3 },
  activeDot: { width: 4, height: 4, borderRadius: 2, marginTop: 3 },
  centerWrap: { flex: 1, alignItems: 'center' },
  center: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginTop: -28 },
});
