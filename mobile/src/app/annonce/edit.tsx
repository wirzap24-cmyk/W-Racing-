import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { ListingPreview } from '../../components/ListingPreview';
import { PhotoStrip } from '../../components/PhotoStrip';
import { ProductPicker } from '../../components/Pickers';
import { Badge, Button, Card, Chip, ChipGroup, Field, FadeIn, Notice, Row, Screen, SectionTitle, Sheet, Txt } from '../../components/ui';
import { CONDITIONS, LBC_CATEGORIES, PRODUCT_CATEGORIES } from '../../constants';
import { Product, Template, getListing, getProduct, listTemplates, saveListing } from '../../db/repo';
import { AiNotConfiguredError, GeneratedListing, correctText, generateListing } from '../../lib/ai';
import { centsToInput, euros, fillTemplate, parseEuros } from '../../lib/format';
import { TITLE_MAX } from '../../lib/leboncoin';
import { toAiBase64 } from '../../lib/photos';
import { colors } from '../../theme';

type Condition = (typeof CONDITIONS)[number];

export default function EditListing() {
  const db = useSQLiteContext();
  const nav = useNavigation();
  const params = useLocalSearchParams<{ id?: string; productId?: string }>();
  const id = params.id ? Number(params.id) : undefined;

  const [photos, setPhotos] = useState<string[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<Condition>('Bon état');
  const [category, setCategory] = useState<string>('Pièces diverses');
  const [lbcCategory, setLbcCategory] = useState<string>('Équipement moto');
  const [description, setDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [compat, setCompat] = useState('');
  const [notes, setNotes] = useState('');

  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [ai, setAi] = useState<GeneratedListing | null>(null);
  const [busy, setBusy] = useState<'gen' | 'fix' | 'save' | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({ title: id ? "Modifier l'annonce" : 'Nouvelle annonce' });
  }, [nav, id]);

  useEffect(() => {
    (async () => {
      const t = await listTemplates(db);
      setTemplates(t);
      if (id) {
        const l = await getListing(db, id);
        if (!l) return;
        setPhotos(l.photos);
        setTitle(l.title);
        setPrice(centsToInput(l.price_cents));
        setCondition((CONDITIONS as readonly string[]).includes(l.condition) ? (l.condition as Condition) : 'Bon état');
        setCategory(l.category);
        setLbcCategory(l.lbc_category);
        setDescription(l.description);
        setKeywords(l.keywords);
        if (l.product_id) setProduct(await getProduct(db, l.product_id));
      } else if (params.productId) {
        const p = await getProduct(db, Number(params.productId));
        if (p) applyProduct(p, t);
      }
      if (!id) setTemplateId((cur) => cur ?? (t.find((x) => !x.category) ?? t[0])?.id ?? null);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  function applyProduct(p: Product, tpls: Template[] = templates) {
    setProduct(p);
    setTitle((t) => t || p.name);
    setPrice(centsToInput(p.price_cents));
    setCategory(p.category);
    setCompat(p.compatibility);
    setDescription((d) => d || p.description);
    setPhotos((ph) => [...ph, ...p.photos.filter((x) => !ph.includes(x))].slice(0, 10));
    const tpl = tpls.find((t) => t.category === p.category);
    if (tpl) setTemplateId(tpl.id);
  }

  const template = templates.find((t) => t.id === templateId) ?? null;

  async function generate() {
    if (!photos.length && !title && !product && !notes) {
      Alert.alert('Ajoutez une photo', "Ajoutez au moins une photo, une pièce du catalogue ou quelques mots pour que l'IA puisse travailler.");
      return;
    }
    setBusy('gen');
    try {
      const images = await Promise.all(photos.slice(0, 4).map(toAiBase64));
      const res = await generateListing({
        photos: images,
        hints: {
          name: product?.name ?? (title || undefined),
          reference: product?.reference || undefined,
          category,
          compatibility: compat || product?.compatibility || undefined,
          condition,
          notes: notes || undefined,
          catalogPriceEuros: product ? product.price_cents / 100 : undefined,
        },
        template: template?.body,
      });
      setAi(res);
      setTitle(res.title);
      setDescription(res.description);
      setKeywords(res.keywords.join(', '));
      if ((PRODUCT_CATEGORIES as readonly string[]).includes(res.suggested_category)) setCategory(res.suggested_category);
      if (!compat && res.identification.compatible_vehicles.length) setCompat(res.identification.compatible_vehicles.join(', '));
    } catch (e) {
      Alert.alert(e instanceof AiNotConfiguredError ? 'IA non configurée' : 'Génération impossible', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function fixSpelling() {
    if (!description.trim()) return;
    setBusy('fix');
    try {
      const [d, t] = await Promise.all([correctText(description), title.trim() ? correctText(title) : Promise.resolve({ text: title })]);
      setDescription(d.text);
      setTitle(t.text);
    } catch (e) {
      Alert.alert('Correction impossible', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function applyTemplate() {
    if (!template) return;
    setDescription(
      fillTemplate(template.body, {
        titre: title,
        reference: product?.reference ?? '',
        compatibilite: compat,
        etat: condition,
        description: description,
        prix: price ? `${price} €` : '',
      }),
    );
  }

  async function save(status: 'brouillon' | 'pret') {
    const cents = parseEuros(price);
    if (cents === null) return Alert.alert('Prix invalide', 'Exemple : 45 ou 45,90');
    if (status === 'pret' && (!title.trim() || !description.trim() || !cents || !photos.length)) {
      return Alert.alert('Annonce incomplète', 'Pour publier, il faut au moins une photo, un titre, une description et un prix.');
    }
    setBusy('save');
    try {
      const newId = await saveListing(db, {
        id,
        product_id: product?.id ?? null,
        title: title.trim(),
        description: description.trim(),
        price_cents: cents,
        condition,
        category,
        lbc_category: lbcCategory,
        keywords: keywords.trim(),
        photos,
        status,
      });
      router.dismissTo(`/annonce/${newId}`);
    } finally {
      setBusy(null);
    }
  }

  const priceCents = parseEuros(price) ?? 0;

  return (
    <Screen>
      <FadeIn style={{ gap: 10 }}>
        <SectionTitle>Photos</SectionTitle>
        <PhotoStrip photos={photos} onChange={setPhotos} />
      </FadeIn>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Txt variant="small" color={colors.textDim}>Pièce du catalogue</Txt>
            <Txt variant="h3" numberOfLines={1}>{product ? product.name : 'Aucune pièce sélectionnée'}</Txt>
            {product ? <Txt variant="small" color={colors.textMute}>{`${product.reference || 'Sans réf.'} · stock ${product.stock}`}</Txt> : null}
          </View>
          <Button label={product ? 'Changer' : 'Choisir'} icon="cube" variant="secondary" small onPress={() => setPickerOpen(true)} />
        </Row>
      </Card>

      <Card style={{ borderColor: colors.red, gap: 12 }}>
        <Row>
          <Badge label="ASSISTANT IA WR RACING" tone="red" />
        </Row>
        <Txt variant="small" color={colors.textDim}>
          L'IA analyse vos photos, identifie la pièce, rédige le titre et la description, propose un prix et des mots-clés. Vous relisez et modifiez tout avant publication.
        </Txt>
        <Field label="Infos pour l'IA (facultatif)" value={notes} onChangeText={setNotes} placeholder="Ex. : cylindre 70cc alu, peu servi, pour Derbi Senda…" />
        {templates.length ? (
          <ChipGroup
            label="Modèle de description"
            options={templates.map((t) => String(t.id))}
            labels={Object.fromEntries(templates.map((t) => [String(t.id), t.name]))}
            value={templateId ? String(templateId) : null}
            onChange={(v) => setTemplateId(Number(v))}
          />
        ) : null}
        <Button label="Générer mon annonce" icon="sparkles" onPress={generate} loading={busy === 'gen'} />
      </Card>

      {ai ? (
        <FadeIn>
          <Card style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="h3">Pièce identifiée</Txt>
              <Badge
                label={`Confiance ${ai.identification.confidence}`}
                tone={ai.identification.confidence === 'élevée' ? 'success' : ai.identification.confidence === 'moyenne' ? 'warning' : 'red'}
              />
            </Row>
            <Txt>{ai.identification.part_type}</Txt>
            <Txt variant="small" color={colors.textDim}>
              {`Marque : ${ai.identification.brand ?? 'non identifiée'} · Modèle : ${ai.identification.model ?? 'non identifié'}`}
            </Txt>
            {ai.identification.remarks ? <Txt variant="small" color={colors.textMute}>{ai.identification.remarks}</Txt> : null}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{`Prix indicatif : ${ai.price.low_eur} – ${ai.price.high_eur} €`}</Txt>
                <Txt variant="small" color={colors.textMute}>{ai.price.rationale}</Txt>
              </View>
            </Row>
            <Row>
              <Chip label={`${ai.price.low_eur} €`} onPress={() => setPrice(String(ai.price.low_eur))} />
              <Chip label={`${Math.round((ai.price.low_eur + ai.price.high_eur) / 2)} €`} onPress={() => setPrice(String(Math.round((ai.price.low_eur + ai.price.high_eur) / 2)))} />
              <Chip label={`${ai.price.high_eur} €`} onPress={() => setPrice(String(ai.price.high_eur))} />
            </Row>
            <Txt variant="tiny" color={colors.textMute}>Estimation IA sans accès aux prix Leboncoin en temps réel : vérifiez les annonces similaires.</Txt>
          </Card>
        </FadeIn>
      ) : null}

      <Field label="Titre" value={title} onChangeText={setTitle} placeholder="Ex. : Cylindre 70cc Derbi Senda Euro 2" maxHint={TITLE_MAX} />
      <Field label="Prix (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0" />
      <ChipGroup label="État" options={CONDITIONS} value={condition} onChange={setCondition} />
      <ChipGroup label="Catégorie WR Racing" options={PRODUCT_CATEGORIES} value={category as (typeof PRODUCT_CATEGORIES)[number]} onChange={setCategory} />
      <ChipGroup label="Catégorie Leboncoin (à choisir lors du dépôt)" options={LBC_CATEGORIES} value={lbcCategory as (typeof LBC_CATEGORIES)[number]} onChange={setLbcCategory} />
      <Field label="Compatibilité moto" value={compat} onChangeText={setCompat} placeholder="Ex. : Derbi Senda, Gilera SMT, Aprilia RX 50" />

      <Field label="Description" value={description} onChangeText={setDescription} multiline placeholder="Décrivez la pièce…" />
      <Row style={{ flexWrap: 'wrap' }}>
        <Button label="Corriger les fautes" icon="checkmark-done" variant="secondary" small onPress={fixSpelling} loading={busy === 'fix'} />
        <Button label="Appliquer le modèle" icon="document-text" variant="secondary" small onPress={applyTemplate} disabled={!template} />
      </Row>

      <Field label="Mots-clés" value={keywords} onChangeText={setKeywords} placeholder="cylindre, 70cc, derbi, senda…" hint="Leboncoin n'a pas de champ mots-clés : insérez-les en fin de description si vous le souhaitez." />
      {keywords.trim() ? (
        <Button
          label="Insérer les mots-clés dans la description"
          variant="ghost"
          small
          icon="add-circle-outline"
          onPress={() => setDescription((d) => `${d.trim()}\n\nMots-clés : ${keywords.trim()}`)}
        />
      ) : null}

      <Notice tone="info" title="Publication sur Leboncoin">
        À l'étape suivante, l'app prépare la publication : texte copié, photos enregistrées, ouverture du formulaire Leboncoin. La validation finale se fait dans Leboncoin.
      </Notice>

      <Button label="Prévisualiser" icon="eye" variant="secondary" onPress={() => setPreviewOpen(true)} />
      <Row>
        <Button label="Brouillon" icon="save-outline" variant="secondary" onPress={() => save('brouillon')} style={{ flex: 1 }} loading={busy === 'save'} />
        <Button label="Prête à publier" icon="rocket" onPress={() => save('pret')} style={{ flex: 1.4 }} loading={busy === 'save'} />
      </Row>

      <ProductPicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onPick={(p) => applyProduct(p)} />
      <Sheet visible={previewOpen} onClose={() => setPreviewOpen(false)} title="Aperçu">
        <ListingPreview title={title} description={description} price_cents={priceCents} condition={condition} photos={photos} />
        <Txt variant="small" color={colors.textMute}>{`Prix affiché : ${euros(priceCents)}`}</Txt>
      </Sheet>
    </Screen>
  );
}
