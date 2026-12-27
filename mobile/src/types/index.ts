/** Types partagés : miroir exact des DTO exposés par le backend Spring Boot. */

export type ThemePreference = 'DARK' | 'LIGHT' | 'SYSTEM';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  themePreference: ThemePreference;
  notificationsEnabled: boolean;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
  user: User;
}

export interface ApiErrorBody {
  timestamp?: string;
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserStats {
  trips: number;
  totalDistanceKm: number;
  reports: number;
  validatedReports: number;
  favorites: number;
}

export interface Favorite {
  id: number;
  label: string;
  address: string | null;
  icon: string;
  latitude: number;
  longitude: number;
}

// ---- Signalements ----
export type ReportCategory = 'ACCIDENT' | 'EMBOUTEILLAGE' | 'TRAVAUX' | 'ROUTE_BLOQUEE' | 'DANGER' | 'AUTRE';
export type ReportStatus = 'EN_ATTENTE' | 'VALIDE' | 'EN_COURS' | 'RESOLU' | 'REJETE' | 'EXPIRE';
export type Severity = 'FAIBLE' | 'MOYENNE' | 'ELEVEE' | 'CRITIQUE';

export interface Report {
  id: number;
  category: ReportCategory;
  categoryLabel: string;
  description: string | null;
  address: string | null;
  photoUrl: string | null;
  status: ReportStatus;
  severity: Severity;
  confirmations: number;
  rejections: number;
  latitude: number;
  longitude: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  authorName: string;
  mine: boolean;
  myVote: 'CONFIRM' | 'REJECT' | null;
  distanceMeters: number | null;
}

export interface CreateReportInput {
  category: ReportCategory;
  description?: string;
  address?: string;
  severity?: Severity;
  latitude: number;
  longitude: number;
}

export interface ReportCategoryAlternative {
  category: ReportCategory;
  categoryLabel: string;
  score: number;
}

export interface ReportClassificationSuggestion {
  recommendedCategory: ReportCategory;
  categoryLabel: string;
  confidence: number;
  alternatives: ReportCategoryAlternative[];
  modelVersion: string;
  scoreMeaning: string;
}

// ---- Alertes ----
export type AlertType = 'ACCIDENT' | 'ROUTE_BLOQUEE' | 'TRAVAUX' | 'EMBOUTEILLAGE' | 'DANGER' | 'IMPORTANTE';

export interface Alert {
  id: number;
  type: AlertType;
  title: string;
  message: string;
  severity: Severity;
  address: string | null;
  radiusM: number;
  reportId: number | null;
  latitude: number;
  longitude: number;
  createdAt: string;
  expiresAt: string | null;
  read: boolean;
  distanceMeters: number | null;
}

export interface AlertList {
  alerts: Alert[];
  unreadCount: number;
}

// ---- Trafic, lieux, météo ----
export type TrafficLevel = 'FLUIDE' | 'DENSE' | 'BLOQUE';

export interface TrafficSummary {
  city: string;
  liveSource: 'TOMTOM' | 'NONE';
  liveConfigured: boolean;
  fluidPercent: number | null;
  densePercent: number | null;
  blockedPercent: number | null;
  sampledSegments: number | null;
  activeIncidentsByCategory: Record<string, number>;
  activeIncidents: number;
  updatedAt: string;
  note: string;
}

export interface Place {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  type: string | null;
  distanceMeters: number | null;
}

export interface Parking {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  capacity: number | null;
  fee: string | null;
  access: string | null;
  parkingType: string | null;
  distanceMeters: number;
  availability: string;
}

export interface ParkingList {
  parkings: Parking[];
  source: string;
  note: string;
}

export interface Weather {
  temperature: number;
  weatherCode: number;
  description: string;
  icon: string;
  observedAt: string;
  source: string;
}

export interface IntegrationState {
  configured: boolean;
  provider: string;
  detail: string;
}

export interface SystemIntegrations {
  city: { name: string; latitude: number; longitude: number };
  integrations: Record<'routing' | 'geocoding' | 'parkings' | 'weather' | 'liveTraffic' | 'ai' | 'mail' | 'push', IntegrationState>;
}

// ---- Itinéraires & trajets ----
export type TravelMode = 'CAR' | 'FOOT' | 'BIKE';
export type RouteKind = 'RAPIDE' | 'EQUILIBRE' | 'RECOMMANDE';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface RouteStep {
  instruction: string;
  maneuverType: string | null;
  modifier: string | null;
  roadName: string;
  distanceMeters: number;
  durationSeconds: number;
  latitude: number;
  longitude: number;
}

export interface RouteOption {
  kind: RouteKind;
  label: string;
  routeIndex: number;
  sameAsKind: RouteKind | null;
  durationSeconds: number;
  trafficDurationSeconds: number | null;
  distanceMeters: number;
  congestionLevel: TrafficLevel | null;
  congestionSource: string;
  incidentCount: number;
  incidents: { id: number; category: ReportCategory; severity: Severity; latitude: number; longitude: number }[];
  safetyScore: number;
  conditions: string;
  speedProfileKmh: number[];
  geometry: LatLng[];
  steps: RouteStep[];
}

export interface RoutePlan {
  mode: TravelMode;
  provider: string;
  liveTraffic: boolean;
  options: RouteOption[];
  generatedAt: string;
  note: string;
}

export interface Trip {
  id: number;
  originLabel: string;
  originLat: number;
  originLng: number;
  destinationLabel: string;
  destinationLat: number;
  destinationLng: number;
  mode: TravelMode;
  routeKind: RouteKind;
  distanceMeters: number;
  plannedDurationSeconds: number;
  travelledMeters: number;
  status: 'EN_COURS' | 'TERMINE' | 'ANNULE';
  startedAt: string;
  endedAt: string | null;
}

export interface NamedPoint extends LatLng {
  label: string;
}

// ---- Assistant IA ----
export interface RouteAttachment {
  type: 'ROUTE';
  destinationLabel: string;
  destinationLatitude: number;
  destinationLongitude: number;
  originLatitude: number;
  originLongitude: number;
  mode: TravelMode;
  kind: RouteKind;
  label: string;
  durationSeconds: number;
  distanceMeters: number;
}

export interface ParkingsAttachment {
  type: 'PARKINGS';
  items: Parking[];
}

export type ChatAttachment = RouteAttachment | ParkingsAttachment;

export interface ChatMessage {
  id: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  attachments: ChatAttachment[] | null;
  createdAt: string;
}

export interface ChatResponse {
  conversationId: number;
  userMessage: ChatMessage;
  reply: ChatMessage;
  toolsUsed: string[];
}

export interface AiStatus {
  configured: boolean;
  provider: string;
  model: string | null;
  message: string;
}

export interface Conversation {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface RealtimeEvent<T = unknown> {
  type: 'REPORT_CREATED' | 'REPORT_UPDATED' | 'ALERT_CREATED' | 'PONG';
  payload: T;
  at: string;
}
