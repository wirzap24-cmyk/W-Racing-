import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { pickPhotos, takePhoto } from '../lib/photos';
import { colors, radius } from '../theme';

export function PhotoStrip({ photos, onChange, max = 10 }: { photos: string[]; onChange: (p: string[]) => void; max?: number }) {
  const add = async (source: 'camera' | 'library') => {
    const added = source === 'camera' ? await takePhoto() : await pickPhotos(max - photos.length);
    if (added.length) onChange([...photos, ...added].slice(0, max));
  };

  const chooseSource = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Prendre une photo', 'Choisir dans la galerie', 'Annuler'], cancelButtonIndex: 2 },
        (i) => (i === 0 ? add('camera') : i === 1 ? add('library') : undefined),
      );
    } else {
      Alert.alert('Ajouter des photos', undefined, [
        { text: 'Appareil photo', onPress: () => add('camera') },
        { text: 'Galerie', onPress: () => add('library') },
        { text: 'Annuler', style: 'cancel' },
      ]);
    }
  };

  const manage = (i: number) => {
    Alert.alert('Photo', undefined, [
      ...(i > 0 ? [{ text: 'Définir comme photo principale', onPress: () => onChange([photos[i], ...photos.filter((_, j) => j !== i)]) }] : []),
      { text: 'Retirer', style: 'destructive' as const, onPress: () => onChange(photos.filter((_, j) => j !== i)) },
      { text: 'Annuler', style: 'cancel' as const },
    ]);
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {photos.length < max && (
        <Pressable
          onPress={chooseSource}
          style={({ pressed }) => [
            { width: 96, height: 96, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.red, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.redSoft },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="camera" size={24} color={colors.red} />
          <Text style={{ color: colors.red, fontWeight: '800', fontSize: 12 }}>{`${photos.length}/${max}`}</Text>
        </Pressable>
      )}
      {photos.map((uri, i) => (
        <Pressable key={uri} onPress={() => manage(i)}>
          <Image source={{ uri }} style={{ width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }} contentFit="cover" />
          {i === 0 && (
            <View style={{ position: 'absolute', left: 6, bottom: 6, backgroundColor: colors.red, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text style={{ color: colors.white, fontSize: 10, fontWeight: '800' }}>PRINCIPALE</Text>
            </View>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}
