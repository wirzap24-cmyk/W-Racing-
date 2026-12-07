import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Chip, EmptyState, Fab, ListItem, SearchBar, Stat, Txt } from '../../components/ui';
import { ORDER_KINDS, ORDER_STATUS } from '../../constants';
import { Client, Order, listClients, listOrders } from '../../db/repo';
import { euros, relative } from '../../lib/format';
import { useFocusData } from '../../lib/useData';
import { colors, space } from '../../theme';

type Tab = 'preparer' | 'commandes' | 'demandes' | 'clients';
const TABS: { key: Tab; label: string }[] = [
  { key: 'preparer', label: 'À préparer' },
  { key: 'commandes', label: 'Commandes & ventes' },
  { key: 'demandes', label: 'Demandes' },
  { key: 'clients', label: 'Clients' },
];

export default function Gestion() {
  const [tab, setTab] = useState<Tab>('preparer');
  const [search, setSearch] = useState('');

  const { data } = useFocusData(
    async (db) => {
      const stats = await db.getFirstAsync<{ sales: number; revenue: number; sold: number; stock: number; prep: number }>(
        `SELECT
          (SELECT COUNT(*) FROM orders WHERE kind='commande' AND status IN ('expediee','livree')) AS sales,
          (SELECT IFNULL(SUM(price_cents*quantity),0) FROM orders WHERE kind='commande' AND status IN ('expediee','livree')) AS revenue,
          (SELECT IFNULL(SUM(quantity),0) FROM orders WHERE kind='commande' AND status IN ('expediee','livree')) AS sold,
          (SELECT IFNULL(SUM(stock),0) FROM products) AS stock,
          (SELECT COUNT(*) FROM orders WHERE status='a_preparer') AS prep`,
      );
      let rows: (Order | Client)[] = [];
      if (tab === 'clients') rows = await listClients(db, search);
      else {
        const all = await listOrders(db, tab === 'preparer' ? 'open' : undefined);
        const q = search.trim().toLowerCase();
        rows = all
          .filter((o) => (tab === 'demandes' ? o.kind === 'demande' : tab === 'commandes' ? o.kind === 'commande' : o.kind === 'commande'))
          .filter((o) => !q || o.title.toLowerCase().includes(q) || (o.client_name ?? '').toLowerCase().includes(q));
      }
      return { stats, rows };
    },
    [tab, search],
  );

  const s = data?.stats;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <FlatList
        data={data?.rows ?? []}
        keyExtractor={(r) => `${tab}-${r.id}`}
        contentContainerStyle={{ padding: space.lg, gap: 10, paddingBottom: 120 }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: 4 }}>
            <Txt variant="h1">Gestion</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Stat label={`Ventes · ${euros(s?.revenue ?? 0)}`} value={s?.sales ?? '–'} icon="trophy" accent />
              <Stat label="Commandes à préparer" value={s?.prep ?? '–'} icon="construct" onPress={() => setTab('preparer')} />
              <Stat label="Pièces vendues" value={s?.sold ?? '–'} icon="checkmark-done" />
              <Stat label="Pièces disponibles" value={s?.stock ?? '–'} icon="cube" onPress={() => router.push('/catalogue')} />
            </View>
            <FlatList
              horizontal
              data={TABS}
              keyExtractor={(t) => t.key}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item }) => <Chip label={item.label} selected={tab === item.key} onPress={() => setTab(item.key)} />}
            />
            <SearchBar value={search} onChangeText={setSearch} placeholder={tab === 'clients' ? 'Rechercher un client…' : 'Rechercher une commande…'} />
          </View>
        }
        ListEmptyComponent={
          data ? (
            <EmptyState
              icon={tab === 'clients' ? 'people-outline' : 'receipt-outline'}
              title={tab === 'clients' ? 'Aucun client' : 'Rien ici'}
              text={tab === 'clients' ? 'Créez une fiche depuis une conversation ou avec le bouton +.' : 'Ajoutez une commande ou une demande particulière avec le bouton +.'}
            />
          ) : undefined
        }
        renderItem={({ item }) =>
          tab === 'clients' ? (
            <ListItem
              title={(item as Client).name}
              subtitle={[(item as Client).lbc_pseudo, (item as Client).city, (item as Client).phone].filter(Boolean).join(' · ') || '—'}
              onPress={() => router.push(`/client/${item.id}`)}
            />
          ) : (
            <ListItem
              title={(item as Order).title}
              subtitle={`${(item as Order).client_name ?? 'Client non renseigné'} · ${(item as Order).quantity} × ${euros((item as Order).price_cents)} · ${relative((item as Order).updated_at)}`}
              right={
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Badge label={ORDER_STATUS[(item as Order).status].label} tone={ORDER_STATUS[(item as Order).status].tone} />
                  <Txt variant="tiny" color={colors.textMute}>{ORDER_KINDS[(item as Order).kind]}</Txt>
                </View>
              }
              onPress={() => router.push(`/commande/${item.id}`)}
            />
          )
        }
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
