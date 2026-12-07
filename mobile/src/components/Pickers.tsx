import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Badge, EmptyState, ListItem, SearchBar, Sheet, Thumb } from './ui';
import { Client, Listing, Product, listClients, listListings, listProducts } from '../db/repo';
import { euros } from '../lib/format';

export function ProductPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (p: Product) => void }) {
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Product[]>([]);
  useEffect(() => {
    if (visible) listProducts(db, q).then(setItems);
  }, [db, q, visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Catalogue WR Racing">
      <SearchBar value={q} onChangeText={setQ} placeholder="Nom, référence, modèle de moto…" />
      {items.length === 0 && <EmptyState icon="cube-outline" title="Aucune pièce" text="Ajoutez vos pièces dans l'onglet Catalogue." />}
      {items.map((p) => (
        <ListItem
          key={p.id}
          title={p.name}
          subtitle={`${p.reference ? p.reference + ' · ' : ''}${euros(p.price_cents)} · ${p.category}`}
          left={<Thumb uri={p.photos[0]} size={44} />}
          right={<Badge label={`Stock ${p.stock}`} tone={p.stock > 0 ? 'success' : 'red'} />}
          onPress={() => {
            onPick(p);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

export function ClientPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (c: Client) => void }) {
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Client[]>([]);
  useEffect(() => {
    if (visible) listClients(db, q).then(setItems);
  }, [db, q, visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Choisir un client">
      <SearchBar value={q} onChangeText={setQ} placeholder="Nom, pseudo, ville…" />
      {items.length === 0 && <EmptyState icon="people-outline" title="Aucun client" text="Créez vos clients depuis l'onglet Gestion." />}
      {items.map((c) => (
        <ListItem
          key={c.id}
          title={c.name}
          subtitle={[c.lbc_pseudo, c.city, c.phone].filter(Boolean).join(' · ')}
          onPress={() => {
            onPick(c);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

export function ListingPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (l: Listing) => void }) {
  const db = useSQLiteContext();
  const [items, setItems] = useState<Listing[]>([]);
  useEffect(() => {
    if (visible) listListings(db).then(setItems);
  }, [db, visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Annonce concernée">
      {items.length === 0 && <EmptyState icon="pricetags-outline" title="Aucune annonce" text="Créez d'abord une annonce." />}
      {items.map((l) => (
        <ListItem
          key={l.id}
          title={l.title || 'Sans titre'}
          subtitle={euros(l.price_cents)}
          left={<Thumb uri={l.photos[0]} size={44} />}
          onPress={() => {
            onPick(l);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}
