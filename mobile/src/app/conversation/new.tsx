import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ClientPicker, ListingPicker } from '../../components/Pickers';
import { Button, Card, Field, Notice, Row, Screen, Txt } from '../../components/ui';
import { Client, Listing, createConversation } from '../../db/repo';
import { colors } from '../../theme';

export default function NewConversation() {
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [listing, setListing] = useState<Listing | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [pick, setPick] = useState<'listing' | 'client' | null>(null);

  const paste = async () => {
    const t = await Clipboard.getStringAsync();
    if (t) setMessage(t);
  };

  const create = async () => {
    const buyer = name.trim() || client?.lbc_pseudo || client?.name;
    if (!buyer) return Alert.alert('Nom manquant', "Indiquez le pseudo Leboncoin de l'acheteur.");
    const id = await createConversation(db, { buyer_name: buyer, listing_id: listing?.id ?? null, client_id: client?.id ?? null, firstMessage: message });
    router.replace(`/conversation/${id}`);
  };

  return (
    <Screen>
      <Notice tone="info" title="Comment ça marche">
        Dans la messagerie Leboncoin, appuyez longuement sur le message de l'acheteur → Copier. Revenez ici et collez-le. Rien n'est lu automatiquement dans votre compte.
      </Notice>
      <Field label="Pseudo de l'acheteur" value={name} onChangeText={setName} placeholder="Ex. : Kevin13" autoCapitalize="words" />
      <Field label="Message reçu" value={message} onChangeText={setMessage} multiline placeholder="Bonjour, la pièce est toujours dispo ?" />
      <Button label="Coller le presse-papiers" icon="clipboard-outline" variant="secondary" small onPress={paste} />

      <Card onPress={() => setPick('listing')}>
        <Txt variant="small" color={colors.textDim}>Annonce concernée</Txt>
        <Txt variant="h3">{listing ? listing.title : 'Choisir une annonce (facultatif)'}</Txt>
      </Card>
      <Card onPress={() => setPick('client')}>
        <Txt variant="small" color={colors.textDim}>Fiche client</Txt>
        <Txt variant="h3">{client ? client.name : 'Lier un client existant (facultatif)'}</Txt>
      </Card>

      <Row>
        <Button label="Créer la conversation" icon="checkmark" onPress={create} style={{ flex: 1 }} />
      </Row>

      <ListingPicker visible={pick === 'listing'} onClose={() => setPick(null)} onPick={setListing} />
      <ClientPicker visible={pick === 'client'} onClose={() => setPick(null)} onPick={setClient} />
    </Screen>
  );
}
