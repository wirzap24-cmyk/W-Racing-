import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Linking from 'expo-linking';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Badge, Button, Field, ListItem, Row, Screen, SectionTitle } from '../../components/ui';
import { CONVERSATION_STATUS, ORDER_STATUS } from '../../constants';
import { Conversation, Order, deleteClient, getClient, saveClient } from '../../db/repo';
import { euros } from '../../lib/format';

export default function ClientScreen() {
  const db = useSQLiteContext();
  const nav = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const [f, setF] = useState({ name: '', lbc_pseudo: '', phone: '', email: '', city: '', notes: '' });
  const [orders, setOrders] = useState<Order[]>([]);
  const [convs, setConvs] = useState<Conversation[]>([]);

  useLayoutEffect(() => nav.setOptions({ title: isNew ? 'Nouveau client' : 'Client' }), [nav, isNew]);

  useEffect(() => {
    if (isNew) return;
    const cid = Number(id);
    getClient(db, cid).then((c) => c && setF({ name: c.name, lbc_pseudo: c.lbc_pseudo, phone: c.phone, email: c.email, city: c.city, notes: c.notes }));
    db.getAllAsync<Order>('SELECT * FROM orders WHERE client_id = ? ORDER BY updated_at DESC', cid).then(setOrders);
    db.getAllAsync<Conversation>('SELECT * FROM conversations WHERE client_id = ? ORDER BY last_message_at DESC', cid).then(setConvs);
  }, [db, id, isNew]);

  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  const save = async () => {
    if (!f.name.trim()) return Alert.alert('Nom manquant');
    await saveClient(db, { id: isNew ? undefined : Number(id), ...f, name: f.name.trim() });
    router.back();
  };

  const remove = () =>
    Alert.alert('Supprimer ce client ?', 'Ses commandes et conversations sont conservées sans lien.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteClient(db, Number(id)); router.back(); } },
    ]);

  return (
    <Screen>
      <Field label="Nom" value={f.name} onChangeText={set('name')} autoCapitalize="words" />
      <Field label="Pseudo Leboncoin" value={f.lbc_pseudo} onChangeText={set('lbc_pseudo')} />
      <Row>
        <Field label="Téléphone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" containerStyle={{ flex: 1 }} />
        <Field label="Ville" value={f.city} onChangeText={set('city')} containerStyle={{ flex: 1 }} />
      </Row>
      <Field label="E-mail" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Notes (moto, préférences…)" value={f.notes} onChangeText={set('notes')} multiline />
      {f.phone ? (
        <Row>
          <Button label="Appeler" icon="call" variant="secondary" small onPress={() => Linking.openURL(`tel:${f.phone.replace(/\s/g, '')}`)} />
          <Button label="SMS" icon="chatbox" variant="secondary" small onPress={() => Linking.openURL(`sms:${f.phone.replace(/\s/g, '')}`)} />
        </Row>
      ) : null}
      <Button label="Enregistrer" icon="checkmark" onPress={save} />

      {!isNew && (
        <>
          <SectionTitle action={{ label: '+ Commande', onPress: () => router.push({ pathname: '/commande/[id]', params: { id: 'new', clientId: id } }) }}>
            Commandes
          </SectionTitle>
          {orders.map((o) => (
            <ListItem
              key={o.id}
              title={o.title}
              subtitle={`${o.quantity} × ${euros(o.price_cents)}`}
              right={<Badge label={ORDER_STATUS[o.status].label} tone={ORDER_STATUS[o.status].tone} />}
              onPress={() => router.push(`/commande/${o.id}`)}
            />
          ))}
          <SectionTitle>Conversations</SectionTitle>
          {convs.map((c) => (
            <ListItem
              key={c.id}
              title={c.buyer_name}
              right={<Badge label={CONVERSATION_STATUS[c.status].label} tone={CONVERSATION_STATUS[c.status].tone} />}
              onPress={() => router.push(`/conversation/${c.id}`)}
            />
          ))}
          <Button label="Supprimer le client" icon="trash-outline" variant="danger" onPress={remove} />
        </>
      )}
    </Screen>
  );
}
