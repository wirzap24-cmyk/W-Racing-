import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import * as MediaLibrary from 'expo-media-library/legacy';
import { Alert } from 'react-native';

const PHOTO_DIR = new Directory(Paths.document, 'photos');

function ensureDir() {
  if (!PHOTO_DIR.exists) PHOTO_DIR.create({ intermediates: true, idempotent: true });
}

/** Copie une image choisie dans le dossier privé de l'app (redimensionnée à 1600 px max). */
async function persist(uri: string): Promise<string> {
  ensureDir();
  const ref = await ImageManipulator.manipulate(uri).resize({ width: 1600 }).renderAsync();
  const saved = await ref.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  const dest = new File(PHOTO_DIR, `${Crypto.randomUUID()}.jpg`);
  new File(saved.uri).moveSync(dest);
  return dest.uri;
}

export async function pickPhotos(max = 10): Promise<string[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Autorisation requise', "Autorisez l'accès aux photos dans les réglages du téléphone.");
    return [];
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: max,
    quality: 1,
  });
  if (res.canceled) return [];
  return Promise.all(res.assets.map((a) => persist(a.uri)));
}

export async function takePhoto(): Promise<string[]> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Autorisation requise', "Autorisez l'accès à l'appareil photo dans les réglages du téléphone.");
    return [];
  }
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled) return [];
  return Promise.all(res.assets.map((a) => persist(a.uri)));
}

/** Version réduite en base64 pour l'analyse IA (limite la taille envoyée au serveur). */
export async function toAiBase64(uri: string): Promise<string> {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: 1024 }).renderAsync();
  const out = await ref.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new Error('Conversion de la photo impossible');
  return out.base64;
}

export function deletePhoto(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists && uri.startsWith(PHOTO_DIR.uri)) f.delete();
  } catch {
    // fichier déjà supprimé
  }
}

/** Enregistre les photos dans la galerie, pour pouvoir les ajouter dans l'app Leboncoin. */
export async function savePhotosToGallery(uris: string[]): Promise<number> {
  const perm = await MediaLibrary.requestPermissionsAsync(true);
  if (!perm.granted) {
    Alert.alert('Autorisation requise', "Autorisez l'enregistrement dans la galerie dans les réglages du téléphone.");
    return 0;
  }
  let n = 0;
  for (const u of uris) {
    await MediaLibrary.saveToLibraryAsync(u);
    n++;
  }
  return n;
}
