import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LockGate } from '../components/LockGate';
import { DB_NAME, initDatabase } from '../db/schema';
import '../lib/reminders';
import { colors } from '../theme';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: colors.red, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border },
};

function Loading() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.red} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <LockGate>
          <Suspense fallback={<Loading />}>
            <SQLiteProvider databaseName={DB_NAME} onInit={initDatabase} useSuspense>
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.bg },
                  headerTintColor: colors.white,
                  headerTitleStyle: { fontWeight: '800' },
                  headerShadowVisible: false,
                  contentStyle: { backgroundColor: colors.bg },
                  headerBackButtonDisplayMode: 'minimal',
                  animation: 'slide_from_right',
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="annonce/edit" options={{ title: 'Nouvelle annonce', presentation: 'modal', animation: 'slide_from_bottom' }} />
                <Stack.Screen name="annonce/[id]" options={{ title: 'Annonce' }} />
                <Stack.Screen name="conversation/new" options={{ title: 'Nouvelle conversation', presentation: 'modal', animation: 'slide_from_bottom' }} />
                <Stack.Screen name="conversation/[id]" options={{ title: 'Conversation' }} />
                <Stack.Screen name="produit/[id]" options={{ title: 'Produit' }} />
                <Stack.Screen name="client/[id]" options={{ title: 'Client' }} />
                <Stack.Screen name="commande/[id]" options={{ title: 'Commande' }} />
                <Stack.Screen name="reglages" options={{ title: 'Réglages' }} />
                <Stack.Screen name="leboncoin" options={{ title: 'Intégration Leboncoin' }} />
                <Stack.Screen name="reponses" options={{ title: 'Réponses rapides' }} />
                <Stack.Screen name="modeles" options={{ title: 'Modèles de description' }} />
              </Stack>
            </SQLiteProvider>
          </Suspense>
        </LockGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
