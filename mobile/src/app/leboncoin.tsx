import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Badge, Button, Card, Field, Notice, Row, Screen, SectionTitle, Txt } from '../components/ui';
import { DEFAULT_LBC_LINKS } from '../constants';
import { getSetting, setSetting } from '../db/repo';
import { LBC_CAPABILITIES, LBC_CAPABILITY_ROWS, LbcLinks, getLbcLinks, isLbcAdUrl, openLbc, setLbcLinks } from '../lib/leboncoin';
import { colors } from '../theme';

export default function LeboncoinIntegration() {
  const db = useSQLiteContext();
  const [links, setLinks] = useState<LbcLinks>(DEFAULT_LBC_LINKS);
  const [profile, setProfile] = useState('');
  const [savedProfile, setSavedProfile] = useState('');

  useEffect(() => {
    getLbcLinks(db).then(setLinks);
    getSetting(db, 'lbc_profile_url').then((p) => {
      setProfile(p);
      setSavedProfile(p);
    });
  }, [db]);

  const saveProfile = async () => {
    if (profile.trim() && !isLbcAdUrl(profile)) return Alert.alert('Lien invalide', 'Collez le lien de votre page vendeur leboncoin.fr.');
    await setSetting(db, 'lbc_profile_url', profile.trim());
    setSavedProfile(profile.trim());
  };

  const disconnect = () =>
    Alert.alert(
      'Dissocier le compte Leboncoin',
      "Le lien de votre page vendeur sera oublié par l'app. Aucun identifiant Leboncoin n'étant stocké, il n'y a rien d'autre à supprimer. Pour vous déconnecter de Leboncoin lui-même, faites-le dans l'app Leboncoin.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Dissocier',
          style: 'destructive',
          onPress: async () => {
            await setSetting(db, 'lbc_profile_url', '');
            setProfile('');
            setSavedProfile('');
          },
        },
      ],
    );

  return (
    <Screen>
      <Notice tone="warning" icon="alert-circle" title="Pas d'API Leboncoin ouverte aux vendeurs">
        Après vérification, Leboncoin ne propose pas d'API publique permettant à un vendeur de connecter un outil tiers à son compte pour publier, lire les annonces ou gérer la messagerie. Ses conditions d'utilisation et son robots.txt interdisent l'accès automatisé (robots, extraction de données) sans autorisation écrite.
      </Notice>
      <Txt variant="small" color={colors.textDim}>
        L'app ne contourne donc aucune protection : elle ne vous demande jamais votre mot de passe Leboncoin et ne simule aucune synchronisation. Elle prépare tout pour que chaque action dans Leboncoin ne prenne que quelques secondes.
      </Txt>

      <SectionTitle>Ce qui est possible</SectionTitle>
      {LBC_CAPABILITY_ROWS.map((r) => (
        <Card key={r.key} style={{ gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="h3" style={{ flex: 1 }}>{r.label}</Txt>
            {LBC_CAPABILITIES[r.key] ? <Badge label="Automatique" tone="success" /> : <Badge label="Mode assisté" tone="warning" />}
          </Row>
          <Row style={{ alignItems: 'flex-start' }}>
            <Ionicons name="arrow-forward" size={14} color={colors.red} style={{ marginTop: 3 }} />
            <Txt variant="small" color={colors.textDim} style={{ flex: 1 }}>{r.alternative}</Txt>
          </Row>
        </Card>
      ))}

      <SectionTitle>Votre compte vendeur</SectionTitle>
      <Field
        label="Lien de votre page vendeur Leboncoin"
        value={profile}
        onChangeText={setProfile}
        placeholder="https://www.leboncoin.fr/…"
        autoCapitalize="none"
        keyboardType="url"
        hint="Simple raccourci vers votre boutique. Ce n'est pas une connexion."
      />
      <Row>
        <Button label="Enregistrer" icon="link" small onPress={saveProfile} />
        {savedProfile ? <Button label="Ouvrir" icon="open-outline" variant="secondary" small onPress={() => openLbc(savedProfile)} /> : null}
        {savedProfile ? <Button label="Dissocier" icon="unlink" variant="danger" small onPress={disconnect} /> : null}
      </Row>

      <SectionTitle>Raccourcis Leboncoin</SectionTitle>
      <Txt variant="small" color={colors.textMute}>Si Leboncoin change ses adresses, corrigez-les ici.</Txt>
      <Field label="Déposer une annonce" value={links.deposit} onChangeText={(v) => setLinks({ ...links, deposit: v })} autoCapitalize="none" />
      <Field label="Messagerie" value={links.messages} onChangeText={(v) => setLinks({ ...links, messages: v })} autoCapitalize="none" />
      <Field label="Mon compte" value={links.account} onChangeText={(v) => setLinks({ ...links, account: v })} autoCapitalize="none" />
      <Row>
        <Button
          label="Enregistrer les liens"
          small
          onPress={async () => {
            if (![links.deposit, links.messages, links.account].every(isLbcAdUrl)) return Alert.alert('Lien invalide', 'Les liens doivent commencer par https://www.leboncoin.fr/');
            await setLbcLinks(db, links);
            Alert.alert('Enregistré');
          }}
        />
        <Button label="Réinitialiser" variant="ghost" small onPress={() => setLinks(DEFAULT_LBC_LINKS)} />
      </Row>

      <SectionTitle>Aller plus loin (officiellement)</SectionTitle>
      <View style={{ gap: 8 }}>
        <Txt variant="small" color={colors.textDim}>
          • Demander à Leboncoin (service Pro / partenariats) un accès d'intégration pour éditeur de logiciel.{'\n'}
          • Activer la vente e-commerce Leboncoin via un intégrateur certifié du réseau Octopia (Cdiscount), qui diffuse un catalogue produits.{'\n'}
          • Si un accès est obtenu, l'app est prête : il suffit d'ajouter le connecteur côté serveur.
        </Txt>
      </View>
    </Screen>
  );
}
