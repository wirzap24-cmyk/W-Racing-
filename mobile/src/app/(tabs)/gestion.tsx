import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OrderRow } from '../../components/OrderRow';
import { Chip, EmptyState, Fab, ListItem, Notice, SearchBar, Stat, Txt } from '../../components/ui';
import { Client, Order, OrderFilter, getOrderStats, listClients, listOrders } from '../../db/repo';
import { euros } from '../../lib/format';
import { useFocusData } from '../../lib/useData';
import { colors, space } from '../../theme';

type Tab = OrderFilter | 'clients';

export default function Commandes() {
  const [tab, setTab] = useState<Tab>('open');
  const [search, setSearch] = useState('');

  const { data } = useFocusData(
    async (db) => {
      const stats = await getOrderStats(db);
      const rows: (Order | Client)[] = tab === 'clients' ? await listClients(db, search) : await listOrders(db, tab, search);
      return { stats, rows };
    },
    [tab, search],
  );

  const s = data?.stats;
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'open', label: 'À traiter', count: s ? s.to_ship + s.waiting_payment + s.disputes : undefined },
    { key: 'late', label: 'En retard', count: s?.late },
    { key: 'transit', label: 'En transit', count: s?.transit },
    { key: 'done', label: 'Terminées' },
    { key: 'demandes', label: 'Demandes', count: s?.demandes },
    { key: 'annulees', label: 'Annulées' },
    { key: 'all', label: 'Toutes' },
    { key: 'clients', label: 'Clients' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <FlatList
        data={data?.rows ?? []}
        keyExtractor={(r) => `${tab}-${r.id}`}
        contentContainerStyle={{ padding: space.lg, gap: 10, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: 4 }}>
            <Txt variant="h1">Commandes</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Stat label="Colis à expédier" value={s?.to_ship ?? '–'} icon="cube" accent onPress={() => setTab('open')} />
              <Stat label="En retard" value={s?.late ?? '–'} icon="alarm" onPress={() => setTab('late')} />
              <Stat label="En transit" value={s?.transit ?? '–'} icon="paper-plane" onPress={() => setTab('transit')} />
              <Stat label={`Ventes du mois · ${s?.month_sales ?? 0}`} value={euros(s?.month_revenue ?? 0)} icon="trophy" onPress={() => setTab('done')} />
            </View>
            {s && s.late > 0 && tab !== 'late' ? (
              <Notice tone="red" icon="alarm" title={`${s.late} commande(s) en retard`}>
                La date limite d'envoi est dépassée. Expédiez vite ou prévenez l'acheteur (message « Petit retard »).
              </Notice>
            ) : null}
            {s && s.money_pending > 0 ? (
              <Txt variant="small" color={colors.textDim}>{`💶 ${euros(s.money_pending)} payés, en attente de confirmation de réception.`}</Txt>
            ) : null}
            <FlatList
              horizontal
              data={tabs}
              keyExtractor={(t) => t.key}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item }) => <Chip label={item.label} count={item.count} selected={tab === item.key} onPress={() => setTab(item.key)} />}
            />
            <SearchBar value={search} onChangeText={setSearch} placeholder={tab === 'clients' ? 'Rechercher un client…' : 'Pièce, client, n° de suivi…'} />
          </View>
        }
        ListEmptyComponent={
          data ? (
            <EmptyState
              icon={tab === 'clients' ? 'people-outline' : 'receipt-outline'}
              title={tab === 'clients' ? 'Aucun client' : tab === 'open' ? 'Tout est à jour 🏁' : 'Rien ici'}
              text={
                tab === 'clients'
                  ? 'Créez une fiche depuis une conversation ou avec le bouton +.'
                  : "Une vente sur Leboncoin ? Créez la commande avec le bouton +, ou depuis l'annonce (« Vendue ») ou la conversation."
              }
            />
          ) : undefined
        }
        renderItem={({ item }) => (tab === 'clients' ? <ClientRow c={item as Client} /> : <OrderRow o={item as Order} />)}
      />
      <Fab
        label={tab === 'clients' ? 'Client' : tab === 'demandes' ? 'Demande' : 'Commande'}
        onPress={() =>
          tab === 'clients'
            ? router.push('/client/new')
            : router.push({ pathname: '/commande/[id]', params: { id: 'new', kind: tab === 'demandes' ? 'demande' : 'commande' } })
        }
      />
    </SafeAreaView>
  );
}

function ClientRow({ c }: { c: Client }) {
  return (
    <ListItem
      title={c.name}
      subtitle={[c.lbc_pseudo, c.city, c.phone].filter(Boolean).join(' · ') || '—'}
      onPress={() => router.push(`/client/${c.id}`)}
    />
  );
}
