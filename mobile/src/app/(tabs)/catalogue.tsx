import { router } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Chip, EmptyState, Fab, ListItem, SearchBar, Thumb, Txt } from '../../components/ui';
import { PRODUCT_CATEGORIES } from '../../constants';
import { listProducts } from '../../db/repo';
import { euros } from '../../lib/format';
import { useFocusData } from '../../lib/useData';
import { colors, space } from '../../theme';

export default function Catalogue() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const { data } = useFocusData((db) => listProducts(db, search, category), [search, category]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
        <Txt variant="h1">Catalogue</Txt>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Nom, référence, compatibilité…" />
        <FlatList
          horizontal
          data={['Toutes', ...PRODUCT_CATEGORIES]}
          keyExtractor={(c) => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Chip
              label={item}
              selected={item === 'Toutes' ? !category : category === item}
              onPress={() => setCategory(item === 'Toutes' ? undefined : item)}
            />
          )}
        />
      </View>
      <FlatList
        data={data ?? []}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: space.lg, gap: 10, paddingBottom: 120 }}
        ListEmptyComponent={
          data ? (
            <EmptyState
              icon="cube-outline"
              title="Catalogue vide"
              text="Ajoutez vos pièces (faisceaux, cylindres, kits 50cc…) pour créer vos annonces en un geste."
              action={{ label: 'Ajouter une pièce', onPress: () => router.push('/produit/new') }}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <ListItem
            title={item.name}
            subtitle={`${item.reference ? item.reference + ' · ' : ''}${euros(item.price_cents)}${item.compatibility ? '\n' + item.compatibility : ''}`}
            left={<Thumb uri={item.photos[0]} />}
            right={<Badge label={item.stock > 0 ? `Stock ${item.stock}` : 'Rupture'} tone={item.stock > 0 ? 'success' : 'red'} />}
            onPress={() => router.push(`/produit/${item.id}`)}
          />
        )}
      />
      <Fab label="Pièce" onPress={() => router.push('/produit/new')} />
    </SafeAreaView>
  );
}
