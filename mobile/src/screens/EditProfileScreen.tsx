import React, { useState } from 'react';
import { Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { StatusBanner } from '../components/StatusBanner';
import { spacing, typography, useTheme } from '../theme';
import { useAuthStore } from '../store/authStore';
import { userService } from '../services/userService';
import { validateConfirm, validateFullName, validatePassword, validatePhone } from '../utils/validation';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';

/** Modification du profil et du mot de passe. */
export function EditProfileScreen({ navigation }: NativeStackScreenProps<MainStackParamList, 'EditProfile'>) {
  const c = useTheme();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone?.replace(/^\+212/, '0') ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [banner, setBanner] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const saveProfile = async () => {
    const e = { fullName: validateFullName(fullName), phone: validatePhone(phone) };
    setErrors(e);
    if (e.fullName || e.phone) return;
    setSaving(true);
    try {
      setUser(await userService.updateProfile(fullName, phone));
      setBanner({ tone: 'success', text: 'Profil mis à jour.' });
      setTimeout(() => navigation.goBack(), 700);
    } catch (err) {
      const a = toAppError(err);
      setErrors(a.fieldErrors);
      setBanner({ tone: 'danger', text: a.message });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    const e = {
      current: current ? undefined : 'Le mot de passe actuel est obligatoire.',
      next: validatePassword(next),
      confirm: validateConfirm(next, confirm),
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setChanging(true);
    try {
      await userService.changePassword(current, next);
      setBanner({ tone: 'success', text: 'Mot de passe modifié. Reconnectez-vous avec le nouveau mot de passe.' });
      setTimeout(() => logout(), 1500);
    } catch (err) {
      setBanner({ tone: 'danger', text: toAppError(err).message });
    } finally {
      setChanging(false);
    }
  };

  return (
    <ScreenContainer scroll keyboard edges={['top', 'bottom']}>
      <ScreenHeader title="Modifier le profil" />
      {banner ? <StatusBanner tone={banner.tone} message={banner.text} /> : null}
      <AppInput label="Nom complet" icon="person-outline" value={fullName} onChangeText={setFullName} error={errors.fullName} />
      <AppInput label="Email" icon="mail-outline" value={user?.email ?? ''} editable={false} />
      <AppInput label="Téléphone" icon="call-outline" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" />
      <AppButton title="Enregistrer" icon="checkmark" onPress={saveProfile} loading={saving} />

      <Text style={[typography.h3, { color: c.text, marginTop: spacing.xxxl, marginBottom: spacing.md }]}>Changer le mot de passe</Text>
      <AppInput label="Mot de passe actuel" icon="lock-closed-outline" value={current} onChangeText={setCurrent} error={errors.current} secureToggle />
      <AppInput label="Nouveau mot de passe" icon="key-outline" value={next} onChangeText={setNext} error={errors.next} secureToggle />
      <AppInput label="Confirmation" icon="shield-checkmark-outline" value={confirm} onChangeText={setConfirm} error={errors.confirm} secureToggle />
      <AppButton title="Modifier le mot de passe" variant="secondary" onPress={changePassword} loading={changing} />
    </ScreenContainer>
  );
}
