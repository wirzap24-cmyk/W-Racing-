import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useLayoutEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { ListingPicker } from '../../components/Pickers';
import { Badge, Button, Card, Chip, ChipGroup, Field, FadeIn, Notice, Row, Screen, SectionTitle, Sheet, Txt } from '../../components/ui';
import { CONVERSATION_STATUS, ConversationStatus } from '../../constants';
import {
  addMessage,
  deleteConversation,
  getConversation,
  getListing,
  listMessages,
  listOrdersForConversation,
  listQuickReplies,
  saveClient,
  updateConversation,
} from '../../db/repo';
import {
  AiNotConfiguredError,
  ConversationSummary,
  ListingContext,
  SuggestedReplies,
  correctText,
  rewriteReply,
  suggestReplies,
  summarizeConversation,
} from '../../lib/ai';
import { relative } from '../../lib/format';
import { copy, getLbcLinks, openLbc } from '../../lib/leboncoin';
import { scheduleReminder } from '../../lib/reminders';
import { useFocusData } from '../../lib/useData';
import { colors, radius } from '../../theme';

const STATUSES = Object.keys(CONVERSATION_STATUS) as ConversationStatus[];
const STYLES = ['Plus courtois', 'Plus court', 'Plus commercial', 'Ferme sur le prix', 'Plus détaillé'];

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const { data, reload, db } = useFocusData(
    async (db) => {
      const conv = await getConversation(db, Number(id));
      if (!conv) return null;
      const [messages, quick, listing, orders] = await Promise.all([
        listMessages(db, conv.id),
        listQuickReplies(db),
        conv.listing_id ? getListing(db, conv.listing_id) : Promise.resolve(null),
        listOrdersForConversation(db, conv.id),
      ]);
      return { conv, messages, quick, listing, orders };
    },
    [id],
  );

  const [draft, setDraft] = useState('');
  const [incoming, setIncoming] = useState('');
  const [incomingOpen, setIncomingOpen] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [floor, setFloor] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestedReplies | null>(null);
  const [summary, setSummary] = useState<ConversationSummary | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingOut, setPendingOut] = useState<string | null>(null);
  const [notes, setNotes] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (data?.conv) nav.setOptions({ title: data.conv.buyer_name });
  }, [nav, data?.conv]);

  if (!data) return <Screen>{null}</Screen>;
  const { conv, messages, quick, listing, orders } = data;

  const listingCtx: ListingContext = listing
    ? { title: listing.title, price_eur: listing.price_cents / 100, description: listing.description, condition: listing.condition }
    : null;
  const turns = messages.map((m) => ({ direction: m.direction, body: m.body }));

  const run = async <T,>(key: string, fn: () => Promise<T>, onOk: (r: T) => void) => {
    setBusy(key);
    try {
      onOk(await fn());
    } catch (e) {
      Alert.alert(e instanceof AiNotConfiguredError ? 'IA non configurée' : 'Assistant IA', (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const markRead = async () => {
    if (conv.unread) {
      await updateConversation(db, conv.id, { unread: 0 });
      reload();
    }
  };

  const addIncoming = async () => {
    if (!incoming.trim()) return;
    await addMessage(db, conv.id, 'in', incoming);
    setIncoming('');
    setIncomingOpen(false);
    setSuggestions(null);
    reload();
  };

  const validateAndOpen = () => {
    const text = draft.trim();
    if (!text) return;
    Alert.alert(
      'Valider la réponse',
      `« ${text} »\n\nLe message sera copié et la messagerie Leboncoin s'ouvrira : collez-le et envoyez-le vous-même.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Copier et ouvrir',
          onPress: async () => {
            await copy(text);
            setPendingOut(text);
            await openLbc((await getLbcLinks(db)).messages);
          },
        },
      ],
    );
  };

  const confirmSent = async () => {
    if (!pendingOut) return;
    await addMessage(db, conv.id, 'out', pendingOut);
    setPendingOut(null);
    setDraft('');
    setSuggestions(null);
    reload();
  };

  const setStatus = async (s: ConversationStatus) => {
    await updateConversation(db, conv.id, { status: s });
    reload();
  };

  const remind = () =>
    Alert.alert('Rappel de relance', `Relancer ${conv.buyer_name} dans :`, [
      ...[
        ['2 heures', 2],
        ['Demain', 24],
        ['3 jours', 72],
      ].map(([label, h]) => ({
        text: label as string,
        onPress: async () => {
          try {
            await scheduleReminder(`Relancer ${conv.buyer_name}`, listing ? `Annonce : ${listing.title}` : 'Conversation Leboncoin', h as number, { conversationId: conv.id });
            Alert.alert('Rappel programmé', `Notification locale dans ${label}.`);
          } catch (e) {
            Alert.alert('Rappel', (e as Error).message);
          }
        },
      })),
      { text: 'Annuler', style: 'cancel' as const },
    ]);

  const createClient = async () => {
    const cid = await saveClient(db, { name: conv.buyer_name, lbc_pseudo: conv.buyer_name, phone: '', email: '', city: '', notes: '' });
    await updateConversation(db, conv.id, { client_id: cid });
    router.push(`/client/${cid}`);
  };

  const remove = () =>
    Alert.alert('Supprimer la conversation ?', "Elle sera supprimée de l'app uniquement.", [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteConversation(db, conv.id); router.back(); } },
    ]);

  return (
    <Screen>
      {/* En-tête */}
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge label={CONVERSATION_STATUS[conv.status].label} tone={CONVERSATION_STATUS[conv.status].tone} />
          <Row>
            <Button label="Relance" icon="alarm-outline" variant="secondary" small onPress={remind} />
            <Button label="" icon="trash-outline" variant="danger" small onPress={remove} />
          </Row>
        </Row>
        <Card style={{ backgroundColor: colors.surfaceAlt, padding: 12 }} onPress={() => (listing ? router.push(`/annonce/${listing.id}`) : setListingOpen(true))}>
          <Txt variant="small" color={colors.textDim}>Annonce concernée</Txt>
          <Txt variant="h3" numberOfLines={1}>{listing ? listing.title : 'Associer une annonce'}</Txt>
        </Card>
        <ChipGroup label="Classer" options={STATUSES} value={conv.status} onChange={setStatus} labels={Object.fromEntries(STATUSES.map((s) => [s, CONVERSATION_STATUS[s].label]))} />
        <Row>
          {conv.client_id ? (
            <Button label="Fiche client" icon="person-outline" variant="ghost" small style={{ flex: 1 }} onPress={() => router.push(`/client/${conv.client_id}`)} />
          ) : (
            <Button label="Créer fiche client" icon="person-add-outline" variant="ghost" small style={{ flex: 1 }} onPress={createClient} />
          )}
          {orders.length ? (
            <Button label={`Commande #${orders[0].id}`} icon="receipt-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => router.push(`/commande/${orders[0].id}`)} />
          ) : (
            <Button
              label="Créer la commande"
              icon="receipt-outline"
              small
              style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/commande/[id]', params: { id: 'new', conversationId: String(conv.id) } })}
            />
          )}
        </Row>
      </Card>

      {/* Résumé IA */}
      <Row>
        <Button
          label="Résumer"
          icon="reader-outline"
          variant="secondary"
          small
          disabled={!messages.length}
          loading={busy === 'sum'}
          onPress={() => run('sum', () => summarizeConversation({ conversation: turns, listing: listingCtx }), setSummary)}
        />
        {conv.unread ? <Button label="Marquer comme traité" icon="checkmark-done" variant="secondary" small onPress={markRead} /> : null}
      </Row>
      {summary ? (
        <FadeIn>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt variant="h3">Résumé</Txt>
              <Badge label={`Intérêt ${summary.interest_level}`} tone={summary.interest_level === 'fort' ? 'success' : summary.interest_level === 'moyen' ? 'warning' : 'mute'} />
            </Row>
            <Txt variant="small" color={colors.textDim}>{summary.summary}</Txt>
            {summary.key_points.map((k) => (
              <Txt key={k} variant="small">{`• ${k}`}</Txt>
            ))}
            <Txt variant="small" color={colors.red}>{`➜ ${summary.next_action}`}</Txt>
          </Card>
        </FadeIn>
      ) : null}

      {/* Fil */}
      <SectionTitle action={{ label: '+ Message reçu', onPress: () => setIncomingOpen(true) }}>Conversation</SectionTitle>
      {messages.length === 0 && <Txt variant="small" color={colors.textMute}>Aucun message. Collez le message de l'acheteur avec « + Message reçu ».</Txt>}
      {messages.map((m) => (
        <View
          key={m.id}
          style={{
            alignSelf: m.direction === 'in' ? 'flex-start' : 'flex-end',
            maxWidth: '85%',
            backgroundColor: m.direction === 'in' ? colors.surfaceAlt : colors.red,
            borderRadius: radius.lg,
            borderBottomLeftRadius: m.direction === 'in' ? 4 : radius.lg,
            borderBottomRightRadius: m.direction === 'out' ? 4 : radius.lg,
            padding: 12,
            gap: 4,
          }}
        >
          <Text selectable style={{ color: colors.white, fontSize: 15, lineHeight: 21 }}>{m.body}</Text>
          <Text style={{ color: m.direction === 'in' ? colors.textMute : 'rgba(255,255,255,0.75)', fontSize: 11 }}>
            {`${m.direction === 'in' ? 'Reçu' : 'Envoyé via Leboncoin'} · ${relative(m.created_at)}`}
          </Text>
        </View>
      ))}

      {pendingOut ? (
        <Notice tone="warning" icon="help-circle" title="Avez-vous envoyé le message dans Leboncoin ?">
          <Row style={{ marginTop: 6 }}>
            <Button label="Oui, enregistrer" icon="checkmark" small onPress={confirmSent} />
            <Button label="Non" variant="secondary" small onPress={() => setPendingOut(null)} />
          </Row>
        </Notice>
      ) : null}

      {/* Composition */}
      <SectionTitle>Répondre</SectionTitle>
      <Row style={{ flexWrap: 'wrap' }}>
        {quick.map((q) => (
          <Chip key={q.id} label={q.label} onPress={() => setDraft((d) => (d.trim() ? `${d.trim()}\n${q.body}` : q.body))} />
        ))}
        <Chip label="✎ Gérer" onPress={() => router.push('/reponses')} />
      </Row>

      <Card style={{ borderColor: colors.red, gap: 10 }}>
        <Badge label="ASSISTANT IA" tone="red" />
        <Field label="Consigne (facultatif)" value={instruction} onChangeText={setInstruction} placeholder="Ex. : proposer l'envoi Mondial Relay, refuser à moins de 40 €…" />
        <Field label="Prix plancher pour négocier (€, facultatif)" value={floor} onChangeText={setFloor} keyboardType="decimal-pad" placeholder="Ex. : 40" />
        <Button
          label="Proposer une réponse"
          icon="sparkles"
          loading={busy === 'sug'}
          disabled={!messages.length}
          onPress={() =>
            run(
              'sug',
              () =>
                suggestReplies({
                  conversation: turns,
                  listing: listingCtx,
                  instruction: instruction || undefined,
                  floorPriceEur: floor ? Number(floor.replace(',', '.')) || undefined : undefined,
                }),
              setSuggestions,
            )
          }
        />
        {suggestions ? (
          <FadeIn style={{ gap: 8 }}>
            <Txt variant="small" color={colors.textDim}>{`Demande comprise : ${suggestions.understanding}`}</Txt>
            {suggestions.negotiation_advice ? <Txt variant="small" color={colors.warning}>{`💡 ${suggestions.negotiation_advice}`}</Txt> : null}
            {suggestions.replies.map((r) => (
              <Card key={r.label} style={{ backgroundColor: colors.surfaceAlt, padding: 12 }} onPress={() => setDraft(r.text)}>
                <Txt variant="tiny" color={colors.red}>{r.label.toUpperCase()}</Txt>
                <Txt variant="small">{r.text}</Txt>
              </Card>
            ))}
            <Txt variant="tiny" color={colors.textMute}>Touchez une proposition pour la reprendre dans votre réponse.</Txt>
          </FadeIn>
        ) : null}
      </Card>

      <Field label="Votre réponse" value={draft} onChangeText={setDraft} multiline placeholder="Écrivez ou choisissez une réponse…" />
      {draft.trim() ? (
        <Row style={{ flexWrap: 'wrap' }}>
          {STYLES.map((s) => (
            <Chip key={s} label={busy === s ? '…' : s} onPress={() => run(s, () => rewriteReply({ text: draft, style: s }), (r) => setDraft(r.text))} />
          ))}
          <Chip label={busy === 'fix' ? '…' : 'Corriger'} onPress={() => run('fix', () => correctText(draft), (r) => setDraft(r.text))} />
        </Row>
      ) : null}
      <Button label="Valider, copier et ouvrir Leboncoin" icon="send" onPress={validateAndOpen} disabled={!draft.trim()} />
      <Txt variant="tiny" color={colors.textMute}>Aucun message n'est jamais envoyé automatiquement : vous validez ici, puis vous l'envoyez dans Leboncoin.</Txt>

      <Field
        label="Notes internes"
        value={notes ?? conv.notes}
        onChangeText={setNotes}
        onEndEditing={async () => {
          if (notes !== null) await updateConversation(db, conv.id, { notes });
        }}
        multiline
        placeholder="Infos utiles sur ce client…"
      />

      <Sheet visible={incomingOpen} onClose={() => setIncomingOpen(false)} title="Message reçu">
        <Txt variant="small" color={colors.textDim}>Copiez le message dans Leboncoin, puis collez-le ici.</Txt>
        <Field label="Message de l'acheteur" value={incoming} onChangeText={setIncoming} multiline />
        <Row>
          <Button label="Coller" icon="clipboard-outline" variant="secondary" small onPress={async () => setIncoming(await Clipboard.getStringAsync())} />
          <Button label="Ajouter" icon="add" small onPress={addIncoming} />
        </Row>
      </Sheet>
      <ListingPicker
        visible={listingOpen}
        onClose={() => setListingOpen(false)}
        onPick={async (l) => {
          await updateConversation(db, conv.id, { listing_id: l.id });
          reload();
        }}
      />
    </Screen>
  );
}
