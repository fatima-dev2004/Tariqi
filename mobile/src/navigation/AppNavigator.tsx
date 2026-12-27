import React, { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { SplashScreen } from '../screens/SplashScreen';
import { useTheme } from '../theme';

const MIN_SPLASH_MS = 1600;

/** Racine : splash (chargement de session) → authentification ou application. */
export function AppNavigator() {
  const c = useTheme();
  const status = useAuthStore((s) => s.status);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), MIN_SPLASH_MS);
    bootstrap();
    return () => clearTimeout(t);
  }, [bootstrap]);

  const base = c.mode === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme: Theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.tabBar, primary: c.primary, text: c.text, border: c.border },
  };

  if (status === 'loading' || !splashDone) return <SplashScreen />;

  return (
    <NavigationContainer theme={navTheme}>
      {status === 'authenticated' ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
