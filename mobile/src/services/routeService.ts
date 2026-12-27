import { api } from './api';
import type { LatLng, PageResponse, RouteKind, RoutePlan, TravelMode, Trip } from '../types';

export interface PositionSample {
  latitude: number;
  longitude: number;
  speedMps: number | null;
  heading: number | null;
  recordedAt: string;
}

export const routeService = {
  plan: async (origin: LatLng, destination: LatLng, mode: TravelMode) =>
    (
      await api.post<RoutePlan>(
        '/routes/plan',
        {
          originLat: origin.latitude,
          originLng: origin.longitude,
          destinationLat: destination.latitude,
          destinationLng: destination.longitude,
          mode,
        },
        { timeout: 45000 },
      )
    ).data,

  startTrip: async (input: {
    originLabel: string;
    origin: LatLng;
    destinationLabel: string;
    destination: LatLng;
    mode: TravelMode;
    routeKind: RouteKind;
    distanceMeters: number;
    plannedDurationSeconds: number;
  }) =>
    (
      await api.post<Trip>('/trips', {
        originLabel: input.originLabel,
        originLat: input.origin.latitude,
        originLng: input.origin.longitude,
        destinationLabel: input.destinationLabel,
        destinationLat: input.destination.latitude,
        destinationLng: input.destination.longitude,
        mode: input.mode,
        routeKind: input.routeKind,
        distanceMeters: input.distanceMeters,
        plannedDurationSeconds: input.plannedDurationSeconds,
      })
    ).data,

  sendPositions: async (tripId: number, positions: PositionSample[]) =>
    (await api.post<Trip>(`/trips/${tripId}/positions`, { positions })).data,

  finishTrip: async (tripId: number, status: 'TERMINE' | 'ANNULE') =>
    (await api.post<Trip>(`/trips/${tripId}/finish`, { status })).data,

  trips: async (page = 0, size = 20) =>
    (await api.get<PageResponse<Trip>>('/trips', { params: { page, size } })).data,

  track: async (tripId: number) => (await api.get<LatLng[]>(`/trips/${tripId}/track`)).data,
};
