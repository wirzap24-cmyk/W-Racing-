import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { ClientPicker, ListingPicker, ProductPicker } from '../../components/Pickers';
import { Badge, Button, Card, Chip, ChipGroup, Field, FadeIn, Notice, Row, Screen, SectionTitle, Sheet, Thumb, Txt } from '../../components/ui';
import {
  CARRIERS,
  ORDER_CHANNELS,
  ORDER_KINDS,
  ORDER_MESSAGES,
  ORDER_STATUS,
  OrderChannel,
  OrderKind,
  OrderStatus,
  PACKING_CHECKLIST,
  PAYMENT_STATUS,
  PaymentStatus,
} from '../../constants';
import {
  Client,
  Listing,
  OrderInput,
  Product,
  addMessage,
  deleteOrder,
  emptyOrder,
  getClient,
  getConversation,
  getListing,
  getOrder,
  getProduct,
  getSetting,
  saveClient,
  saveOrder,
  setListingStatus,
  updateConversation,
} from '../../db/repo';
import { centsToInput, dateTime, deadlineLabel, euros, formatDay, parseEuros, parseYmd, todayPlus } from '../../lib/format';
import { copy, getLbcLinks, openLbc } from '../../lib/leboncoin';
import { openTracking, orderMessage, orderSummary } from '../../lib/orders';
import { scheduleReminder } from '../../lib/reminders';
import { colors, radius } from '../../theme';

const KINDS = Object.keys(ORDER_KINDS) as OrderKind[];
const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];
const CHANNELS = Object.keys(ORDER_CHANNELS) as OrderChannel[];
const PAYMENTS = Object.keys(PAYMENT_STATUS) as PaymentStatus[];
const DEADLINE_CHOICES: [string, number | null][] = [
  ["Aujourd'hui", 0],
  ['Demain', 1],
  ['+2 j', 2],
  ['+3 j', 3],
  ['+5 j', 5],
  ['+7 j', 7],
  ['Aucune', null],
];

type Meta = { stock_applied: boolean; created_at?: string; paid_at?: string | null; shipped_at?: string | null; delivered_at?: string | null };

