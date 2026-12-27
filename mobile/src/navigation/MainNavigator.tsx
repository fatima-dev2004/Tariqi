import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { MainStackParamList, TabParamList } from './types';
import { TabBar } from '../components/TabBar';
import { HomeScreen } from '../screens/HomeScreen';
import { MapScreen } from '../screens/MapScreen';
import { ReportScreen } from '../screens/ReportScreen';
import { AssistantScreen } from '../screens/AssistantScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { RouteScreen } from '../screens/RouteScreen';
import { NavigationScreen } from '../screens/NavigationScreen';
import { AlertsScreen } from '../screens/AlertsScreen';
import { IncidentDetailScreen } from '../screens/IncidentDetailScreen';
import { ParkingScreen } from '../screens/ParkingScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { TripHistoryScreen } from '../screens/TripHistoryScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { MyReportsScreen } from '../screens/MyReportsScreen';
import { useLocationStore } from '../store/locationStore';
import { registerForPush } from '../services/notifications';
import { useRealtimeNotifications } from '../hooks/useRealtimeNotifications';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function Tabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Report" component={ReportScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function MainNavigator() {
  const startLocation = useLocationStore((s) => s.start);
  useRealtimeNotifications();

  useEffect(() => {
    startLocation();
    registerForPush().catch(() => undefined);
  }, [startLocation]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Search" component={SearchScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="Route" component={RouteScreen} />
      <Stack.Screen name="Navigation" component={NavigationScreen} options={{ gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="Alerts" component={AlertsScreen} />
      <Stack.Screen name="IncidentDetail" component={IncidentDetailScreen} />
      <Stack.Screen name="Parkings" component={ParkingScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="TripHistory" component={TripHistoryScreen} />
      <Stack.Screen name="Favorites" component={FavoritesScreen} />
      <Stack.Screen name="MyReports" component={MyReportsScreen} />
    </Stack.Navigator>
  );
}
