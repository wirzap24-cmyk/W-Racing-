import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Alert, Switch } from 'react-native';
import { Logo } from '../components/Logo';
import { Badge, Button, Card, Field, ListItem, Notice, Row, Screen, SectionTitle, Txt } from '../components/ui';
import { getSetting, setSetting, wipeAllData } from '../db/repo';
import { pingServer } from '../lib/ai';
import { clearServerConfig, getBiometricLock, getServerConfig, setBiometricLock, setServerConfig } from '../lib/config';
import { colors } from '../theme';

export default function Settings() {
  const db = useSQLiteContext();
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [bio, setBio] = useState(false);
  const [refreshDays, setRefreshDays] = useState('7');
  const [shipDays, setShipDays] = useState('3');

  useEffect(() => {
    getServerConfig().then((c) => {
      setUrl(c.url);
      setHasToken(!!c.token);
    });
    getBiometricLock().then(setBio);
    getSetting(db, 'refresh_days', '7').then(setRefreshDays);
    getSetting(db, 'ship_days', '3').then(setShipDays);
  }, [db]);

  const saveServer = async () => {
    const u = url.trim();
    if (!/^https:\/\//.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.)/.test(u)) {
      return Alert.alert('Adresse invalide', "Utilisez une adresse https:// (http:// n'est accepté que sur le réseau local, pour les tests).");
    }
    if (!token && !hasToken) return Alert.alert('Jeton manquant', "Saisissez le jeton d'accès défini sur le serveur (APP_TOKEN).");
    await setServerConfig(u, token);
    setToken('');
    setHasToken(true);
    test();
  };

  const test = async () => {
    setTesting(true);
    setStatus(await pingServer());
    setTesting(false);
  };

  const toggleBio = async (on: boolean) => {
    if (on) {
      const [hw, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
      if (!hw || !enrolled) return Alert.alert('Indisponible', "Configurez Face ID / Touch ID ou un code sur le téléphone d'abord.");
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Activer le verrouillage' });
      if (!r.success) return;
    }
    await setBiometricLock(on);
    setBio(on);
  };

  const wipe = () =>
    Alert.alert('Effacer toutes les données ?', 'Annonces, catalogue, clients, conversations et commandes seront supprimés de ce téléphone. Action irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Tout effacer', style: 'destructive', onPress: async () => { await wipeAllData(db); Alert.alert('Données effacées'); } },
    ]);

  return (
    <Screen>
      <Row style={{ justifyContent: 'center', paddingVertical: 8 }}>
        <Logo size={56} />
      </Row>

      <SectionTitle>Leboncoin</SectionTitle>
      <ListItem title="Intégration Leboncoin" subtitle="Mode assisté · ce qui est possible et pourquoi" onPress={() => router.push('/leboncoin')} right={<Badge label="Assisté" tone="warning" />} />

      <SectionTitle>Contenus WR Racing</SectionTitle>
      <ListItem title="Réponses rapides" subtitle="Personnaliser les messages enregistrés" onPress={() => router.push('/reponses')} />
      <ListItem title="Modèles de description" subtitle="Textes types par catégorie de pièce" onPress={() => router.push('/modeles')} />
      <Field
        label="Rappeler de remonter une annonce après (jours)"
        value={refreshDays}
        onChangeText={setRefreshDays}
        onEndEditing={() => setSetting(db, 'refresh_days', String(Math.max(1, parseInt(refreshDays, 10) || 7)))}
        keyboardType="number-pad"
      />
      <Field
        label="Délai d'envoi par défaut d'une commande (jours)"
        hint="Date limite proposée à la création d'une commande. Vérifiez le délai imposé par Leboncoin pour l'envoi sécurisé."
        value={shipDays}
        onChangeText={setShipDays}
        onEndEditing={() => setSetting(db, 'ship_days', String(Math.max(0, parseInt(shipDays, 10) || 3)))}
        keyboardType="number-pad"
      />

      <SectionTitle>Assistant IA</SectionTitle>
      <Txt variant="small" color={colors.textDim}>
        L'IA fonctionne via le serveur WR Racing (dossier « server »), qui détient la clé d'API. L'app ne stocke qu'un jeton d'accès, dans le trousseau sécurisé du téléphone.
      </Txt>
      <Field label="Adresse du serveur" value={url} onChangeText={setUrl} placeholder="https://ia.wr-racing.fr" autoCapitalize="none" keyboardType="url" />
      <Field
        label="Jeton d'accès"
        value={token}
        onChangeText={setToken}
        placeholder={hasToken ? '•••••••• (enregistré – laisser vide pour conserver)' : 'APP_TOKEN du serveur'}
        secureTextEntry
        autoCapitalize="none"
      />
      <Row>
        <Button label="Enregistrer" icon="save-outline" small onPress={saveServer} />
        <Button label="Tester" icon="pulse" variant="secondary" small onPress={test} loading={testing} />
        {hasToken ? (
          <Button
            label="Oublier"
            variant="danger"
            small
            onPress={async () => {
              await clearServerConfig();
              setUrl('');
              setHasToken(false);
              setStatus(null);
            }}
          />
        ) : null}
      </Row>
      {status ? <Badge label={status.message} tone={status.ok ? 'success' : 'red'} /> : null}

      <SectionTitle>Sécurité & données</SectionTitle>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="h3" style={{ flex: 1 }}>Verrouillage Face ID / Touch ID</Txt>
          <Switch value={bio} onValueChange={toggleBio} trackColor={{ true: colors.red, false: colors.border }} />
        </Row>
        <Txt variant="small" color={colors.textDim}>Demande une authentification à l'ouverture et après 1 minute en arrière-plan.</Txt>
      </Card>
      <Notice tone="success" icon="lock-closed" title="Données protégées">
        Les données (clients, messages, catalogue) restent sur ce téléphone, dans une base chiffrée (SQLCipher) dont la clé est dans le trousseau sécurisé. Aucun identifiant Leboncoin n'est demandé ni stocké. Le contenu n'est envoyé au serveur IA que lorsque vous appuyez sur un bouton IA.
      </Notice>
      <Button label="Effacer toutes les données" icon="trash-outline" variant="danger" onPress={wipe} />

      <Txt variant="tiny" color={colors.textMute} style={{ textAlign: 'center' }}>{`WR Racing Manager v${Constants.expoConfig?.version ?? '1.0.0'} – usage interne WR Racing`}</Txt>
    </Screen>
  );
}
