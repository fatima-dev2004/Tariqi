import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { StatusBanner } from '../components/StatusBanner';
import { fonts, spacing, typography, useTheme } from '../theme';
import { useAuthStore } from '../store/authStore';
import {
  hasErrors,
  passwordStrength,
  validateConfirm,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../utils/validation';
import { toAppError } from '../utils/errors';
import type { AuthStackParamList } from '../navigation/types';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirm';

const STRENGTH = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'];

/** Écran 4 — Inscription : validation champ par champ, inscription via API, redirection automatique. */
export function RegisterScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Register'>) {
  const c = useTheme();
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState<Record<Field, string>>({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    };
    setErrors(next);
    return !hasErrors(next);
  };

  const submit = async () => {
    setFormError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      // En cas de succès, la session est ouverte et l'application bascule vers l'accueil
      await register({ fullName: form.fullName, email: form.email, phone: form.phone, password: form.password });
    } catch (e) {
      const err = toAppError(e);
      setErrors(err.fieldErrors as Partial<Record<Field, string>>);
      setFormError(err.code === 'EMAIL_TAKEN' ? 'Un compte existe déjà avec cet email.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(form.password);
  const strengthColor = [c.danger, c.danger, c.warning, c.success, c.success][strength];

  return (
    <ScreenContainer scroll keyboard edges={['top', 'bottom']}>
      <ScreenHeader title="Créer un compte" subtitle="Rejoignez la communauté TARIQI" />
      {formError ? <StatusBanner tone="danger" icon="alert-circle" message={formError} /> : null}
      <View style={{ height: spacing.md }} />
      <AppInput label="Nom complet" icon="person-outline" placeholder="Fatima El Amrani" value={form.fullName}
        onChangeText={set('fullName')} error={errors.fullName} autoCapitalize="words" autoComplete="name" />
      <AppInput label="Email" icon="mail-outline" placeholder="exemple@email.ma" value={form.email}
        onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <AppInput label="Téléphone" icon="call-outline" placeholder="06 12 34 56 78" value={form.phone}
        onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" />
      <AppInput label="Mot de passe" icon="lock-closed-outline" placeholder="8 caractères minimum" value={form.password}
        onChangeText={set('password')} error={errors.password} secureToggle autoComplete="new-password" textContentType="newPassword" />
      {form.password ? (
        <View style={styles.strength} accessibilityLabel={`Robustesse du mot de passe : ${STRENGTH[strength]}`}>
          <View style={styles.bars}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[styles.bar, { backgroundColor: i < strength ? strengthColor : c.border }]} />
            ))}
          </View>
          <Text style={[typography.caption, { color: strengthColor }]}>{STRENGTH[strength]}</Text>
        </View>
      ) : null}
      <AppInput label="Confirmation du mot de passe" icon="shield-checkmark-outline" placeholder="Saisissez à nouveau"
        value={form.confirm} onChangeText={set('confirm')} error={errors.confirm} secureToggle autoComplete="new-password" />

      <AppButton title="Créer mon compte" icon="person-add-outline" onPress={submit} loading={loading} style={{ marginTop: spacing.sm }} />
      <View style={styles.footer}>
        <Text style={[typography.body, { color: c.textSecondary }]}>Déjà inscrit ? </Text>
        <Pressable onPress={() => navigation.navigate('Login')} accessibilityRole="link" hitSlop={8}>
          <Text style={{ color: c.accent, fontFamily: fonts.bold, fontSize: 15 }}>Se connecter</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  strength: { flexDirection: 'row', alignItems: 'center', marginTop: -spacing.sm, marginBottom: spacing.lg },
  bars: { flexDirection: 'row', flex: 1, gap: 4, marginRight: spacing.md },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
});
