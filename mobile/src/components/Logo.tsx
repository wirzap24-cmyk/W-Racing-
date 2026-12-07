import { Image } from 'expo-image';
import React from 'react';
import { Text, View } from 'react-native';
import { colors } from '../theme';

/**
 * Logo WR Racing. Pour utiliser votre logo officiel, remplacez simplement
 * mobile/assets/logo.png (PNG carré, fond transparent, 1024×1024 conseillé).
 */
export function Logo({ size = 40, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
        <Image source={require('../../assets/logo.png')} style={{ width: '100%', height: '100%' }} contentFit="contain" />
      </View>
      {withText && (
        <View>
          <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1 }}>
            WR <Text style={{ color: colors.red }}>RACING</Text>
          </Text>
          <Text style={{ color: colors.textMute, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 }}>LEBONCOIN MANAGER</Text>
        </View>
      )}
    </View>
  );
}
