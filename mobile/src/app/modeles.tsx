import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Badge, Button, Card, ChipGroup, Field, IconButton, Row, Screen, Sheet, Txt } from '../components/ui';
import { PRODUCT_CATEGORIES } from '../constants';
import { Template, deleteTemplate, listTemplates, saveTemplate } from '../db/repo';
import { useFocusData } from '../lib/useData';
import { colors } from '../theme';

const ALL = 'Toutes catégories';

export default function Templates() {
  const { data, reload, db } = useFocusData(listTemplates);
  const [edit, setEdit] = useState<Partial<Template> | null>(null);

  const save = async () => {
    if (!edit?.name?.trim() || !edit.body?.trim()) return Alert.alert('Champs requis', 'Renseignez un nom et le texte du modèle.');
    await saveTemplate(db, { id: edit.id, name: edit.name.trim(), category: edit.category ?? null, body: edit.body });
    setEdit(null);
    reload();
  };

  return (
    <Screen>
      <Txt variant="small" color={colors.textDim}>
        Variables disponibles : {'{titre} {reference} {compatibilite} {etat} {description} {prix}'}. L'IA s'inspire aussi du modèle choisi pour rédiger.
      </Txt>
      {data?.map((t) => (
        <Card key={t.id} onPress={() => setEdit(t)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="h3" style={{ flex: 1 }}>{t.name}</Txt>
            <Badge label={t.category ?? 'Général'} tone={t.category ? 'info' : 'mute'} />
            <IconButton
              icon="trash-outline"
              label="Supprimer"
              color={colors.textMute}
              onPress={() =>
                Alert.alert('Supprimer ce modèle ?', t.name, [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteTemplate(db, t.id); reload(); } },
                ])
              }
            />
          </Row>
          <Txt variant="small" color={colors.textDim} numberOfLines={4}>{t.body}</Txt>
        </Card>
      ))}
      <Button label="Nouveau modèle" icon="add" onPress={() => setEdit({ name: '', category: null, body: '{description}' })} />

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Modifier le modèle' : 'Nouveau modèle'}>
        <Field label="Nom" value={edit?.name ?? ''} onChangeText={(v) => setEdit((e) => ({ ...e, name: v }))} />
        <ChipGroup
          label="Catégorie par défaut"
          options={[ALL, ...PRODUCT_CATEGORIES]}
          value={edit?.category ?? ALL}
          onChange={(v) => setEdit((e) => ({ ...e, category: v === ALL ? null : v }))}
        />
        <Field label="Texte" value={edit?.body ?? ''} onChangeText={(v) => setEdit((e) => ({ ...e, body: v }))} multiline style={{ minHeight: 200 }} />
        <Button label="Enregistrer" icon="checkmark" onPress={save} />
      </Sheet>
    </Screen>
  );
}
