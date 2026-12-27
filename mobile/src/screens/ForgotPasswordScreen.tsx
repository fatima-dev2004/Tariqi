import React, { useState } from 'react';
import { Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { StatusBanner } from '../components/StatusBanner';
import { spacing, typography, useTheme } from '../theme';
import { authService } from '../services/authService';
import { validateConfirm, validateEmail, validatePassword } from '../utils/validation';
import { toAppError } from '../utils/errors';
import type { AuthStackParamList } from '../navigation/types';

/** Mot de passe oublié : demande d'un code par email puis réinitialisation. */
export function ForgotPasswordScreen({ navigation, route }: NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>) {
  const c = useTheme();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger' | 'warning'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const request = async () => {
    const e = validateEmail(email);
    setErrors({ email: e });
    if (e) return;
    setLoading(true);
    setBanner(null);
    try {
      const msg = await authService.forgotPassword(email);
      setBanner({ tone: 'success', text: msg });
      setStep('reset');
    } catch (err) {
      const a = toAppError(err);
      setBanner({ tone: a.notConfigured ? 'warning' : 'danger', text: a.message });
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    const next = {
      code: /^\d{6}$/.test(code.trim()) ? undefined : 'Le code doit contenir 6 chiffres.',
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setLoading(true);
    try {
      await authService.resetPassword(email, code, password);
      setBanner({ tone: 'success', text: 'Mot de passe modifié. Vous pouvez vous connecter.' });
      setTimeout(() => navigation.navigate('Login'), 1200);
    } catch (err) {
      setBanner({ tone: 'danger', text: toAppError(err).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll keyboard edges={['top', 'bottom']}>
      <ScreenHeader title="Mot de passe oublié" />
      <Text style={[typography.body, { color: c.textSecondary, marginBottom: spacing.lg }]}>
        {step === 'request'
          ? 'Saisissez votre email : vous recevrez un code de réinitialisation à 6 chiffres.'
          : 'Saisissez le code reçu par email et choisissez un nouveau mot de passe.'}
      </Text>
      {banner ? <StatusBanner tone={banner.tone} message={banner.text} /> : null}
      <AppInput label="Email" icon="mail-outline" value={email} onChangeText={setEmail} error={errors.email}
        keyboardType="email-address" autoCapitalize="none" editable={step === 'request'} />
      {step === 'reset' ? (
        <>
          <AppInput label="Code reçu" icon="keypad-outline" value={code} onChangeText={setCode} error={errors.code}
            keyboardType="number-pad" maxLength={6} />
          <AppInput label="Nouveau mot de passe" icon="lock-closed-outline" value={password} onChangeText={setPassword}
            error={errors.password} secureToggle />
          <AppInput label="Confirmation" icon="shield-checkmark-outline" value={confirm} onChangeText={setConfirm}
            error={errors.confirm} secureToggle />
          <AppButton title="Réinitialiser" icon="checkmark" onPress={reset} loading={loading} />
          <AppButton title="Renvoyer un code" variant="ghost" size="md" onPress={() => setStep('request')} style={{ marginTop: spacing.md }} />
        </>
      ) : (
        <AppButton title="Recevoir un code" icon="send" onPress={request} loading={loading} />
      )}
    </ScreenContainer>
  );
}
