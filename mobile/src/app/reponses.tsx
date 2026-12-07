import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Card, Field, IconButton, Row, Screen, Sheet, Txt } from '../components/ui';
import { QuickReply, deleteQuickReply, listQuickReplies, saveQuickReply } from '../db/repo';
import { useFocusData } from '../lib/useData';
import { colors } from '../theme';

export default function QuickReplies() {
  const { data, reload, db } = useFocusData(listQuickReplies);
  const [edit, setEdit] = useState<Partial<QuickReply> | null>(null);

  const save = async () => {
    if (!edit?.label?.trim() || !edit.body?.trim()) return Alert.alert('Champs requis', 'Renseignez un libellé et le texte.');
    await saveQuickReply(db, { id: edit.id, label: edit.label.trim(), body: edit.body.trim() });
    setEdit(null);
    reload();
  };

  return (
    <Screen>
      <Txt variant="small" color={colors.textDim}>Réponses WR Racing insérées en un geste dans vos messages. Elles restent toujours modifiables avant envoi.</Txt>
      {data?.map((r) => (
        <Card key={r.id} onPress={() => setEdit(r)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="h3" style={{ flex: 1 }}>{r.label}</Txt>
            <IconButton
              icon="trash-outline"
              label="Supprimer"
              color={colors.textMute}
              onPress={() =>
                Alert.alert('Supprimer cette réponse ?', r.label, [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteQuickReply(db, r.id); reload(); } },
                ])
              }
            />
          </Row>
          <Txt variant="small" color={colors.textDim}>{r.body}</Txt>
        </Card>
      ))}
      <Button label="Ajouter une réponse" icon="add" onPress={() => setEdit({ label: '', body: '' })} />

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Modifier la réponse' : 'Nouvelle réponse'}>
        <Field label="Libellé (bouton)" value={edit?.label ?? ''} onChangeText={(v) => setEdit((e) => ({ ...e, label: v }))} placeholder="Ex. : Envoi" />
        <Field label="Texte" value={edit?.body ?? ''} onChangeText={(v) => setEdit((e) => ({ ...e, body: v }))} multiline placeholder="Ex. : Envoi possible en Mondial Relay sous 24 h." />
        <Button label="Enregistrer" icon="checkmark" onPress={save} />
      </Sheet>
    </Screen>
  );
}
