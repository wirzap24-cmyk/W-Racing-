import { Image } from 'expo-image';
import React, { useState } from 'react';
import { Dimensions, ScrollView, Text, View } from 'react-native';
import { euros } from '../lib/format';
import { colors, radius } from '../theme';

const W = Dimensions.get('window').width - 32;

/** Aperçu indicatif de l'annonce (mise en page simplifiée, ce n'est pas le rendu officiel Leboncoin). */
export function ListingPreview({ title, description, price_cents, condition, photos }: { title: string; description: string; price_cents: number; condition: string; photos: string[] }) {
  const [index, setIndex] = useState(0);
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderRadius: radius.lg, overflow: 'hidden' }}>
      {photos.length ? (
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / W))}
          >
            {photos.map((p) => (
              <Image key={p} source={{ uri: p }} style={{ width: W, height: W * 0.75 }} contentFit="cover" />
            ))}
          </ScrollView>
          <View style={{ position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{`${index + 1}/${photos.length}`}</Text>
          </View>
        </View>
      ) : (
        <View style={{ height: 160, backgroundColor: '#EEE', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#888' }}>Aucune photo</Text>
        </View>
      )}
      <View style={{ padding: 16, gap: 8 }}>
        <Text style={{ fontSize: 20, fontWeight: '700', color: '#1A1A1A' }}>{title || 'Titre de l’annonce'}</Text>
        <Text style={{ fontSize: 20, fontWeight: '800', color: '#1A1A1A' }}>{euros(price_cents)}</Text>
        <Text style={{ fontSize: 13, color: '#555' }}>{`État : ${condition}`}</Text>
        <View style={{ height: 1, backgroundColor: '#E5E5E5', marginVertical: 6 }} />
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1A1A1A' }}>Description</Text>
        <Text style={{ fontSize: 15, color: '#1A1A1A', lineHeight: 22 }}>{description || '—'}</Text>
      </View>
      <Text style={{ fontSize: 11, color: colors.textMute, textAlign: 'center', paddingBottom: 10 }}>Aperçu indicatif – mise en page Leboncoin simplifiée</Text>
    </View>
  );
}
