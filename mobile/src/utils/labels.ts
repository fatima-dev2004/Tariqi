import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { AlertType, ReportCategory, ReportStatus, Severity, TrafficLevel, TravelMode } from '../types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const categoryMeta: Record<ReportCategory, { label: string; icon: IconName; color: string }> = {
  ACCIDENT: { label: 'Accident', icon: 'car-sport', color: '#FF3D9A' },
  EMBOUTEILLAGE: { label: 'Embouteillage', icon: 'car', color: '#FFC857' },
  TRAVAUX: { label: 'Travaux', icon: 'construct', color: '#36D9FF' },
  ROUTE_BLOQUEE: { label: 'Route bloquée', icon: 'remove-circle', color: '#8B5CF6' },
  DANGER: { label: 'Danger routier', icon: 'warning', color: '#FF617D' },
  AUTRE: { label: 'Autre', icon: 'ellipsis-horizontal', color: '#B697FF' },
};

export const alertTypeMeta: Record<AlertType, { label: string; icon: IconName }> = {
  ACCIDENT: { label: 'Accident', icon: 'car-sport' },
  ROUTE_BLOQUEE: { label: 'Route bloquée', icon: 'remove-circle' },
  TRAVAUX: { label: 'Travaux', icon: 'construct' },
  EMBOUTEILLAGE: { label: 'Embouteillage', icon: 'car' },
  DANGER: { label: 'Danger', icon: 'warning' },
  IMPORTANTE: { label: 'Importante', icon: 'megaphone' },
};

export const severityMeta: Record<Severity, { label: string; color: string }> = {
  FAIBLE: { label: 'Faible', color: '#39DCA4' },
  MOYENNE: { label: 'Moyenne', color: '#FFC857' },
  ELEVEE: { label: 'Élevée', color: '#FF8B69' },
  CRITIQUE: { label: 'Critique', color: '#FF617D' },
};

export const statusMeta: Record<ReportStatus, { label: string; color: string; icon: IconName }> = {
  EN_ATTENTE: { label: 'En attente de validation', color: '#FFC857', icon: 'time' },
  VALIDE: { label: 'Validé par la communauté', color: '#39DCA4', icon: 'checkmark-circle' },
  EN_COURS: { label: 'Prise en charge', color: '#8B5CF6', icon: 'sync-circle' },
  RESOLU: { label: 'Résolu', color: '#FF3D9A', icon: 'checkmark-done-circle' },
  REJETE: { label: 'Rejeté', color: '#FF617D', icon: 'close-circle' },
  EXPIRE: { label: 'Expiré', color: '#A99CBF', icon: 'hourglass' },
};

export const trafficMeta: Record<TrafficLevel, { label: string; icon: IconName }> = {
  FLUIDE: { label: 'Fluide', icon: 'car' },
  DENSE: { label: 'Dense', icon: 'car' },
  BLOQUE: { label: 'Bloqué', icon: 'car' },
};

export const modeMeta: Record<TravelMode, { label: string; icon: IconName }> = {
  CAR: { label: 'Voiture', icon: 'car' },
  FOOT: { label: 'À pied', icon: 'walk' },
  BIKE: { label: 'Vélo', icon: 'bicycle' },
};

/** Icône de manœuvre pour l'écran de navigation. */
export function maneuverIcon(type: string | null, modifier: string | null): IconName {
  if (type === 'arrive') return 'flag';
  if (type === 'roundabout' || type === 'rotary') return 'sync';
  if (modifier === 'uturn') return 'return-down-back';
  if (modifier?.includes('left')) return 'arrow-back';
  if (modifier?.includes('right')) return 'arrow-forward';
  return 'arrow-up';
}
