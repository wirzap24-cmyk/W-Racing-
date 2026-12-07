import { Ionicons } from '@expo/vector-icons';
import Tabs from 'expo-router/tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import { colors } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon =
  (name: IconName, active: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => <Ionicons name={focused ? active : name} size={size} color={color as string} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: colors.textMute,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('speedometer-outline', 'speedometer') }} />
      <Tabs.Screen name="annonces" options={{ title: 'Annonces', tabBarIcon: icon('pricetags-outline', 'pricetags') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon('chatbubbles-outline', 'chatbubbles') }} />
      <Tabs.Screen name="catalogue" options={{ title: 'Catalogue', tabBarIcon: icon('cube-outline', 'cube') }} />
      <Tabs.Screen name="gestion" options={{ title: 'Gestion', tabBarIcon: icon('briefcase-outline', 'briefcase') }} />
    </Tabs>
  );
}
