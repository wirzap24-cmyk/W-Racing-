import * as LocalAuthentication from 'expo-local-authentication';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { getBiometricLock } from '../lib/config';
import { colors } from '../theme';
import { Logo } from './Logo';
import { Button, Txt } from './ui';

/** Verrouille l'app (Face ID / Touch ID / code du téléphone) si l'option est activée dans Réglages. */
export function LockGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking');
  const lastBackground = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    const enabled = await getBiometricLock();
    if (!enabled) return setState('open');
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Déverrouiller WR Racing Manager',
      cancelLabel: 'Annuler',
    });
    setState(res.success ? 'open' : 'locked');
  }, []);

  useEffect(() => {
    unlock();
    const sub = AppState.addEventListener('change', async (s) => {
      if (s === 'background') lastBackground.current = Date.now();
      if (s === 'active' && lastBackground.current && Date.now() - lastBackground.current > 60_000) {
        lastBackground.current = null;
        if (await getBiometricLock()) {
          setState('locked');
          unlock();
        }
      }
    });
    return () => sub.remove();
  }, [unlock]);

  if (state === 'open') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 32 }}>
      <Logo size={72} />
      {state === 'locked' && (
        <>
          <Txt color={colors.textDim} style={{ textAlign: 'center' }}>
            Application verrouillée pour protéger les données de vos clients.
          </Txt>
          <Button label="Déverrouiller" icon="lock-open" onPress={unlock} />
        </>
      )}
    </View>
  );
}
