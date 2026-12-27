import type { NavigatorScreenParams } from '@react-navigation/native';
import type { LatLng } from '../types';

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { email?: string } | undefined;
};

export type TabParamList = {
  Home: undefined;
  Map: { focus?: LatLng & { reportId?: number } } | undefined;
  Report: { quick?: boolean; latitude?: number; longitude?: number } | undefined;
  Assistant: { prompt?: string } | undefined;
  Profile: undefined;
};

export type SearchTarget = 'destination' | 'origin' | 'favorite';

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Search: { target: SearchTarget };
  Route: { autoPlan?: boolean } | undefined;
  Navigation: undefined;
  Alerts: undefined;
  IncidentDetail: { reportId: number };
  Parkings: { latitude?: number; longitude?: number; label?: string } | undefined;
  EditProfile: undefined;
  TripHistory: undefined;
  Favorites: undefined;
  MyReports: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface RootParamList extends MainStackParamList {}
  }
}
