import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { AppButton } from '../components/AppButton';
import { ChipRow } from '../components/Chip';
import { StatusBanner } from '../components/StatusBanner';
import { Card } from '../components/Card';
import { Pill } from '../components/SeverityBadge';
import { fonts, radius, spacing, typography, useTheme } from '../theme';
import { useLocationStore } from '../store/locationStore';
import { reportService } from '../services/reportService';
import { trafficService } from '../services/trafficService';
import { categoryMeta, severityMeta, statusMeta } from '../utils/labels';
import { formatDateTime } from '../utils/format';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { Report, ReportCategory, ReportClassificationSuggestion, Severity } from '../types';

const CATEGORIES: ReportCategory[] = ['ACCIDENT', 'EMBOUTEILLAGE', 'TRAVAUX', 'ROUTE_BLOQUEE', 'DANGER', 'AUTRE'];

/** Écran 9 — Signalement : catégorie, description, photo facultative, GPS, date ; confirmation et statut. */
export function ReportScreen() {
  const c = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const position = useLocationStore((s) => s.position);
  const refreshOnce = useLocationStore((s) => s.refreshOnce);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [severity, setSeverity] = useState<Severity | 'AUTO'>('AUTO');
  const [description, setDescription] = useState('');
  const [suggestion, setSuggestion] = useState<ReportClassificationSuggestion | null>(null);
  const [classificationState, setClassificationState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const classificationRequestId = useRef(0);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [errors, setErrors] = useState<{ category?: string; location?: string; description?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [created, setCreated] = useState<Report | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const text = description.trim();
    if (text.length < 3) {
      setSuggestion(null);
      setClassificationState('idle');
      return;
    }
    const requestId = ++classificationRequestId.current;
    setSuggestion(null);
    setClassificationState('loading');
    const timer = setTimeout(() => {
      reportService.classify(text)
        .then((result) => {
          if (classificationRequestId.current !== requestId) return;
          setSuggestion(result);
          setClassificationState('ready');
        })
        .catch(() => {
          if (classificationRequestId.current !== requestId) return;
          setClassificationState('error');
        });
    }, 700);
    return () => {
      clearTimeout(timer);
      if (classificationRequestId.current === requestId) classificationRequestId.current += 1;
    };
  }, [description]);

  useEffect(() => {
    if (!position) return;
    let cancelled = false;
    trafficService.reverse(position.latitude, position.longitude)
      .then((p) => !cancelled && setAddress(p.name))
      .catch(() => !cancelled && setAddress(null));
    return () => {
      cancelled = true;
    };
    // Adresse recalculée à chaque déplacement significatif (~100 m)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position?.latitude.toFixed(3), position?.longitude.toFixed(3)]);

  const relocate = async () => {
    setLocating(true);
    await refreshOnce();
    setLocating(false);
  };

  const pickPhoto = async (source: 'camera' | 'library') => {
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setSubmitError(source === 'camera' ? "Autorisez l'accès à l'appareil photo." : "Autorisez l'accès à vos photos.");
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [4, 3] };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const submit = async () => {
    const next = {
      category: category ? undefined : 'Choisissez une catégorie.',
      location: position ? undefined : 'Position GPS indisponible : activez la localisation.',
      description: category === 'AUTRE' && description.trim().length < 5 ? 'Décrivez le problème (5 caractères minimum).' : undefined,
    };
    setErrors(next);
    setSubmitError(null);
    if (next.category || next.location || next.description || !category || !position) return;
    setSending(true);
    try {
      const report = await reportService.create(
        {
          category,
          description: description.trim() || undefined,
          address: address ?? undefined,
          severity: severity === 'AUTO' ? undefined : severity,
          latitude: position.latitude,
          longitude: position.longitude,
        },
        photo ? { uri: photo.uri, mimeType: photo.mimeType } : undefined,
      );
      setCreated(report);
    } catch (e) {
      setSubmitError(toAppError(e).message);
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setCreated(null);
    setCategory(null);
    setDescription('');
    setPhoto(null);
    setSeverity('AUTO');
    setSuggestion(null);
    setClassificationState('idle');
  };

  if (created) {
    const st = statusMeta[created.status];
    return (
      <ScreenContainer scroll>
        <View style={styles.success}>
          <View style={[styles.successIcon, { backgroundColor: `${c.success}22` }]}>
            <Ionicons name="checkmark-circle" size={64} color={c.success} />
          </View>
          <Text style={[typography.h1, { color: c.text, textAlign: 'center' }]}>Signalement envoyé !</Text>
          <Text style={[typography.body, { color: c.textSecondary, textAlign: 'center', marginTop: 8 }]}>
            Merci pour votre contribution. Il sera visible par la communauté et validé par les confirmations des autres usagers.
          </Text>
        </View>
        <Card>
          <View style={styles.summaryRow}>
            <Ionicons name={categoryMeta[created.category].icon} size={22} color={categoryMeta[created.category].color} />
            <Text style={[typography.h3, { color: c.text, marginLeft: 8, flex: 1 }]}>{created.categoryLabel}</Text>
            <Text style={[typography.caption, { color: c.textSecondary }]}>n° {created.id}</Text>
          </View>
          <Text style={[typography.small, { color: c.textSecondary, marginTop: 6 }]}>
            {created.address ?? 'Position GPS'} • {formatDateTime(created.createdAt)}
          </Text>
          <View style={{ marginTop: spacing.md }}>
            <Text style={[typography.smallBold, { color: c.textSecondary }]}>Statut de traitement</Text>
            <View style={{ marginTop: 6 }}><Pill label={st.label} color={st.color} /></View>
          </View>
        </Card>
        <AppButton title="Voir mes signalements" icon="list" onPress={() => navigation.navigate('MyReports')} style={{ marginTop: spacing.xl }} />
        <AppButton title="Nouveau signalement" variant="ghost" onPress={reset} style={{ marginTop: spacing.md }} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll keyboard>
      <ScreenHeader title="Signaler un problème" back={false} />

      <View style={styles.grid} accessibilityRole="radiogroup">
        {CATEGORIES.map((cat) => {
          const m = categoryMeta[cat];
          const sel = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => {
                setCategory(cat);
                setErrors((e) => ({ ...e, category: undefined }));
              }}
              style={[styles.tile, { width: (windowWidth - spacing.xl * 2 - spacing.md * 2) / 3, backgroundColor: sel ? `${m.color}33` : c.surface, borderColor: sel ? m.color : c.border }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={m.label}
            >
              <Ionicons name={m.icon} size={30} color={m.color} />
              <Text style={[styles.tileText, { color: c.text }]} numberOfLines={1}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {errors.category ? <Text style={[typography.small, { color: c.danger, marginBottom: spacing.sm }]}>{errors.category}</Text> : null}

      <Text style={[typography.smallBold, { color: c.textSecondary, marginTop: spacing.md, marginBottom: 6 }]}>Gravité</Text>
      <ChipRow<Severity | 'AUTO'>
        options={[{ value: 'AUTO', label: 'Valeur par défaut' }, ...(Object.keys(severityMeta) as Severity[]).map((s) => ({ value: s, label: severityMeta[s].label }))]}
        value={severity}
        onChange={setSeverity}
      />
      <Text style={[typography.caption, { color: c.textSecondary, marginTop: 6 }]}>La suggestion IA porte uniquement sur la catégorie. Si vous gardez ce choix, le backend applique sa règle existante de gravité par catégorie.</Text>

      <View style={{ marginTop: spacing.lg }}>
        <AppInput label="Description" placeholder="Décrivez brièvement la situation…" value={description} onChangeText={setDescription}
          multiline maxLength={1000} error={errors.description} />
      </View>

      {classificationState !== 'idle' ? (
        <Card style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Ionicons name="sparkles" size={18} color={c.accent} />
            <Text style={[typography.smallBold, { color: c.text, marginLeft: 8 }]}>Suggestion de catégorie IA</Text>
          </View>
          {classificationState === 'loading' ? (
            <Text style={[typography.small, { color: c.textSecondary, marginTop: 8 }]}>Analyse de la description…</Text>
          ) : null}
          {classificationState === 'error' ? (
            <Text style={[typography.small, { color: c.textSecondary, marginTop: 8 }]}>Suggestion indisponible. Choisissez une catégorie manuellement ou réessayez plus tard.</Text>
          ) : null}
          {suggestion ? (
            <>
              <Text style={[typography.bodyMedium, { color: c.text, marginTop: 8 }]}>
                {suggestion.categoryLabel} · score relatif {Math.round(suggestion.confidence * 100)} %
              </Text>
              <Text style={[typography.caption, { color: c.textSecondary, marginTop: 4 }]}>
                Score exploratoire non calibré — aucune précision n'a été évaluée sur les données TARIQI.
              </Text>
              <Pressable
                onPress={() => {
                  setCategory(suggestion.recommendedCategory);
                  setErrors((e) => ({ ...e, category: undefined }));
                }}
                style={[styles.aiSelect, { backgroundColor: `${c.accent}22`, borderColor: c.accent }]}
                accessibilityRole="button"
              >
                <Text style={[typography.smallBold, { color: c.accent }]}>
                  {category === suggestion.recommendedCategory ? 'Catégorie sélectionnée' : 'Choisir cette suggestion'}
                </Text>
              </Pressable>
              <Text style={[typography.caption, { color: c.textSecondary, marginTop: 12, marginBottom: 6 }]}>Autres catégories proposées</Text>
              <View style={styles.aiAlternatives}>
                {suggestion.alternatives.map((item) => (
                  <Pressable
                    key={item.category}
                    onPress={() => {
                      setCategory(item.category);
                      setErrors((e) => ({ ...e, category: undefined }));
                    }}
                    style={[styles.aiAlternative, { borderColor: c.border, backgroundColor: category === item.category ? `${c.accent}22` : c.inputBackground }]}
                    accessibilityRole="button"
                  >
                    <Text style={[typography.caption, { color: c.text }]}>{item.categoryLabel}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[typography.caption, { color: c.textSecondary, marginTop: 8 }]}>Modèle : {suggestion.modelVersion}</Text>
            </>
          ) : null}
        </Card>
      ) : null}

      <Text style={[typography.smallBold, { color: c.textSecondary, marginBottom: 6 }]}>Ajouter une photo (optionnel)</Text>
      {photo ? (
        <View style={styles.photoWrap}>
          <Image source={{ uri: photo.uri }} style={styles.photo} accessibilityLabel="Photo jointe" />
          <Pressable onPress={() => setPhoto(null)} style={[styles.removePhoto, { backgroundColor: c.overlay }]} accessibilityRole="button" accessibilityLabel="Retirer la photo">
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.photoBox, { borderColor: c.border }]}>
          <Pressable onPress={() => pickPhoto('camera')} style={styles.photoBtn} accessibilityRole="button" accessibilityLabel="Prendre une photo">
            <Ionicons name="camera" size={26} color={c.primary} />
            <Text style={[typography.small, { color: c.text, marginTop: 4 }]}>Appareil photo</Text>
          </Pressable>
          <View style={{ width: 1, backgroundColor: c.border }} />
          <Pressable onPress={() => pickPhoto('library')} style={styles.photoBtn} accessibilityRole="button" accessibilityLabel="Choisir dans la galerie">
            <Ionicons name="images" size={26} color={c.primary} />
            <Text style={[typography.small, { color: c.text, marginTop: 4 }]}>Galerie</Text>
          </Pressable>
        </View>
      )}

      <Text style={[typography.smallBold, { color: c.textSecondary, marginTop: spacing.lg, marginBottom: 6 }]}>Localisation</Text>
      <Pressable onPress={relocate} style={[styles.location, { backgroundColor: c.inputBackground, borderColor: errors.location ? c.danger : c.border }]}
        accessibilityRole="button" accessibilityLabel="Actualiser ma position">
        <Ionicons name="location" size={20} color={c.primary} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[typography.bodyMedium, { color: c.text }]} numberOfLines={1}>
            {position ? address ?? 'Ma position actuelle' : 'Position indisponible'}
          </Text>
          {position ? (
            <Text style={[typography.caption, { color: c.textSecondary }]}>
              {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
            </Text>
          ) : null}
        </View>
        <Ionicons name={locating ? 'hourglass' : 'locate'} size={22} color={c.accent} />
      </Pressable>
      {errors.location ? <Text style={[typography.small, { color: c.danger, marginTop: 6 }]}>{errors.location}</Text> : null}

      <View style={styles.dateRow}>
        <Ionicons name="time-outline" size={16} color={c.textSecondary} />
        <Text style={[typography.small, { color: c.textSecondary, marginLeft: 6 }]}>Date et heure : {formatDateTime(now.toISOString())}</Text>
      </View>

      {submitError ? <StatusBanner tone="danger" message={submitError} /> : null}
      <AppButton title="Envoyer le signalement" icon="send" onPress={submit} loading={sending} style={{ marginTop: spacing.md }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  tile: { aspectRatio: 1, borderRadius: radius.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', padding: 6 },
  tileText: { fontFamily: fonts.semibold, fontSize: 12, marginTop: 8 },
  photoBox: { flexDirection: 'row', borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.md, height: 96 },
  photoBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoWrap: { borderRadius: radius.md, overflow: 'hidden' },
  photo: { width: '100%', height: 180 },
  removePhoto: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  location: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, borderWidth: 1.2, padding: 14 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
  success: { alignItems: 'center', marginTop: spacing.xxxl, marginBottom: spacing.xl },
  successIcon: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  aiCard: { marginTop: spacing.md },
  aiHeader: { flexDirection: 'row', alignItems: 'center' },
  aiSelect: { alignSelf: 'flex-start', borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginTop: spacing.sm },
  aiAlternatives: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  aiAlternative: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
});
