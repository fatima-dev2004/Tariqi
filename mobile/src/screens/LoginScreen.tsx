import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { AppInput, type TextInputInstance } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { Logo } from '../components/Logo';
import { StatusBanner } from '../components/StatusBanner';
import { fonts, spacing, typography, useTheme } from '../theme';
import { useAuthStore } from '../store/authStore';
import { validateEmail } from '../utils/validation';
import { toAppError } from '../utils/errors';
import { API_CONFIGURED } from '../utils/config';
import type { AuthStackParamList } from '../navigation/types';

/** Écran 3 — Connexion avec validation complète et messages en français. */
export function LoginScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const c = useTheme();
  const login = useAuthStore((s) => s.login);
  const sessionMessage = useAuthStore((s) => s.sessionMessage);
  const clearSessionMessage = useAuthStore((s) => s.clearSessionMessage);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    const next = { email: validateEmail(email), password: password ? undefined : 'Le mot de passe est obligatoire.' };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;
    setLoading(true);
    clearSessionMessage();
    try {
      await login(email, password);
    } catch (e) {
      const err = toAppError(e);
      if (Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll keyboard edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Logo size={56} />
      </View>
      <Text style={[typography.display, { color: c.text }]} accessibilityRole="header">
        Bienvenue sur Tariqi
      </Text>
      <Text style={[typography.body, { color: c.textSecondary, marginTop: 6, marginBottom: spacing.xxl }]}>
        Connectez-vous pour suivre le trafic et planifier vos trajets.
      </Text>

      {!API_CONFIGURED ? (
        <StatusBanner tone="danger" message="EXPO_PUBLIC_API_URL n'est pas défini : l'application ne peut pas joindre le serveur." />
      ) : null}
      {sessionMessage ? <StatusBanner tone="warning" message={sessionMessage} /> : null}
      {formError ? <StatusBanner tone="danger" icon="alert-circle" message={formError} /> : null}

      <AppInput
        label="Email"
        icon="mail-outline"
        placeholder="exemple@email.ma"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <AppInput
        ref={passwordRef}
        label="Mot de passe"
        icon="lock-closed-outline"
        placeholder="Votre mot de passe"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
        }}
        error={errors.password}
        secureToggle
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Pressable
        onPress={() => navigation.navigate('ForgotPassword', { email })}
        style={styles.forgot}
        accessibilityRole="link"
        hitSlop={8}
      >
        <Text style={{ color: c.primary, fontFamily: fonts.semibold }}>Mot de passe oublié ?</Text>
      </Pressable>

      <AppButton title="Se connecter" icon="log-in-outline" onPress={submit} loading={loading} />

      <View style={styles.footer}>
        <Text style={[typography.body, { color: c.textSecondary }]}>Pas encore de compte ? </Text>
        <Pressable onPress={() => navigation.navigate('Register')} accessibilityRole="link" hitSlop={8}>
          <Text style={{ color: c.accent, fontFamily: fonts.bold, fontSize: 15 }}>Créer un compte</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: spacing.xxxl, marginBottom: spacing.xxl },
  forgot: { alignSelf: 'flex-end', marginTop: -spacing.sm, marginBottom: spacing.xl },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xxl },
});
