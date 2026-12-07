import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { ORDER_CHANNELS, ORDER_STATUS } from '../constants';
import type { Order } from '../db/repo';
import { deadlineLabel, euros, formatDay, relative } from '../lib/format';
import { colors } from '../theme';
import { Badge, ListItem, Thumb, Txt } from './ui';

export function OrderRow({ o }: { o: Order }) {
  const open = ['attente_paiement', 'a_preparer', 'prete'].includes(o.status);
  const dl = open ? deadlineLabel(o.ship_by) : null;
  const st = ORDER_STATUS[o.status];
  const detail =
    o.status === 'expediee'
      ? [o.carrier, o.tracking].filter(Boolean).join(' · ') || 'Expédiée'
      : o.status === 'livree' || o.status === 'annulee'
        ? relative(o.updated_at)
        : o.ship_by
          ? `${o.channel === 'main_propre' ? 'RDV' : 'Envoi avant'} ${formatDay(o.ship_by)}`
          : ORDER_CHANNELS[o.channel];
  return (
    <ListItem
      left={<Thumb uri={o.listing_photo ?? undefined} size={44} />}
      title={o.title}
      subtitle={`${o.client_name ?? 'Acheteur ?'} · ${euros(o.price_cents * o.quantity)}\n${detail}`}
      right={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Badge label={st.label} tone={st.tone} />
          {dl ? <Badge label={dl.label} tone={dl.tone} /> : <Txt variant="tiny" color={colors.textMute}>{`#${o.id}`}</Txt>}
        </View>
      }
      onPress={() => router.push(`/commande/${o.id}`)}
    />
  );
}
