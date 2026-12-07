import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert } from 'react-native';
import { PhotoStrip } from '../../components/PhotoStrip';
import { Button, ChipGroup, Field, Row, Screen, SectionTitle } from '../../components/ui';
import { PRODUCT_CATEGORIES } from '../../constants';
import { deleteProduct, getProduct, saveProduct } from '../../db/repo';
import { centsToInput, parseEuros } from '../../lib/format';

type Cat = (typeof PRODUCT_CATEGORIES)[number];

export default function ProductScreen() {
  const db = useSQLiteContext();
  const nav = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  const [name, setName] = useState('');
  const [reference, setReference] = useState('');
  const [category, setCategory] = useState<Cat>('Pièces diverses');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [compatibility, setCompatibility] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  useLayoutEffect(() => nav.setOptions({ title: isNew ? 'Nouvelle pièce' : 'Pièce' }), [nav, isNew]);

  useEffect(() => {
    if (isNew) return;
    getProduct(db, Number(id)).then((p) => {
      if (!p) return;
      setName(p.name);
      setReference(p.reference);
      setCategory(p.category as Cat);
      setPrice(centsToInput(p.price_cents));
      setStock(String(p.stock));
      setCompatibility(p.compatibility);
      setDescription(p.description);
      setPhotos(p.photos);
    });
  }, [db, id, isNew]);

  const save = async (thenCreateListing = false) => {
    const cents = parseEuros(price);
    const st = parseInt(stock || '0', 10);
    if (!name.trim()) return Alert.alert('Nom manquant', 'Donnez un nom à la pièce.');
    if (cents === null) return Alert.alert('Prix invalide', 'Exemple : 45 ou 45,90');
    if (!Number.isFinite(st) || st < 0) return Alert.alert('Stock invalide', 'Entrez un nombre positif.');
    const pid = await saveProduct(db, {
      id: isNew ? undefined : Number(id),
      name: name.trim(),
      reference: reference.trim(),
      category,
      price_cents: cents,
      stock: st,
      compatibility: compatibility.trim(),
      description: description.trim(),
      photos,
    });
    if (thenCreateListing) router.replace({ pathname: '/annonce/edit', params: { productId: pid } });
    else router.back();
  };

  const remove = () =>
    Alert.alert('Supprimer cette pièce ?', 'Les annonces liées sont conservées.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteProduct(db, Number(id)); router.back(); } },
    ]);

  return (
    <Screen>
      <SectionTitle>Photos</SectionTitle>
      <PhotoStrip photos={photos} onChange={setPhotos} />
      <Field label="Nom" value={name} onChangeText={setName} placeholder="Ex. : Faisceau simplifié AM6" />
      <Field label="Référence" value={reference} onChangeText={setReference} placeholder="Ex. : WR-FX-AM6-01" autoCapitalize="characters" />
      <ChipGroup label="Catégorie" options={PRODUCT_CATEGORIES} value={category} onChange={setCategory} />
      <Row>
        <Field label="Prix (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" containerStyle={{ flex: 1.4 }} />
        <Field label="Stock" value={stock} onChangeText={setStock} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
      </Row>
      <Field label="Compatibilité moto" value={compatibility} onChangeText={setCompatibility} placeholder="Ex. : Moteur AM6 – Derbi Senda, Yamaha DT50, Rieju MRT" multiline />
      <Field label="Description" value={description} onChangeText={setDescription} multiline />
      <Button label="Enregistrer" icon="checkmark" onPress={() => save(false)} />
      <Button label="Enregistrer et créer une annonce" icon="pricetags" variant="secondary" onPress={() => save(true)} />
      {!isNew && <Button label="Supprimer" icon="trash-outline" variant="danger" onPress={remove} />}
    </Screen>
  );
}
