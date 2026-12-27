import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { GradientBackground } from '../components/GradientBackground';
import { Avatar } from '../components/Avatar';
import { LoadingView } from '../components/LoadingView';
import { EmptyState } from '../components/EmptyState';
import { StatusBanner } from '../components/StatusBanner';
import { fonts, radius, spacing, typography, useTheme } from '../theme';
import { aiService } from '../services/aiService';
import { useAuthStore } from '../store/authStore';
import { useLocationStore } from '../store/locationStore';
import { useTripStore } from '../store/tripStore';
import { firstName, formatDistance, formatDuration } from '../utils/format';
import { toAppError } from '../utils/errors';
import type { MainStackParamList, TabParamList } from '../navigation/types';
import type { AiStatus, ChatAttachment, ChatMessage } from '../types';

const SUGGESTIONS = ['Quel est le meilleur itinéraire ?', 'Y a-t-il des embouteillages ?', 'Trouve-moi un parking.', 'Infos trafic'];

/** Avatar de l'assistant avec les accents violets de TARIQI. */
function BotAvatar({ size = 40 }: { size?: number }) {
  const c = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Assistant Tariqi">
      <Circle cx="24" cy="24" r="23" fill={c.surface} stroke={c.primary} strokeWidth="1.5" />
      <Rect x="11" y="14" width="26" height="20" rx="9" fill={c.mode === 'dark' ? '#E9D8FF' : '#FFFFFF'} />
      <Rect x="14" y="18" width="20" height="12" rx="6" fill={c.background} />
      <Circle cx="20" cy="24" r="2.4" fill={c.accent} />
      <Circle cx="28" cy="24" r="2.4" fill={c.accent} />
      <Path d="M24 14 V9" stroke={c.mode === 'dark' ? '#E9D8FF' : '#FFFFFF'} strokeWidth="2" />
      <Circle cx="24" cy="8" r="2.2" fill={c.primaryStrong} />
    </Svg>
  );
}

