import { Ionicons } from '@expo/vector-icons';
import Tabs from 'expo-router/tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import type { IconName } from '../../catalog';
import { colors } from '../../theme';

const icon =
  (name: IconName, active: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => <Ionicons name={focused ? active : name} size={size} color={color as string} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMute,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Aujourd’hui', tabBarIcon: icon('today-outline', 'today') }} />
      <Tabs.Screen name="programmes" options={{ title: 'Programmes', tabBarIcon: icon('compass-outline', 'compass') }} />
      <Tabs.Screen name="progres" options={{ title: 'Progrès', tabBarIcon: icon('stats-chart-outline', 'stats-chart') }} />
      <Tabs.Screen name="reglages" options={{ title: 'Réglages', tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
