import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert } from 'react-native';
import { ClientPicker, ProductPicker } from '../../components/Pickers';
import { Button, Card, ChipGroup, Field, Notice, Row, Screen, Txt } from '../../components/ui';
import { ORDER_KINDS, ORDER_STATUS, OrderKind, OrderStatus } from '../../constants';
import { Client, Product, deleteOrder, getClient, getOrder, getProduct, saveOrder } from '../../db/repo';
import { centsToInput, euros, parseEuros } from '../../lib/format';
import { colors } from '../../theme';

const KINDS = Object.keys(ORDER_KINDS) as OrderKind[];
const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];

export default function OrderScreen() {
  const db = useSQLiteContext();
  const nav = useNavigation();
  const params = useLocalSearchParams<{ id: string; kind?: OrderKind; clientId?: string }>();
  const isNew = params.id === 'new';

  const [kind, setKind] = useState<OrderKind>(params.kind ?? 'commande');
  const [status, setStatus] = useState<OrderStatus>(params.kind === 'demande' ? 'demande' : 'a_preparer');
  const [title, setTitle] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [client, setClient] = useState<Client | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [stockApplied, setStockApplied] = useState(false);
  const [pick, setPick] = useState<'client' | 'product' | null>(null);

  useLayoutEffect(() => nav.setOptions({ title: isNew ? (kind === 'demande' ? 'Nouvelle demande' : 'Nouvelle commande') : ORDER_KINDS[kind] }), [nav, isNew, kind]);

  useEffect(() => {
    (async () => {
      if (params.clientId) setClient(await getClient(db, Number(params.clientId)));
      if (isNew) return;
      const o = await getOrder(db, Number(params.id));
      if (!o) return;
      setKind(o.kind);
      setStatus(o.status);
      setTitle(o.title);
      setQuantity(String(o.quantity));
      setPrice(centsToInput(o.price_cents));
      setNotes(o.notes);
      setStockApplied(!!o.stock_applied);
      if (o.client_id) setClient(await getClient(db, o.client_id));
      if (o.product_id) setProduct(await getProduct(db, o.product_id));
    })();
  }, [db, params.id, params.clientId, isNew]);

  const save = async () => {
    const cents = parseEuros(price);
    const qty = parseInt(quantity || '1', 10);
    if (!title.trim()) return Alert.alert('Intitulé manquant', 'Ex. : Faisceau AM6 personnalisé');
    if (cents === null || !Number.isFinite(qty) || qty < 1) return Alert.alert('Valeurs invalides', 'Vérifiez le prix et la quantité.');
    await saveOrder(db, {
      id: isNew ? undefined : Number(params.id),
      kind,
      status,
      title: title.trim(),
      quantity: qty,
      price_cents: cents,
      notes: notes.trim(),
      client_id: client?.id ?? null,
      product_id: product?.id ?? null,
    });
    router.back();
  };

  const remove = () =>
    Alert.alert('Supprimer ?', 'Le stock déjà décompté ne sera pas réintégré automatiquement.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteOrder(db, Number(params.id)); router.back(); } },
    ]);

  return (
    <Screen>
      <ChipGroup label="Type" options={KINDS} value={kind} onChange={setKind} labels={ORDER_KINDS} />
      <ChipGroup label="Statut" options={STATUSES} value={status} onChange={setStatus} labels={Object.fromEntries(STATUSES.map((s) => [s, ORDER_STATUS[s].label]))} />
      <Field label="Intitulé" value={title} onChangeText={setTitle} placeholder={kind === 'demande' ? 'Ex. : Faisceau sur mesure pour MBK 51' : 'Ex. : Kit 70cc Malossi'} />

      <Card onPress={() => setPick('client')}>
        <Txt variant="small" color={colors.textDim}>Client</Txt>
        <Txt variant="h3">{client ? client.name : 'Choisir un client'}</Txt>
      </Card>
      <Card onPress={() => setPick('product')}>
        <Txt variant="small" color={colors.textDim}>Pièce du catalogue</Txt>
        <Txt variant="h3">{product ? `${product.name} (stock ${product.stock})` : 'Lier une pièce (facultatif)'}</Txt>
      </Card>

      <Row>
        <Field label="Quantité" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
        <Field label="Prix unitaire (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" containerStyle={{ flex: 1.4 }} />
      </Row>
      <Txt variant="small" color={colors.textDim}>{`Total : ${euros((parseEuros(price) ?? 0) * (parseInt(quantity || '1', 10) || 1))}`}</Txt>
      <Field label="Notes (préparation, envoi, suivi colis…)" value={notes} onChangeText={setNotes} multiline />

      {product && !stockApplied ? (
        <Notice tone="info" title="Stock">Le stock de la pièce sera décrémenté automatiquement quand la commande passera à « Expédiée » ou « Livrée ».</Notice>
      ) : null}
      <Button label="Enregistrer" icon="checkmark" onPress={save} />
      {!isNew && <Button label="Supprimer" icon="trash-outline" variant="danger" onPress={remove} />}

      <ClientPicker visible={pick === 'client'} onClose={() => setPick(null)} onPick={setClient} />
      <ProductPicker
        visible={pick === 'product'}
        onClose={() => setPick(null)}
        onPick={(p) => {
          setProduct(p);
          if (!title) setTitle(p.name);
          if (!price) setPrice(centsToInput(p.price_cents));
        }}
      />
    </Screen>
  );
}