/** Écran 11 — Assistant Tariqi : conversation connectée à un vrai modèle d'IA avec accès aux données de trafic. */
export function AssistantScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<TabParamList, 'Assistant'>>();
  const user = useAuthStore((s) => s.user);
  const position = useLocationStore((s) => s.position);
  const setDestination = useTripStore((s) => s.setDestination);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    (async () => {
      try {
        const st = await aiService.status();
        setStatus(st);
        if (st.configured) {
          const convs = await aiService.conversations();
          const last = convs.content[0];
          if (last) {
            setConversationId(last.id);
            setMessages(await aiService.history(last.id));
          }
        }
      } catch (e) {
        setStatusError(toAppError(e).message);
      } finally {
        setLoadingHistory(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (route.params?.prompt && status?.configured) send(route.params.prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.prompt, status?.configured]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || sending) return;
    setInput('');
    setError(null);
    const temp: ChatMessage = { id: -Date.now(), role: 'USER', content: message, attachments: null, createdAt: new Date().toISOString() };
    setMessages((m) => [...m, temp]);
    setSending(true);
    try {
      const res = await aiService.send(message, conversationId, position ?? undefined);
      setConversationId(res.conversationId);
      setMessages((m) => [...m.filter((x) => x.id !== temp.id), res.userMessage, res.reply]);
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== temp.id));
      setInput(message);
      setError(toAppError(e).message);
    } finally {
      setSending(false);
    }
  };

  const newConversation = () => {
    setConversationId(null);
    setMessages([]);
    setError(null);
  };

  const openRoute = (label: string, latitude: number, longitude: number) => {
    setDestination({ label, latitude, longitude });
    navigation.navigate('Route', { autoPlan: true });
  };

  const renderAttachment = (a: ChatAttachment, key: number) => {
    if (a.type === 'ROUTE') {
      return (
        <Pressable key={key} onPress={() => openRoute(a.destinationLabel, a.destinationLatitude, a.destinationLongitude)}
          style={[styles.attachment, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
          accessibilityRole="button" accessibilityLabel={`Ouvrir l'itinéraire vers ${a.destinationLabel}`}>
          <Ionicons name="car" size={24} color={c.primary} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[typography.smallBold, { color: c.text }]}>Itinéraire {a.label.toLowerCase()} • {a.destinationLabel}</Text>
            <Text style={[typography.caption, { color: c.textSecondary }]}>{formatDuration(a.durationSeconds)} • {formatDistance(a.distanceMeters)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
        </Pressable>
      );
    }
    return (
      <View key={key} style={[styles.attachment, { backgroundColor: c.surfaceElevated, borderColor: c.border, flexDirection: 'column', alignItems: 'stretch' }]}>
        {a.items.slice(0, 3).map((p) => (
          <Pressable key={p.id} onPress={() => openRoute(p.name, p.latitude, p.longitude)} style={styles.parkingRow} accessibilityRole="button">
            <View style={[styles.pBadge, { backgroundColor: c.primary }]}><Text style={styles.pText}>P</Text></View>
            <Text style={[typography.small, { color: c.text, flex: 1, marginLeft: 8 }]} numberOfLines={1}>{p.name}</Text>
            <Text style={[typography.caption, { color: c.textSecondary }]}>{formatDistance(p.distanceMeters)}</Text>
          </Pressable>
        ))}
      </View>
    );
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const mine = item.role === 'USER';
    return (
      <View style={[styles.msgRow, mine && { justifyContent: 'flex-end' }]}>
        {!mine ? <BotAvatar size={34} /> : null}
        <View style={{ maxWidth: '80%', marginHorizontal: 8 }}>
          {mine ? (
            <LinearGradient colors={c.buttonGradient} style={[styles.bubble, styles.mine]}>
              <Text style={[typography.body, { color: '#fff' }]}>{item.content}</Text>
            </LinearGradient>
          ) : (
            <View style={[styles.bubble, styles.theirs, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
              <Text style={[typography.body, { color: c.text }]} selectable>{item.content}</Text>
            </View>
          )}
          {item.attachments?.map(renderAttachment)}
        </View>
        {mine ? <Avatar name={user?.fullName ?? ''} uri={user?.avatarUrl} size={34} /> : null}
      </View>
    );
  };

  const configured = status?.configured;

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <View style={{ width: 40 }} />
          <View style={{ alignItems: 'center' }}>
            <BotAvatar size={64} />
            <Text style={[typography.h2, { color: c.text, marginTop: 6 }]} accessibilityRole="header">Assistant Tariqi</Text>
            <Text style={[typography.small, { color: c.accent }]}>
              {configured ? 'Votre assistant intelligent' : 'Assistant intelligent'}
            </Text>
          </View>
          <Pressable onPress={newConversation} hitSlop={10} style={{ width: 40, alignItems: 'flex-end' }}
            accessibilityRole="button" accessibilityLabel="Nouvelle conversation" disabled={!configured}>
            <Ionicons name="create-outline" size={24} color={configured ? c.text : c.textSecondary} />
          </Pressable>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
          <View style={[styles.panel, { backgroundColor: c.mode === 'dark' ? 'rgba(8,4,16,0.78)' : c.backgroundAlt, borderColor: c.border }]}>
            {loadingHistory ? (
              <LoadingView message="Connexion à l'assistant…" />
            ) : statusError ? (
              <EmptyState icon="cloud-offline-outline" tone="error" title="Assistant injoignable" message={statusError} />
            ) : !configured ? (
              <EmptyState icon="construct-outline" tone="info" title="Assistant IA non configuré"
                message={`${status?.message ?? ''} Ajoutez la clé ANTHROPIC_API_KEY dans la configuration du backend pour l'activer.`} />
            ) : (
              <FlatList
                ref={listRef}
                data={messages}
                keyExtractor={(m) => String(m.id)}
                renderItem={renderItem}
                contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl }}
                onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
                ListHeaderComponent={
                  <View style={styles.msgRow}>
                    <BotAvatar size={34} />
                    <View style={[styles.bubble, styles.theirs, { marginHorizontal: 8, maxWidth: '80%', backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
                      <Text style={[typography.body, { color: c.text }]}>
                        Bonjour {firstName(user?.fullName ?? '')} ! 👋 Comment puis-je vous aider aujourd'hui ?
                      </Text>
                    </View>
                  </View>
                }
                ListFooterComponent={
                  sending ? (
                    <View style={styles.msgRow}>
                      <BotAvatar size={34} />
                      <View style={[styles.bubble, styles.theirs, { marginHorizontal: 8, backgroundColor: c.surfaceElevated, borderColor: c.border, flexDirection: 'row', alignItems: 'center' }]}>
                        <ActivityIndicator size="small" color={c.primary} />
                        <Text style={[typography.small, { color: c.textSecondary, marginLeft: 8 }]}>L'assistant consulte les données…</Text>
                      </View>
                    </View>
                  ) : undefined
                }
              />
            )}
          </View>

          {configured ? (
            <View style={[styles.composer, { backgroundColor: c.mode === 'dark' ? 'rgba(8,4,16,0.94)' : c.surface, borderColor: c.border }]}>
              {error ? <StatusBanner tone="danger" message={error} /> : null}
              <FlatList
                horizontal
                data={SUGGESTIONS}
                keyExtractor={(s) => s}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}
                renderItem={({ item }) => (
                  <Pressable onPress={() => send(item)} disabled={sending}
                    style={[styles.suggestion, { borderColor: c.primary, backgroundColor: `${c.primary}14` }]} accessibilityRole="button">
                    <Text style={{ color: c.primary, fontFamily: fonts.semibold, fontSize: 13 }}>{item}</Text>
                  </Pressable>
                )}
              />
              <View style={[styles.inputRow, { backgroundColor: c.inputBackground, borderColor: c.border }]}>
                <TextInput
                  value={input}
                  onChangeText={setInput}
                  placeholder="Posez votre question…"
                  placeholderTextColor={c.textSecondary}
                  style={[styles.input, { color: c.text }]}
                  multiline
                  maxLength={2000}
                  accessibilityLabel="Message pour l'assistant"
                />
                <Pressable onPress={() => send(input)} disabled={!input.trim() || sending}
                  style={[styles.send, { backgroundColor: input.trim() && !sending ? c.primary : c.border }]}
                  accessibilityRole="button" accessibilityLabel="Envoyer">
                  <Ionicons name="send" size={18} color="#fff" />
                </Pressable>
              </View>
              <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center', marginTop: 6 }]}>
                Réponses générées par IA à partir des données TARIQI. Vérifiez la signalisation sur place.
              </Text>
            </View>
          ) : null}
          <View style={{ height: 66 + Math.max(insets.bottom, 10) }} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  panel: { flex: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: spacing.sm, overflow: 'hidden' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: spacing.md },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg },
  mine: { borderBottomRightRadius: 6 },
  theirs: { borderBottomLeftRadius: 6, borderWidth: 1 },
  attachment: { flexDirection: 'row', alignItems: 'center', marginTop: 6, padding: 10, borderRadius: radius.md, borderWidth: 1 },
  parkingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  pBadge: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  pText: { color: '#fff', fontFamily: fonts.extrabold, fontSize: 12 },
  composer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  suggestion: { paddingHorizontal: 14, height: 34, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', borderRadius: 24, borderWidth: 1, paddingLeft: 16, paddingRight: 6, paddingVertical: 6 },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 15, maxHeight: 110, paddingVertical: 8 },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
