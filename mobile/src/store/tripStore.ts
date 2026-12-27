import { create } from 'zustand';
import type { NamedPoint, RouteOption, TravelMode } from '../types';

/** Itinéraire sélectionné, transmis du planificateur à l'écran de navigation GPS. */
interface TripState {
  origin: NamedPoint | null;
  destination: NamedPoint | null;
  mode: TravelMode;
  option: RouteOption | null;
  setDestination: (d: NamedPoint | null) => void;
  setOrigin: (o: NamedPoint | null) => void;
  setMode: (m: TravelMode) => void;
  select: (option: RouteOption) => void;
  replaceOption: (option: RouteOption) => void;
  reset: () => void;
}

export const useTripStore = create<TripState>((set) => ({
  origin: null,
  destination: null,
  mode: 'CAR',
  option: null,
  setDestination: (destination) => set({ destination }),
  setOrigin: (origin) => set({ origin }),
  setMode: (mode) => set({ mode }),
  select: (option) => set({ option }),
  replaceOption: (option) => set({ option }),
  reset: () => set({ option: null }),
}));
