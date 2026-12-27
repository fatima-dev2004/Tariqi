import React, { useRef, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

// Define ViewToken type to match React Native's actual type
type ViewToken = {
  item: unknown;
  key: string;
  index: number | undefined;
  isViewable: boolean;
};

import { ScreenContainer } from '../components/ScreenContainer';
import { AppButton } from '../components/AppButton';
import { Logo } from '../components/Logo';
import { CommunityIllustration, LiveTrafficIllustration, RoutesIllustration } from '../components/Illustrations';
import { fonts, spacing, typography, useTheme } from '../theme';
import { useAuthStore } from '../store/authStore';
import type { AuthStackParamList } from '../navigation/types';

const PAGES = [
  {
    key: 'traffic',
    title: 'Découvrez le trafic en direct',
    text: 'Visualisez la circulation, les embouteillages et les incidents autour de vous à Casablanca.',
    Illustration: LiveTrafficIllustration,
  },
  {
    key: 'routes',
    title: 'Trouvez le meilleur itinéraire',
    text: 'Comparez l’itinéraire le plus rapide, le plus équilibré et le plus sûr, puis laissez-vous guider.',
    Illustration: RoutesIllustration,
  },
  {
    key: 'community',
    title: 'Signalez les problèmes et aidez votre communauté',
    text: 'Accidents, travaux, routes bloquées : vos signalements, confirmés par les usagers, alertent toute la ville.',
    Illustration: CommunityIllustration,
  },
];

/** Écran 2 — Onboarding : trois pages, indicateur de progression, Continuer / Passer. */
export function OnboardingScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Onboarding'>) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const complete = useAuthStore((s) => s.completeOnboarding);

  const finish = async () => {
    await complete();
    navigation.replace('Login');
  };

  const next = () => {
    if (index < PAGES.length - 1) listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    else finish();
  };

  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems[0]?.index != null) setIndex(viewableItems[0].index);
  }).current;

  return (
    <ScreenContainer padded={false} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Logo size={36} subtitle={false} />
        {index < PAGES.length - 1 ? (
          <Pressable onPress={finish} hitSlop={10} accessibilityRole="button" accessibilityLabel="Passer l'introduction">
            <Text style={[styles.skip, { color: c.textSecondary }]}>Passer</Text>
          </Pressable>
        ) : null}
      </View>
      <Animated.FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={(p) => p.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 60 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        renderItem={({ item, index: i }) => {
          const opacity = scrollX.interpolate({
            inputRange: [(i - 1) * width, i * width, (i + 1) * width],
            outputRange: [0, 1, 0],
          });
          return (
            <Animated.View style={[styles.page, { width, opacity }]}>
              <item.Illustration size={Math.min(width * 0.72, 280)} />
              <Text style={[typography.h1, styles.title, { color: c.text }]}>{item.title}</Text>
              <Text style={[typography.body, styles.text, { color: c.textSecondary }]}>{item.text}</Text>
            </Animated.View>
          );
        }}
      />
      <View style={styles.bottom}>
        <View style={styles.dots} accessibilityLabel={`Page ${index + 1} sur ${PAGES.length}`}>
          {PAGES.map((p, i) => {
            const w = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            return <Animated.View key={p.key} style={[styles.dot, { width: w, backgroundColor: i === index ? c.accent : c.border }]} />;
          })}
        </View>
        <AppButton title={index === PAGES.length - 1 ? 'Commencer' : 'Continuer'} icon="arrow-forward" onPress={next} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  skip: { fontFamily: fonts.semibold, fontSize: 15 },
  page: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl },
  title: { textAlign: 'center', marginTop: spacing.xxl },
  text: { textAlign: 'center', marginTop: spacing.md },
  bottom: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: spacing.xl, gap: 6 },
  dot: { height: 8, borderRadius: 4 },
});