export default function OrderScreen() {
  const db = useSQLiteContext();
  const nav = useNavigation();
  const params = useLocalSearchParams<{
    id: string;
    kind?: OrderKind;
    clientId?: string;
    listingId?: string;
    productId?: string;
    conversationId?: string;
  }>();
  const isNew = params.id === 'new';
  const orderId = isNew ? undefined : Number(params.id);

  const [o, setO] = useState<OrderInput>(() =>
    emptyOrder({ kind: params.kind ?? 'commande', status: params.kind === 'demande' ? 'demande' : 'attente_paiement' }),
  );
  const [priceStr, setPriceStr] = useState('');
  const [qtyStr, setQtyStr] = useState('1');
  const [shipStr, setShipStr] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [client, setClient] = useState<Client | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [meta, setMeta] = useState<Meta>({ stock_applied: false });
  const [pick, setPick] = useState<'client' | 'product' | 'listing' | null>(null);
  const [shipOpen, setShipOpen] = useState(false);
  const [msg, setMsg] = useState<{ label: string; body: string } | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(isNew);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof OrderInput>(k: K, v: OrderInput[K]) => setO((s) => ({ ...s, [k]: v }));

  useLayoutEffect(() => {
    nav.setOptions({ title: isNew ? (o.kind === 'demande' ? 'Nouvelle demande' : 'Nouvelle commande') : `${ORDER_KINDS[o.kind]} #${orderId}` });
  }, [nav, isNew, o.kind, orderId]);

  const load = useCallback(async () => {
    if (isNew) {
      // Pré-remplissage depuis une annonce, une conversation, une pièce ou un client.
      const shipDays = Number(await getSetting(db, 'ship_days', '3')) || 3;
      let patch: Partial<OrderInput> = { ship_by: params.kind === 'demande' ? null : todayPlus(shipDays) };
      let lst: Listing | null = null;
      if (params.conversationId) {
        const conv = await getConversation(db, Number(params.conversationId));
        if (conv) {
          patch = { ...patch, conversation_id: conv.id, client_id: conv.client_id, listing_id: conv.listing_id };
          if (!conv.client_id) setBuyerName(conv.buyer_name);
        }
      }
      const lid = params.listingId ? Number(params.listingId) : patch.listing_id;
      if (lid) lst = await getListing(db, lid);
      if (lst) {
        patch = { ...patch, listing_id: lst.id, product_id: lst.product_id, title: lst.title };
        setListing(lst);
        setPriceStr(centsToInput(lst.price_cents));
      }
      const pid = params.productId ? Number(params.productId) : patch.product_id;
      if (pid) {
        const p = await getProduct(db, pid);
        setProduct(p);
        if (p && !lst) {
          patch = { ...patch, product_id: p.id, title: p.name };
          setPriceStr(centsToInput(p.price_cents));
        }
      }
      const cid = params.clientId ? Number(params.clientId) : patch.client_id;
      if (cid) {
        const c = await getClient(db, cid);
        setClient(c);
        patch.client_id = c?.id ?? null;
      }
      setO((s) => ({ ...s, ...patch }));
      return;
    }
    const r = await getOrder(db, orderId!);
    if (!r) return;
    const { id: _id, stock_applied, created_at, paid_at, shipped_at, delivered_at, client_name, listing_title, listing_photo, updated_at, ...rest } = r;
    setO(rest);
    setMeta({ stock_applied: !!stock_applied, created_at, paid_at, shipped_at, delivered_at });
    setPriceStr(centsToInput(r.price_cents));
    setQtyStr(String(r.quantity));
    setShipStr(centsToInput(r.shipping_cents));
    setClient(r.client_id ? await getClient(db, r.client_id) : null);
    setProduct(r.product_id ? await getProduct(db, r.product_id) : null);
    setListing(r.listing_id ? await getListing(db, r.listing_id) : null);
  }, [db, isNew, orderId, params.clientId, params.conversationId, params.kind, params.listingId, params.productId]);

  useEffect(() => {
    load();
  }, [load]);

  const price = parseEuros(priceStr);
  const qty = parseInt(qtyStr || '1', 10);
  const total = (price ?? 0) * (Number.isFinite(qty) && qty > 0 ? qty : 1);
  const isPickup = o.channel === 'main_propre';
  const clientName = client?.name ?? (buyerName.trim() || null);

  /** Valide le formulaire, fusionne `patch` et enregistre. Retourne l'id ou null si invalide. */
  const persist = async (patch: Partial<OrderInput> = {}): Promise<number | null> => {
    const shipping = parseEuros(shipStr);
    if (!o.title.trim()) {
      setDetailsOpen(true);
      Alert.alert('Intitulé manquant', 'Ex. : Faisceau AM6 personnalisé');
      return null;
    }
    if (price === null || shipping === null || !Number.isFinite(qty) || qty < 1) {
      setDetailsOpen(true);
      Alert.alert('Valeurs invalides', 'Vérifiez le prix, les frais de port et la quantité.');
      return null;
    }
    setBusy(true);
    try {
      let clientId = client?.id ?? null;
      if (!clientId && buyerName.trim()) {
        clientId = await saveClient(db, { name: buyerName.trim(), lbc_pseudo: buyerName.trim(), phone: '', email: '', city: '', notes: '' });
        if (o.conversation_id) await updateConversation(db, o.conversation_id, { client_id: clientId });
        setBuyerName('');
      }
      const next: OrderInput = { ...o, ...patch, id: orderId, title: o.title.trim(), notes: o.notes.trim(), tracking: (patch.tracking ?? o.tracking).trim(), price_cents: price, shipping_cents: shipping, quantity: qty, client_id: clientId };
      const id = await saveOrder(db, next);
      if (next.listing_id && next.kind === 'commande' && next.status !== 'annulee' && listing && listing.status !== 'vendu') {
        await setListingStatus(db, next.listing_id, 'vendu');
      }
      if (next.conversation_id && next.kind === 'commande' && next.status !== 'annulee') await updateConversation(db, next.conversation_id, { status: 'vendu' });
      return id;
    } finally {
      setBusy(false);
    }
  };

  const action = async (patch: Partial<OrderInput>, then?: () => void) => {
    const id = await persist(patch);
    if (id === null) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await load();
    then?.();
  };

  const create = async () => {
    const id = await persist();
    if (id !== null) router.replace(`/commande/${id}`);
  };

  const saveEdits = async () => {
    const id = await persist();
    if (id === null) return;
    await load();
    setDetailsOpen(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const toggleCheck = (key: string) => {
    const list = o.checklist.includes(key) ? o.checklist.filter((k) => k !== key) : [...o.checklist, key];
    Haptics.selectionAsync().catch(() => {});
    if (isNew) set('checklist', list);
    else action({ checklist: list });
  };

  const openMessage = (key: string) => {
    const tpl = ORDER_MESSAGES.find((m) => m.key === key);
    if (!tpl) return;
    setMsg({ label: tpl.label, body: orderMessage(key, { ...o, client_name: clientName }) });
  };

  const sendMessage = async () => {
    if (!msg) return;
    await copy(msg.body);
    try {
      const links = await getLbcLinks(db);
      await openLbc(links.messages);
    } catch (e) {
      Alert.alert('Leboncoin', (e as Error).message);
    }
    const body = msg.body;
    setMsg(null);
    if (o.conversation_id) {
      setTimeout(
        () =>
          Alert.alert('Message envoyé ?', "L'ajouter au fil de la conversation dans l'app ?", [
            { text: 'Non', style: 'cancel' },
            { text: 'Oui', onPress: () => addMessage(db, o.conversation_id!, 'out', body) },
          ]),
        600,
      );
    }
  };

  const remind = async () => {
    const d = parseYmd(o.ship_by);
    if (!d) return Alert.alert('Aucune échéance', "Choisissez d'abord une date limite.");
    d.setHours(9, 0, 0, 0);
    const hours = (d.getTime() - Date.now()) / 3600000;
    try {
      const h = hours > 0.1 ? hours : 1;
      await scheduleReminder(isPickup ? 'Remise en main propre' : 'Colis à expédier', `${o.title}${clientName ? ` – ${clientName}` : ''}`, h, { orderId });
      Alert.alert('Rappel programmé', hours > 0.1 ? `Le ${formatDay(o.ship_by)} à 9 h.` : "L'échéance est passée : rappel dans 1 heure.");
    } catch (e) {
      Alert.alert('Rappel', (e as Error).message);
    }
  };

  const confirmShipped = () =>
    action({ status: 'expediee', payment: o.payment === 'attente' ? 'paye' : o.payment }, () => {
      setShipOpen(false);
      openMessage('expedie');
    });

  const cancel = () =>
    Alert.alert('Annuler la commande ?', meta.stock_applied ? 'La pièce sera remise en stock.' : 'Elle restera dans l’historique.', [
      { text: 'Retour', style: 'cancel' },
      { text: 'Annuler la commande', style: 'destructive', onPress: () => action({ status: 'annulee', payment: o.payment === 'attente' ? 'attente' : 'rembourse' }) },
    ]);

  const remove = () =>
    Alert.alert('Supprimer ?', meta.stock_applied ? 'Le stock décompté sera réintégré.' : 'Suppression définitive dans l’app.', [
      { text: 'Retour', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteOrder(db, orderId!); router.back(); } },
    ]);

  const dl = ['attente_paiement', 'a_preparer', 'prete'].includes(o.status) ? deadlineLabel(o.ship_by) : null;
  const st = ORDER_STATUS[o.status];

  // ---------- Prochaine étape ----------
  const next = (() => {
    if (isNew) return null;
    switch (o.status) {
      case 'demande':
        return { text: 'Demande particulière : quand le client confirme, transformez-la en commande.', label: 'Transformer en commande', icon: 'swap-horizontal' as const, run: () => action({ kind: 'commande', status: 'attente_paiement' }) };
      case 'attente_paiement':
        return {
          text: o.channel === 'lbc_envoi' ? 'Attendez la confirmation de paiement sécurisé dans Leboncoin.' : 'Attendez le paiement de l’acheteur.',
          label: 'Paiement reçu',
          icon: 'card' as const,
          run: () => action({ status: 'a_preparer', payment: o.channel === 'lbc_envoi' ? 'paye' : 'verse' }, () => openMessage('merci')),
        };
      case 'a_preparer':
        return { text: isPickup ? 'Préparez la pièce pour la remise.' : 'Préparez le colis (liste ci-dessous).', label: isPickup ? 'Prête à remettre' : 'Colis prêt', icon: 'cube' as const, run: () => action({ status: 'prete' }) };
      case 'prete':
        return isPickup
          ? { text: 'Remettez la pièce à l’acheteur.', label: 'Remise effectuée', icon: 'hand-left' as const, run: () => action({ status: 'livree', payment: o.payment === 'rembourse' ? o.payment : 'verse' }) }
          : { text: 'Déposez le colis puis saisissez le numéro de suivi.', label: 'Marquer comme expédiée', icon: 'paper-plane' as const, run: () => setShipOpen(true) };
      case 'expediee':
        return {
          text: o.channel === 'lbc_envoi' ? 'Quand l’acheteur confirme la réception sur Leboncoin, l’argent est versé sur votre porte-monnaie.' : 'Attendez la confirmation de réception.',
          label: 'Reçue par l’acheteur',
          icon: 'checkmark-done' as const,
          run: () => action({ status: 'livree', payment: 'verse' }, () => openMessage('reception')),
        };
      case 'litige':
        return { text: 'Réglez le litige dans Leboncoin (messagerie / centre d’aide).', label: 'Litige réglé : terminer', icon: 'shield-checkmark' as const, run: () => action({ status: 'livree', payment: 'verse' }) };
      default:
        return null;
    }
  })();

  return (
    <Screen>
      {/* ---------- En-tête ---------- */}
      {!isNew && (
        <FadeIn>
          <Card style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row>
                <Badge label={st.label} tone={st.tone} />
                {o.kind === 'commande' && <Badge label={PAYMENT_STATUS[o.payment].label} tone={PAYMENT_STATUS[o.payment].tone} />}
              </Row>
              {dl && <Badge label={dl.label} tone={dl.tone} />}
            </Row>
            <Row style={{ alignItems: 'flex-start' }}>
              {listing ? <Thumb uri={listing.photos[0]} size={52} /> : null}
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="h2" numberOfLines={2}>{o.title}</Txt>
                <Txt variant="small" color={colors.textDim}>
                  {[clientName ?? 'Acheteur non renseigné', ORDER_CHANNELS[o.channel], dl ? `avant le ${formatDay(o.ship_by)}` : null].filter(Boolean).join(' · ')}
                </Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="h2" color={colors.white}>{euros(total)}</Txt>
                {qty > 1 && <Txt variant="tiny" color={colors.textMute}>{`${qty} × ${euros(price ?? 0)}`}</Txt>}
              </View>
            </Row>
            {o.kind === 'commande' && o.status !== 'annulee' && <Stepper status={o.status} pickup={isPickup} />}
          </Card>
        </FadeIn>
      )}

      {/* ---------- Prochaine étape ---------- */}
      {next && (
        <FadeIn delay={40}>
          <Card style={{ borderColor: colors.red, gap: 10 }}>
            <Txt variant="tiny" color={colors.red}>PROCHAINE ÉTAPE</Txt>
            <Txt variant="small" color={colors.textDim}>{next.text}</Txt>
            <Button label={next.label} icon={next.icon} onPress={next.run} loading={busy} />
            {o.status === 'attente_paiement' && o.channel === 'lbc_envoi' && (
              <Button label="Ouvrir Leboncoin" icon="open-outline" variant="ghost" small onPress={async () => openLbc((await getLbcLinks(db)).account)} />
            )}
          </Card>
        </FadeIn>
      )}

      {/* ---------- Préparation ---------- */}
      {o.kind === 'commande' && ['attente_paiement', 'a_preparer', 'prete'].includes(o.status) && (
        <View style={{ gap: 8 }}>
          <SectionTitle>{`Préparation · ${o.checklist.filter((k) => PACKING_CHECKLIST.some((c) => c.key === k)).length}/${PACKING_CHECKLIST.length}`}</SectionTitle>
          <Card style={{ gap: 2, paddingVertical: 8 }}>
            {PACKING_CHECKLIST.filter((c) => !isPickup || (c.key !== 'bordereau' && c.key !== 'pesee')).map((c) => {
              const on = o.checklist.includes(c.key);
              return (
                <Pressable key={c.key} onPress={() => toggleCheck(c.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.success : colors.textMute} />
                  <Txt color={on ? colors.textDim : colors.text} style={on ? { textDecorationLine: 'line-through' } : undefined}>{c.label}</Txt>
                </Pressable>
              );
            })}
          </Card>
        </View>
      )}

      {/* ---------- Envoi & échéance ---------- */}
      {o.kind === 'commande' && o.status !== 'annulee' && (
        <View style={{ gap: 8 }}>
          <SectionTitle>{isPickup ? 'Remise en main propre' : 'Envoi'}</SectionTitle>
          <Card style={{ gap: 12 }}>
            {!isPickup && (
              <>
                <ChipGroup label="Transporteur" options={CARRIERS.map((c) => c.name)} value={o.carrier || null} onChange={(v) => (isNew ? set('carrier', v) : action({ carrier: v }))} />
                <Field
                  label="Numéro de suivi"
                  value={o.tracking}
                  onChangeText={(v) => set('tracking', v)}
                  onEndEditing={() => !isNew && action({})}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="Ex. : 6A12345678901"
                />
                <Row>
                  <Button label="Coller" icon="clipboard-outline" variant="secondary" small onPress={async () => { const t = (await Clipboard.getStringAsync()).trim(); if (t) { set('tracking', t); if (!isNew) action({ tracking: t }); } }} />
                  {o.tracking ? (
                    <Button
                      label="Suivre le colis"
                      icon="navigate-outline"
                      variant="secondary"
                      small
                      style={{ flex: 1 }}
                      onPress={async () => {
                        const opened = await openTracking(o.carrier, o.tracking);
                        if (!opened) Alert.alert('Numéro copié', 'Collez-le sur le site du transporteur ou dans Leboncoin (Mes transactions).');
                      }}
                    />
                  ) : null}
                </Row>
              </>
            )}
            {!['expediee', 'livree', 'litige'].includes(o.status) && (
              <View style={{ gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt variant="small" color={colors.textDim}>{isPickup ? 'Date du rendez-vous' : "Date limite d'envoi"}</Txt>
                  <Txt variant="small" color={dl?.tone === 'red' ? colors.red : colors.text}>{o.ship_by ? `${formatDay(o.ship_by)}${dl ? ` · ${dl.label}` : ''}` : 'Aucune'}</Txt>
                </Row>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {DEADLINE_CHOICES.map(([label, days]) => {
                    const v = days === null ? null : todayPlus(days);
                    return <Chip key={label} label={label} selected={o.ship_by === v} onPress={() => (isNew ? set('ship_by', v) : action({ ship_by: v }))} />;
                  })}
                </View>
                {!isNew && o.ship_by ? <Button label="Me rappeler ce jour-là (9 h)" icon="alarm-outline" variant="ghost" small onPress={remind} /> : null}
              </View>
            )}
          </Card>
        </View>
      )}

      {/* ---------- Messages acheteur ---------- */}
      {!isNew && o.status !== 'annulee' && (
        <View style={{ gap: 8 }}>
          <SectionTitle>Message à l'acheteur</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ORDER_MESSAGES.filter((m) => (isPickup ? m.key !== 'expedie' : m.key !== 'rdv')).map((m) => (
              <Chip key={m.key} label={m.label} onPress={() => openMessage(m.key)} />
            ))}
          </View>
          {o.conversation_id ? <Button label="Voir la conversation" icon="chatbubbles-outline" variant="ghost" small onPress={() => router.push(`/conversation/${o.conversation_id}`)} /> : null}
        </View>
      )}

      {/* ---------- Détails ---------- */}
      <View style={{ gap: 8 }}>
        {!isNew && <SectionTitle action={{ label: detailsOpen ? 'Fermer' : 'Modifier', onPress: () => setDetailsOpen((v) => !v) }}>Détails</SectionTitle>}
        {detailsOpen ? (
          <View style={{ gap: 14 }}>
            <ChipGroup label="Type" options={KINDS} value={o.kind} onChange={(v) => set('kind', v)} labels={ORDER_KINDS} />
            <ChipGroup label="Mode de vente" options={CHANNELS} value={o.channel} onChange={(v) => set('channel', v)} labels={ORDER_CHANNELS} />
            <Field label="Intitulé" value={o.title} onChangeText={(v) => set('title', v)} placeholder={o.kind === 'demande' ? 'Ex. : Faisceau sur mesure pour MBK 51' : 'Ex. : Kit 70cc Malossi'} />

            <Card onPress={() => setPick('client')} style={{ padding: 12 }}>
              <Txt variant="small" color={colors.textDim}>Acheteur</Txt>
              <Txt variant="h3">{client ? client.name : 'Choisir un client existant'}</Txt>
            </Card>
            {!client && <Field label="…ou pseudo Leboncoin du nouvel acheteur" value={buyerName} onChangeText={setBuyerName} placeholder="Une fiche client sera créée" autoCorrect={false} />}
            <Card onPress={() => setPick('listing')} style={{ padding: 12 }}>
              <Txt variant="small" color={colors.textDim}>Annonce Leboncoin</Txt>
              <Txt variant="h3" numberOfLines={1}>{listing ? listing.title : 'Lier une annonce (facultatif)'}</Txt>
            </Card>
            <Card onPress={() => setPick('product')} style={{ padding: 12 }}>
              <Txt variant="small" color={colors.textDim}>Pièce du catalogue (stock)</Txt>
              <Txt variant="h3">{product ? `${product.name} (stock ${product.stock})` : 'Lier une pièce (facultatif)'}</Txt>
            </Card>

            <Row>
              <Field label="Quantité" value={qtyStr} onChangeText={setQtyStr} keyboardType="number-pad" containerStyle={{ flex: 0.8 }} />
              <Field label="Prix unitaire (€)" value={priceStr} onChangeText={setPriceStr} keyboardType="decimal-pad" containerStyle={{ flex: 1.2 }} />
              <Field label="Port payé (€)" value={shipStr} onChangeText={setShipStr} keyboardType="decimal-pad" containerStyle={{ flex: 1 }} />
            </Row>
            <Txt variant="small" color={colors.textDim}>
              {`Total acheteur : ${euros(total)}${(parseEuros(shipStr) ?? 0) > 0 ? ` · Net après port : ${euros(total - (parseEuros(shipStr) ?? 0))}` : ''}`}
            </Txt>
            {o.kind === 'commande' && <ChipGroup label="Paiement" options={PAYMENTS} value={o.payment} onChange={(v) => set('payment', v)} labels={Object.fromEntries(PAYMENTS.map((p) => [p, PAYMENT_STATUS[p].label]))} />}
            <ChipGroup label="Statut (correction manuelle)" options={STATUSES} value={o.status} onChange={(v) => set('status', v)} labels={Object.fromEntries(STATUSES.map((s) => [s, ORDER_STATUS[s].label]))} />
            <Field label="Notes (adresse relais, demande du client…)" value={o.notes} onChangeText={(v) => set('notes', v)} multiline />

            {product && !meta.stock_applied ? (
              <Notice tone="info" title="Stock">{`Le stock de « ${product.name} » sera décrémenté de ${Number.isFinite(qty) && qty > 0 ? qty : 1} au passage à « Expédiée » ou « Terminée », et réintégré en cas d'annulation.`}</Notice>
            ) : null}
            <Button label={isNew ? (o.kind === 'demande' ? 'Créer la demande' : 'Créer la commande') : 'Enregistrer'} icon="checkmark" onPress={isNew ? create : saveEdits} loading={busy} />
          </View>
        ) : (
          <Card style={{ gap: 6 }}>
            <Line label="Acheteur" value={clientName ?? '—'} onPress={client ? () => router.push(`/client/${client.id}`) : undefined} />
            <Line label="Annonce" value={listing?.title ?? '—'} onPress={listing ? () => router.push(`/annonce/${listing.id}`) : undefined} />
            <Line label="Pièce" value={product ? `${product.name} · stock ${product.stock}` : '—'} onPress={product ? () => router.push(`/produit/${product.id}`) : undefined} />
            <Line label="Montant" value={`${qty} × ${euros(price ?? 0)}${(parseEuros(shipStr) ?? 0) > 0 ? ` · port ${euros(parseEuros(shipStr) ?? 0)}` : ''}`} />
            {o.notes ? <Line label="Notes" value={o.notes} /> : null}
          </Card>
        )}
      </View>

      {/* ---------- Historique & actions ---------- */}
      {!isNew && (
        <>
          <View style={{ gap: 8 }}>
            <SectionTitle>Historique</SectionTitle>
            <Card style={{ gap: 6 }}>
              <Line label="Créée" value={dateTime(meta.created_at)} />
              {meta.paid_at ? <Line label="Payée" value={dateTime(meta.paid_at)} /> : null}
              {meta.shipped_at ? <Line label="Expédiée" value={dateTime(meta.shipped_at)} /> : null}
              {meta.delivered_at ? <Line label="Terminée" value={dateTime(meta.delivered_at)} /> : null}
            </Card>
          </View>
          <Button
            label="Copier le récapitulatif"
            icon="copy-outline"
            variant="secondary"
            onPress={async () => {
              const r = await getOrder(db, orderId!);
              if (r) {
                await copy(orderSummary(r, euros(total)));
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              }
            }}
          />
          <Row>
            {['expediee', 'livree'].includes(o.status) && (
              <Button label="Signaler un litige" icon="warning-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => action({ status: 'litige' })} />
            )}
            {!['livree', 'annulee'].includes(o.status) && <Button label="Annuler" icon="close-circle-outline" variant="secondary" small style={{ flex: 1 }} onPress={cancel} />}
            <Button label="" icon="trash-outline" variant="danger" small onPress={remove} />
          </Row>
        </>
      )}

      {/* ---------- Feuilles ---------- */}
      <Sheet visible={shipOpen} onClose={() => setShipOpen(false)} title="Colis expédié">
        <ChipGroup label="Transporteur" options={CARRIERS.map((c) => c.name)} value={o.carrier || null} onChange={(v) => set('carrier', v)} />
        <Field label="Numéro de suivi" value={o.tracking} onChangeText={(v) => set('tracking', v)} autoCapitalize="characters" autoCorrect={false} placeholder="Facultatif, mais conseillé" />
        <Button label="Coller le numéro" icon="clipboard-outline" variant="secondary" small onPress={async () => set('tracking', (await Clipboard.getStringAsync()).trim())} />
        {o.channel === 'lbc_envoi' && (
          <Notice tone="info" title="Envoi Leboncoin">Le suivi est aussi visible par l'acheteur dans Leboncoin. Pensez à confirmer l'envoi dans Leboncoin si l'app vous le demande.</Notice>
        )}
        <Button label="Confirmer l'expédition" icon="paper-plane" onPress={confirmShipped} loading={busy} />
      </Sheet>

      <Sheet visible={!!msg} onClose={() => setMsg(null)} title={msg?.label ?? ''}>
        <Field label="Message (modifiable)" value={msg?.body ?? ''} onChangeText={(v) => setMsg((m) => (m ? { ...m, body: v } : m))} multiline />
        <Button label="Copier et ouvrir la messagerie Leboncoin" icon="send" onPress={sendMessage} />
        <Button label="Copier seulement" icon="copy-outline" variant="secondary" onPress={async () => { if (msg) await copy(msg.body); setMsg(null); }} />
        <Txt variant="tiny" color={colors.textMute}>Rien n'est envoyé automatiquement : vous collez et envoyez le message vous-même dans Leboncoin.</Txt>
      </Sheet>

      <ClientPicker visible={pick === 'client'} onClose={() => setPick(null)} onPick={(c) => { setClient(c); set('client_id', c.id); }} />
      <ListingPicker
        visible={pick === 'listing'}
        onClose={() => setPick(null)}
        onPick={async (l) => {
          setListing(l);
          setO((s) => ({ ...s, listing_id: l.id, title: s.title || l.title, product_id: s.product_id ?? l.product_id }));
          if (!priceStr) setPriceStr(centsToInput(l.price_cents));
          if (l.product_id && !product) setProduct(await getProduct(db, l.product_id));
        }}
      />
      <ProductPicker
        visible={pick === 'product'}
        onClose={() => setPick(null)}
        onPick={(p) => {
          setProduct(p);
          setO((s) => ({ ...s, product_id: p.id, title: s.title || p.name }));
          if (!priceStr) setPriceStr(centsToInput(p.price_cents));
        }}
      />
    </Screen>
  );
}

function Line({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 }}>
      <Txt variant="small" color={colors.textDim}>{label}</Txt>
      <Txt variant="small" color={onPress ? colors.red : colors.text} style={{ flex: 1, textAlign: 'right' }} numberOfLines={3}>{value}</Txt>
    </Pressable>
  );
}

/** Frise des étapes d'une commande. */
function Stepper({ status, pickup }: { status: OrderStatus; pickup: boolean }) {
  const steps = pickup ? ['Paiement', 'Préparation', 'Remise'] : ['Paiement', 'Préparation', 'Envoi', 'Terminée'];
  const index: Record<OrderStatus, number> = pickup
    ? { demande: 0, attente_paiement: 0, a_preparer: 1, prete: 2, expediee: 2, livree: 3, litige: 2, annulee: 0 }
    : { demande: 0, attente_paiement: 0, a_preparer: 1, prete: 2, expediee: 3, livree: 4, litige: 3, annulee: 0 };
  const cur = index[status];
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {steps.map((s, i) => {
        const done = i < cur;
        const active = i === cur;
        return (
          <View key={s} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 5, borderRadius: radius.pill, backgroundColor: done ? colors.success : active ? (status === 'litige' ? colors.red : colors.warning) : colors.surfaceAlt }} />
            <Txt variant="tiny" color={done ? colors.success : active ? colors.text : colors.textMute} style={{ fontSize: 10 }}>{s.toUpperCase()}</Txt>
          </View>
        );
      })}
    </View>
  );
}
