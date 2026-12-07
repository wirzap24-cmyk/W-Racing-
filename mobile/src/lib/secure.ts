import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Accès au trousseau sécurisé (Keychain iOS / Keystore Android).
 * L'app est destinée au mobile : sur le web (aperçu de développement uniquement),
 * les valeurs sont gardées en mémoire et perdues au rechargement.
 */
const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';
const opts = isWeb ? undefined : { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function secureGet(key: string): Promise<string | null> {
  if (isWeb) return memory.get(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function secureSet(key: string, value: string): Promise<void> {
  if (isWeb) {
    memory.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, opts);
}

export async function secureDelete(key: string): Promise<void> {
  if (isWeb) {
    memory.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
