import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Chip, EmptyState, Fab, ListItem, Thumb, Txt } from '../../components/ui';
import { LISTING_STATUS, ListingStatus } from '../../constants';
import { listListings } from '../../db/repo';
import { euros } from '../../lib/format';
import { useFocusData } from '../../lib/useData';
import { colors, space } from '../../theme';

const FILTERS: (ListingStatus | 'all')[] = ['all', 'brouillon', 'pret', 'publie', 'vendu', 'retire'];

export default function Annonces() {
  const [filter, setFilter] = useState<ListingStatus | 'all'>('all');
  const { data } = useFocusData((db) => listListings(db, filter === 'all' ? undefined : filter), [filter]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
        <Txt variant="h1">Annonces</Txt>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(f) => f}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Chip label={item === 'all' ? 'Toutes' : LISTING_STATUS[item].label} selected={filter === item} onPress={() => setFilter(item)} />
          )}
        />
      </View>
      <FlatList
        data={data ?? []}
        keyExtractor={(l) => String(l.id)}
        contentContainerStyle={{ padding: space.lg, gap: 10, paddingBottom: 120 }}
        ListEmptyComponent={
          data ? (
            <EmptyState
              icon="pricetags-outline"
              title="Aucune annonce"
              text="Créez une annonce à partir d'une photo ou d'une pièce du catalogue : l'IA rédige le titre et la description."
              action={{ label: 'Nouvelle annonce', onPress: () => router.push('/annonce/edit') }}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <ListItem
            title={item.title || 'Sans titre'}
            subtitle={`${euros(item.price_cents)} · ${item.condition} · ${item.category}`}
            left={<Thumb uri={item.photos[0]} />}
            right={<Badge label={LISTING_STATUS[item.status].label} tone={LISTING_STATUS[item.status].tone} />}
            onPress={() => router.push(`/annonce/${item.id}`)}
          />
        )}
      />
      <Fab label="Nouvelle annonce" onPress={() => router.push('/annonce/edit')} />
    </SafeAreaView>
  );
}
