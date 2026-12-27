import { api } from './api';
import { API_URL } from '../utils/config';
import type { ParkingList, Place, SystemIntegrations, TrafficSummary, Weather } from '../types';

export const trafficService = {
  summary: async () => (await api.get<TrafficSummary>('/traffic/summary')).data,

  /** Gabarit d'URL des tuiles de trafic (proxy serveur, la clé TomTom reste côté backend). */
  tileUrlTemplate: `${API_URL}/api/traffic/tiles/{z}/{x}/{y}.png`,

  integrations: async () => (await api.get<SystemIntegrations>('/system/integrations')).data,

  weather: async (lat: number, lng: number) => (await api.get<Weather>('/weather', { params: { lat, lng } })).data,

  searchPlaces: async (q: string, lat?: number, lng?: number) =>
    (await api.get<Place[]>('/places/search', { params: { q, lat, lng } })).data,

  reverse: async (lat: number, lng: number) => (await api.get<Place>('/places/reverse', { params: { lat, lng } })).data,

  parkings: async (lat: number, lng: number, radius = 1500) =>
    (await api.get<ParkingList>('/places/parkings', { params: { lat, lng, radius } })).data,
};
