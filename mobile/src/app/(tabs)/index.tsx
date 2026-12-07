import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Logo } from '../../components/Logo';
import { Badge, Button, Card, FadeIn, IconButton, ListItem, Notice, Row, Screen, SectionTitle, Stat, Thumb, Txt } from '../../components/ui';
import { CONVERSATION_STATUS } from '../../constants';
import { getDashboard, getSetting } from '../../db/repo';
import { daysSince, relative } from '../../lib/format';
import { useFocusData } from '../../lib/useData';
import { OrderRow } from '../../components/OrderRow';
import { colors } from '../../theme';

export default function Dashboard() {
  const { data } = useFocusData(async (db) => {
    const refreshDays = Number(await getSetting(db, 'refresh_days', '7')) || 7;
    return { ...(await getDashboard(db, refreshDays)), refreshDays };
  });

  return (
    <Screen edges={['top']}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Logo size={44} />
        <IconButton icon="settings-outline" label="Réglages" onPress={() => router.push('/reglages')} />
      </Row>

      <FadeIn>
        <Button label="Nouvelle annonce" icon="flash" onPress={() => router.push('/annonce/edit')} />
      </FadeIn>

      <FadeIn delay={60}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Annonces en ligne" value={data?.activeListings ?? '–'} icon="pricetags" accent onPress={() => router.push('/annonces')} />
          <Stat label="Messages à traiter" value={data?.unread ?? '–'} icon="chatbubble-ellipses" onPress={() => router.push('/messages')} />
          <Stat label="Ventes ce mois-ci" value={data?.salesMonth ?? '–'} icon="trophy" onPress={() => router.push('/gestion')} />
          <Stat label="Clients intéressés" value={data?.interested ?? '–'} icon="flame" onPress={() => router.push('/messages')} />
        </View>
      </FadeIn>

      {data && data.lateOrders > 0 ? (
        <FadeIn delay={100}>
          <Notice tone="red" icon="alarm" title={`${data.lateOrders} commande(s) en retard d'envoi`}>
            Ouvrez l'onglet Commandes pour expédier ou prévenir l'acheteur.
          </Notice>
        </FadeIn>
      ) : null}

      {data?.urgentOrders.length ? (
        <FadeIn delay={110} style={{ gap: 10 }}>
          <SectionTitle action={{ label: 'Tout voir', onPress: () => router.push('/gestion') }}>Commandes à expédier</SectionTitle>
          {data.urgentOrders.map((o) => (
            <OrderRow key={o.id} o={o} />
          ))}
        </FadeIn>
      ) : null}

      {data && (data.ordersToPrepare > 0 || data.drafts > 0) ? (
        <FadeIn delay={120}>
          <Row style={{ gap: 10 }}>
            {data.ordersToPrepare > 0 && (
              <Card style={{ flex: 1 }} onPress={() => router.push('/gestion')}>
                <Txt variant="h2">{data.ordersToPrepare}</Txt>
                <Txt variant="small" color={colors.textDim}>Colis à préparer / expédier</Txt>
              </Card>
            )}
            {data.drafts > 0 && (
              <Card style={{ flex: 1 }} onPress={() => router.push('/annonces')}>
                <Txt variant="h2">{data.drafts}</Txt>
                <Txt variant="small" color={colors.textDim}>Annonce(s) à publier</Txt>
              </Card>
            )}
          </Row>
        </FadeIn>
      ) : null}

      <FadeIn delay={160} style={{ gap: 10 }}>
        <SectionTitle>{`Annonces à remonter (+${data?.refreshDays ?? 7} j)`}</SectionTitle>
        {data?.toRefresh.length ? (
          data.toRefresh.map((l) => (
            <ListItem
              key={l.id}
              title={l.title || 'Sans titre'}
              subtitle={`En ligne depuis ${daysSince(l.published_at)} j · dernière remontée il y a ${daysSince(l.refreshed_at ?? l.published_at)} j`}
              left={<Thumb uri={l.photos[0]} size={44} />}
              onPress={() => router.push(`/annonce/${l.id}`)}
            />
          ))
        ) : (
          <Txt variant="small" color={colors.textMute}>Aucune annonce ancienne. La remontée se fait dans Leboncoin (option payante).</Txt>
        )}
      </FadeIn>

      <FadeIn delay={200} style={{ gap: 10 }}>
        <SectionTitle action={{ label: 'Tout voir', onPress: () => router.push('/messages') }}>Dernières conversations</SectionTitle>
        {data?.latest.length ? (
          data.latest.map((c) => (
            <ListItem
              key={c.id}
              unread={c.unread > 0}
              title={c.buyer_name}
              subtitle={`${c.listing_title ? c.listing_title + ' · ' : ''}${c.last_body ?? ''}`}
              right={
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Txt variant="tiny" color={colors.textMute}>{relative(c.last_message_at)}</Txt>
                  <Badge label={CONVERSATION_STATUS[c.status].label} tone={CONVERSATION_STATUS[c.status].tone} />
                </View>
              }
              onPress={() => router.push(`/conversation/${c.id}`)}
            />
          ))
        ) : (
          <Txt variant="small" color={colors.textMute}>Aucune conversation enregistrée.</Txt>
        )}
      </FadeIn>

      <FadeIn delay={240}>
        <Notice tone="mute" icon="shield-checkmark" title="Leboncoin : mode assisté">
          Leboncoin ne propose pas d'API ouverte aux vendeurs : les chiffres ci-dessus proviennent de votre suivi dans l'app, pas d'une synchronisation.
        </Notice>
        <Button label="Comprendre l'intégration" variant="ghost" small icon="information-circle-outline" onPress={() => router.push('/leboncoin')} />
      </FadeIn>
    </Screen>
  );
}
