import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Chip, EmptyState, Fab, ListItem, Row, SearchBar, Txt } from '../../components/ui';
import { CONVERSATION_STATUS, ConversationStatus } from '../../constants';
import { listConversations } from '../../db/repo';
import { relative } from '../../lib/format';
import { getLbcLinks, openLbc } from '../../lib/leboncoin';
import { useFocusData } from '../../lib/useData';
import { colors, space } from '../../theme';

type Filter = 'all' | 'unread' | ConversationStatus;
const FILTERS: Filter[] = ['all', 'unread', 'nouveau', 'interesse', 'negociation', 'en_cours', 'vendu', 'archive'];
const FILTER_LABEL: Record<Filter, string> = {
  all: 'Toutes',
  unread: 'À traiter',
  ...Object.fromEntries(Object.entries(CONVERSATION_STATUS).map(([k, v]) => [k, v.label])),
} as Record<Filter, string>;

export default function Messages() {
  const db = useSQLiteContext();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const { data } = useFocusData((db) => listConversations(db, { search, filter }), [search, filter]);
  const unreadCount = data?.filter((c) => c.unread > 0).length ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="h1">Messages</Txt>
          <Button label="Messagerie LBC" icon="open-outline" variant="secondary" small onPress={async () => openLbc((await getLbcLinks(db)).messages)} />
        </Row>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Rechercher un client, une annonce…" />
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(f) => f}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Chip label={FILTER_LABEL[item]} selected={filter === item} onPress={() => setFilter(item)} count={item === 'unread' && filter !== 'unread' ? unreadCount : undefined} />
          )}
        />
      </View>
      <FlatList
        data={data ?? []}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ padding: space.lg, gap: 10, paddingBottom: 120 }}
        ListEmptyComponent={
          data ? (
            <EmptyState
              icon="chatbubbles-outline"
              title="Aucune conversation"
              text="Leboncoin ne permet pas de récupérer vos messages automatiquement. Ajoutez une conversation en collant le message reçu : l'IA vous aide à répondre."
              action={{ label: 'Ajouter une conversation', onPress: () => router.push('/conversation/new') }}
            />
          ) : undefined
        }
        renderItem={({ item: c }) => (
          <ListItem
            unread={c.unread > 0}
            title={c.buyer_name}
            subtitle={`${c.listing_title ? '📌 ' + c.listing_title + '\n' : ''}${c.last_direction === 'out' ? 'Vous : ' : ''}${c.last_body ?? 'Aucun message'}`}
            right={
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Txt variant="tiny" color={colors.textMute}>{relative(c.last_message_at)}</Txt>
                <Badge label={CONVERSATION_STATUS[c.status].label} tone={CONVERSATION_STATUS[c.status].tone} />
              </View>
            }
            onPress={() => router.push(`/conversation/${c.id}`)}
          />
        )}
      />
      <Fab icon="add" label="Conversation" onPress={() => router.push('/conversation/new')} />
    </SafeAreaView>
  );
}
