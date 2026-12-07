import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { ListingPreview } from '../../components/ListingPreview';
import { Badge, Button, Card, Field, FadeIn, Notice, Row, Screen, SectionTitle, Sheet, Txt } from '../../components/ui';
import { LISTING_STATUS } from '../../constants';
import { deleteListing, emptyOrder, getListing, markListingPublished, markListingRefreshed, saveOrder, setListingStatus } from '../../db/repo';
import { daysSince, euros } from '../../lib/format';
import { copy, getLbcLinks, isLbcAdUrl, listingClipboardText, openLbc } from '../../lib/leboncoin';
import { savePhotosToGallery } from '../../lib/photos';
import { useFocusData } from '../../lib/useData';
import { colors } from '../../theme';

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: l, reload, db } = useFocusData((db) => getListing(db, Number(id)), [id]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [publishOpen, setPublishOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  if (!l) return <Screen>{null}</Screen>;

  const mark = (k: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setDone((d) => ({ ...d, [k]: true }));
  };

  const doCopy = async (k: string, text: string) => {
    await copy(text);
    mark(k);
  };

  const savePhotos = async () => {
    setBusy(true);
    try {
      const n = await savePhotosToGallery(l.photos);
      if (n) {
        mark('photos');
        Alert.alert('Photos enregistrées', `${n} photo(s) ajoutée(s) à votre galerie, dans l'ordre de l'annonce.`);
      }
    } catch (e) {
      Alert.alert('Erreur', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const openDeposit = async () => {
    const links = await getLbcLinks(db);
    await openLbc(links.deposit);
    mark('open');
  };

  const confirmPublished = async () => {
    if (url.trim() && !isLbcAdUrl(url)) return Alert.alert('Lien invalide', 'Collez le lien de votre annonce leboncoin.fr (ou laissez vide).');
    await markListingPublished(db, l.id, url);
    setPublishOpen(false);
    reload();
  };

  const markSold = () => {
    Alert.alert('Annonce vendue 🏁', 'Créer la commande pour suivre le paiement, la préparation et l\u2019envoi ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Vendue sans suivi',
        onPress: async () => {
          await setListingStatus(db, l.id, 'vendu');
          // Vente directe déjà conclue : enregistrée comme terminée (le stock lié est décrémenté).
          await saveOrder(db, emptyOrder({
            listing_id: l.id,
            product_id: l.product_id,
            title: l.title,
            price_cents: l.price_cents,
            status: 'livree',
            payment: 'verse',
            notes: l.lbc_url,
          }));
          reload();
        },
      },
      {
        text: 'Créer la commande',
        onPress: () => router.push({ pathname: '/commande/[id]', params: { id: 'new', listingId: String(l.id) } }),
      },
    ]);
  };

  const remove = () =>
    Alert.alert("Supprimer l'annonce ?", "Elle sera supprimée de l'app (pas de Leboncoin).", [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteListing(db, l.id); router.back(); } },
    ]);

  const st = LISTING_STATUS[l.status];
  const isOnline = l.status === 'publie';

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge label={st.label} tone={st.tone} />
        <Row>
          <Button label="Modifier" icon="create-outline" variant="secondary" small onPress={() => router.push({ pathname: '/annonce/edit', params: { id: l.id } })} />
          <Button label="" icon="trash-outline" variant="danger" small onPress={remove} />
        </Row>
      </Row>

      <ListingPreview title={l.title} description={l.description} price_cents={l.price_cents} condition={l.condition} photos={l.photos} />

      {(l.status === 'brouillon' || l.status === 'pret' || l.status === 'retire') && (
        <FadeIn style={{ gap: 12 }}>
          <SectionTitle>Publier sur Leboncoin</SectionTitle>
          <Notice tone="warning" icon="hand-left" title="Publication assistée">
            Leboncoin n'offre pas d'API de publication aux vendeurs : vous publiez vous-même dans l'app Leboncoin, en quelques gestes grâce aux étapes ci-dessous.
          </Notice>
          <Step n={1} title="Photos dans la galerie" done={done.photos} text={`${l.photos.length} photo(s), dans l'ordre de l'annonce.`}>
            <Button label="Enregistrer les photos" icon="images" variant="secondary" small onPress={savePhotos} loading={busy} disabled={!l.photos.length} />
          </Step>
          <Step n={2} title="Ouvrir le dépôt Leboncoin" done={done.open} text={`Catégorie conseillée : ${l.lbc_category}. État : ${l.condition}.`}>
            <Button label="Déposer une annonce" icon="open-outline" small onPress={openDeposit} />
          </Step>
          <Step n={3} title="Coller les textes" done={done.title && done.desc && done.price} text="Copiez chaque champ puis collez-le dans le formulaire.">
            <Row style={{ flexWrap: 'wrap' }}>
              <Button label={done.title ? 'Titre ✓' : 'Titre'} icon="copy-outline" variant="secondary" small onPress={() => doCopy('title', l.title)} />
              <Button label={done.desc ? 'Description ✓' : 'Description'} icon="copy-outline" variant="secondary" small onPress={() => doCopy('desc', l.description)} />
              <Button label={done.price ? 'Prix ✓' : 'Prix'} icon="copy-outline" variant="secondary" small onPress={() => doCopy('price', String(l.price_cents / 100).replace('.', ','))} />
              <Button label="Tout" icon="copy" variant="ghost" small onPress={() => doCopy('all', listingClipboardText(l))} />
            </Row>
          </Step>
          <Step n={4} title="Confirmer la mise en ligne" text="Une fois l'annonce validée par Leboncoin, enregistrez-la ici pour la suivre.">
            <Button label="J'ai publié l'annonce" icon="checkmark-circle" small onPress={() => setPublishOpen(true)} />
          </Step>
        </FadeIn>
      )}

      {isOnline && (
        <FadeIn style={{ gap: 12 }}>
          <SectionTitle>Suivi</SectionTitle>
          <Card>
            <Txt>{`En ligne depuis ${daysSince(l.published_at)} jour(s)`}</Txt>
            <Txt variant="small" color={colors.textDim}>{`Dernière remontée : il y a ${daysSince(l.refreshed_at ?? l.published_at)} jour(s)`}</Txt>
            {l.lbc_url ? <Txt variant="small" color={colors.textMute} numberOfLines={1}>{l.lbc_url}</Txt> : null}
          </Card>
          {l.lbc_url ? <Button label="Voir sur Leboncoin" icon="open-outline" variant="secondary" onPress={() => openLbc(l.lbc_url)} /> : null}
          <Row>
            <Button label="J'ai remonté l'annonce" icon="arrow-up-circle" variant="secondary" small style={{ flex: 1 }} onPress={async () => { await markListingRefreshed(db, l.id); reload(); }} />
            <Button label="Vendue" icon="trophy" small style={{ flex: 1 }} onPress={markSold} />
          </Row>
          <Button label="Marquer comme retirée" variant="ghost" small onPress={async () => { await setListingStatus(db, l.id, 'retire'); reload(); }} />
          <Txt variant="tiny" color={colors.textMute}>La remontée (« Remonter mon annonce ») est une option de Leboncoin : l'app ne peut pas la déclencher, elle vous rappelle seulement de le faire.</Txt>
        </FadeIn>
      )}

      {l.keywords ? (
        <Card>
          <Txt variant="small" color={colors.textDim}>Mots-clés</Txt>
          <Txt>{l.keywords}</Txt>
        </Card>
      ) : null}
      <Txt variant="small" color={colors.textMute}>{`Prix : ${euros(l.price_cents)} · Catégorie : ${l.category}`}</Txt>

      <Sheet visible={publishOpen} onClose={() => setPublishOpen(false)} title="Annonce publiée">
        <Field
          label="Lien de l'annonce Leboncoin (recommandé)"
          value={url}
          onChangeText={setUrl}
          placeholder="https://www.leboncoin.fr/…"
          autoCapitalize="none"
          keyboardType="url"
          hint="Dans Leboncoin : Partager → Copier le lien."
        />
        <Button label="Enregistrer" icon="checkmark" onPress={confirmPublished} />
      </Sheet>
    </Screen>
  );
}

function Step({ n, title, text, done, children }: { n: number; title: string; text: string; done?: boolean; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 10 }}>
      <Row>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: done ? colors.success : colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="h3">{done ? '✓' : String(n)}</Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="h3">{title}</Txt>
          <Txt variant="small" color={colors.textDim}>{text}</Txt>
        </View>
      </Row>
      {children}
    </Card>
  );
}
