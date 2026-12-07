import { secureDelete, secureGet, secureSet } from './secure';

/**
 * Configuration sensible stockée dans le trousseau sécurisé (Keychain iOS / Keystore Android).
 * La clé de l'API IA n'est JAMAIS dans l'app : elle reste sur le serveur WR Racing.
 * L'app ne détient qu'un jeton d'accès à ce serveur.
 */
const K = {
  serverUrl: 'wr_server_url',
  serverToken: 'wr_server_token',
  biometric: 'wr_biometric_lock',
};

export async function getServerConfig() {
  const [url, token] = await Promise.all([
    secureGet(K.serverUrl),
    secureGet(K.serverToken),
  ]);
  return { url: url ?? '', token: token ?? '' };
}

export async function setServerConfig(url: string, token: string) {
  await secureSet(K.serverUrl, url.trim().replace(/\/+$/, ''));
  if (token) await secureSet(K.serverToken, token.trim());
}

export async function clearServerConfig() {
  await secureDelete(K.serverUrl);
  await secureDelete(K.serverToken);
}

export async function getBiometricLock() {
  return (await secureGet(K.biometric)) === '1';
}
export async function setBiometricLock(on: boolean) {
  await secureSet(K.biometric, on ? '1' : '0');
}
