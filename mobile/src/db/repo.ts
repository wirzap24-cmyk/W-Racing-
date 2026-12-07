import type { SQLiteDatabase } from 'expo-sqlite';
import type { ConversationStatus, ListingStatus, OrderKind, OrderStatus } from '../constants';

// ---------- Types ----------
export type Product = {
  id: number;
  name: string;
  reference: string;
  category: string;
  price_cents: number;
  description: string;
  stock: number;
  compatibility: string;
  photos: string[];
};

export type Listing = {
  id: number;
  product_id: number | null;
  title: string;
  description: string;
  price_cents: number;
  condition: string;
  category: string;
  lbc_category: string;
  keywords: string;
  photos: string[];
  status: ListingStatus;
  lbc_url: string;
  published_at: string | null;
  refreshed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Client = {
  id: number;
  name: string;
  lbc_pseudo: string;
  phone: string;
  email: string;
  city: string;
  notes: string;
  created_at: string;
};

export type Conversation = {
  id: number;
  client_id: number | null;
  listing_id: number | null;
  buyer_name: string;
  status: ConversationStatus;
  unread: number;
  notes: string;
  last_message_at: string;
  created_at: string;
  // Jointures
  listing_title?: string | null;
  last_body?: string | null;
  last_direction?: 'in' | 'out' | null;
};

export type Message = {
  id: number;
  conversation_id: number;
  direction: 'in' | 'out';
  body: string;
  created_at: string;
};

export type Order = {
  id: number;
  kind: OrderKind;
  client_id: number | null;
  product_id: number | null;
  title: string;
  quantity: number;
  price_cents: number;
  status: OrderStatus;
  stock_applied: number;
  notes: string;
  created_at: string;
  updated_at: string;
  client_name?: string | null;
};

export type QuickReply = { id: number; label: string; body: string; position: number };
export type Template = { id: number; name: string; category: string | null; body: string };

type Row<T> = Omit<T, 'photos'> & { photos: string };
const parsePhotos = <T extends { photos: string[] }>(r: Row<T>): T =>
  ({ ...r, photos: safeJson(r.photos) }) as unknown as T;

function safeJson(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// ---------- Produits ----------
export async function listProducts(db: SQLiteDatabase, search = '', category?: string) {
  const q = `%${search.trim()}%`;
  const rows = await db.getAllAsync<Row<Product>>(
    `SELECT * FROM products
     WHERE (name LIKE ? OR reference LIKE ? OR compatibility LIKE ?)
       AND (? IS NULL OR category = ?)
     ORDER BY category, name`,
    q, q, q, category ?? null, category ?? null,
  );
  return rows.map(parsePhotos<Product>);
}

export async function getProduct(db: SQLiteDatabase, id: number) {
  const r = await db.getFirstAsync<Row<Product>>('SELECT * FROM products WHERE id = ?', id);
  return r ? parsePhotos<Product>(r) : null;
}

export async function saveProduct(db: SQLiteDatabase, p: Omit<Product, 'id'> & { id?: number }) {
  const photos = JSON.stringify(p.photos);
  if (p.id) {
    await db.runAsync(
      `UPDATE products SET name=?, reference=?, category=?, price_cents=?, description=?, stock=?, compatibility=?, photos=?, updated_at=datetime('now') WHERE id=?`,
      p.name, p.reference, p.category, p.price_cents, p.description, p.stock, p.compatibility, photos, p.id,
    );
    return p.id;
  }
  const r = await db.runAsync(
    `INSERT INTO products (name, reference, category, price_cents, description, stock, compatibility, photos) VALUES (?,?,?,?,?,?,?,?)`,
    p.name, p.reference, p.category, p.price_cents, p.description, p.stock, p.compatibility, photos,
  );
  return r.lastInsertRowId;
}

export async function deleteProduct(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM products WHERE id = ?', id);
}

// ---------- Annonces ----------
export async function listListings(db: SQLiteDatabase, status?: ListingStatus) {
  const rows = await db.getAllAsync<Row<Listing>>(
    `SELECT * FROM listings WHERE (? IS NULL OR status = ?) ORDER BY updated_at DESC`,
    status ?? null, status ?? null,
  );
  return rows.map(parsePhotos<Listing>);
}

export async function getListing(db: SQLiteDatabase, id: number) {
  const r = await db.getFirstAsync<Row<Listing>>('SELECT * FROM listings WHERE id = ?', id);
  return r ? parsePhotos<Listing>(r) : null;
}

export type ListingInput = Pick<
  Listing,
  'product_id' | 'title' | 'description' | 'price_cents' | 'condition' | 'category' | 'lbc_category' | 'keywords' | 'photos' | 'status'
> & { id?: number };

export async function saveListing(db: SQLiteDatabase, l: ListingInput) {
  const photos = JSON.stringify(l.photos);
  if (l.id) {
    await db.runAsync(
      `UPDATE listings SET product_id=?, title=?, description=?, price_cents=?, condition=?, category=?, lbc_category=?, keywords=?, photos=?, status=?, updated_at=datetime('now') WHERE id=?`,
      l.product_id, l.title, l.description, l.price_cents, l.condition, l.category, l.lbc_category, l.keywords, photos, l.status, l.id,
    );
    return l.id;
  }
  const r = await db.runAsync(
    `INSERT INTO listings (product_id, title, description, price_cents, condition, category, lbc_category, keywords, photos, status) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    l.product_id, l.title, l.description, l.price_cents, l.condition, l.category, l.lbc_category, l.keywords, photos, l.status,
  );
  return r.lastInsertRowId;
}

/** Enregistre que l'utilisateur a publié lui-même l'annonce sur Leboncoin (déclaratif). */
export async function markListingPublished(db: SQLiteDatabase, id: number, url: string) {
  await db.runAsync(
    `UPDATE listings SET status='publie', lbc_url=?, published_at=COALESCE(published_at, datetime('now')), refreshed_at=datetime('now'), updated_at=datetime('now') WHERE id=?`,
    url.trim(), id,
  );
}

export async function markListingRefreshed(db: SQLiteDatabase, id: number) {
  await db.runAsync(`UPDATE listings SET refreshed_at=datetime('now'), updated_at=datetime('now') WHERE id=?`, id);
}

export async function setListingStatus(db: SQLiteDatabase, id: number, status: ListingStatus) {
  await db.runAsync(`UPDATE listings SET status=?, updated_at=datetime('now') WHERE id=?`, status, id);
}

export async function deleteListing(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM listings WHERE id = ?', id);
}

// ---------- Clients ----------
export async function listClients(db: SQLiteDatabase, search = '') {
  const q = `%${search.trim()}%`;
  return db.getAllAsync<Client>(
    `SELECT * FROM clients WHERE name LIKE ? OR lbc_pseudo LIKE ? OR city LIKE ? OR phone LIKE ? ORDER BY name`,
    q, q, q, q,
  );
}
export const getClient = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Client>('SELECT * FROM clients WHERE id = ?', id);

export async function saveClient(db: SQLiteDatabase, c: Omit<Client, 'id' | 'created_at'> & { id?: number }) {
  if (c.id) {
    await db.runAsync(
      'UPDATE clients SET name=?, lbc_pseudo=?, phone=?, email=?, city=?, notes=? WHERE id=?',
      c.name, c.lbc_pseudo, c.phone, c.email, c.city, c.notes, c.id,
    );
    return c.id;
  }
  const r = await db.runAsync(
    'INSERT INTO clients (name, lbc_pseudo, phone, email, city, notes) VALUES (?,?,?,?,?,?)',
    c.name, c.lbc_pseudo, c.phone, c.email, c.city, c.notes,
  );
  return r.lastInsertRowId;
}
export const deleteClient = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM clients WHERE id = ?', id);

// ---------- Conversations ----------
export async function listConversations(db: SQLiteDatabase, opts: { search?: string; filter?: 'all' | 'unread' | ConversationStatus } = {}) {
  const q = `%${(opts.search ?? '').trim()}%`;
  const f = opts.filter ?? 'all';
  return db.getAllAsync<Conversation>(
    `SELECT c.*, l.title AS listing_title,
       (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_body,
       (SELECT direction FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_direction
     FROM conversations c
     LEFT JOIN listings l ON l.id = c.listing_id
     WHERE (c.buyer_name LIKE ? OR IFNULL(l.title,'') LIKE ? OR c.notes LIKE ?)
       AND (
         (? = 'all' AND c.status <> 'archive') OR
         (? = 'unread' AND c.unread > 0) OR
         (c.status = ?)
       )
     ORDER BY c.unread > 0 DESC, c.last_message_at DESC`,
    q, q, q, f, f, f,
  );
}

export const getConversation = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Conversation>(
    `SELECT c.*, l.title AS listing_title FROM conversations c LEFT JOIN listings l ON l.id = c.listing_id WHERE c.id = ?`,
    id,
  );

export async function createConversation(
  db: SQLiteDatabase,
  c: { buyer_name: string; listing_id: number | null; client_id: number | null; firstMessage?: string },
) {
  const r = await db.runAsync(
    'INSERT INTO conversations (buyer_name, listing_id, client_id, unread) VALUES (?,?,?,?)',
    c.buyer_name, c.listing_id, c.client_id, c.firstMessage ? 1 : 0,
  );
  const id = r.lastInsertRowId;
  if (c.firstMessage?.trim()) {
    await db.runAsync('INSERT INTO messages (conversation_id, direction, body) VALUES (?,?,?)', id, 'in', c.firstMessage.trim());
  }
  return id;
}

export async function updateConversation(
  db: SQLiteDatabase,
  id: number,
  patch: Partial<Pick<Conversation, 'status' | 'notes' | 'listing_id' | 'client_id' | 'buyer_name' | 'unread'>>,
) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (!keys.length) return;
  const sets = keys.map((k) => `${k} = ?`).join(', ');
  await db.runAsync(`UPDATE conversations SET ${sets} WHERE id = ?`, ...keys.map((k) => patch[k] ?? null), id);
}

export const deleteConversation = (db: SQLiteDatabase, id: number) =>
  db.runAsync('DELETE FROM conversations WHERE id = ?', id);

export const listMessages = (db: SQLiteDatabase, conversationId: number) =>
  db.getAllAsync<Message>('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at, id', conversationId);

/**
 * Ajoute un message au fil.
 * - 'in'  : message de l'acheteur, recopié/collé depuis Leboncoin par l'utilisateur.
 * - 'out' : réponse que l'utilisateur a validée et envoyée lui-même depuis Leboncoin.
 */
export async function addMessage(db: SQLiteDatabase, conversationId: number, direction: 'in' | 'out', body: string) {
  await db.runAsync('INSERT INTO messages (conversation_id, direction, body) VALUES (?,?,?)', conversationId, direction, body.trim());
  await db.runAsync(
    `UPDATE conversations SET last_message_at = datetime('now'), unread = ?,
       status = CASE WHEN status = 'nouveau' AND ? = 'out' THEN 'en_cours' ELSE status END
     WHERE id = ?`,
    direction === 'in' ? 1 : 0, direction, conversationId,
  );
}

// ---------- Commandes / demandes ----------
export async function listOrders(db: SQLiteDatabase, status?: OrderStatus | 'open') {
  return db.getAllAsync<Order>(
    `SELECT o.*, c.name AS client_name FROM orders o LEFT JOIN clients c ON c.id = o.client_id
     WHERE (? IS NULL)
        OR (? = 'open' AND o.status IN ('demande','a_preparer','prete'))
        OR (o.status = ?)
     ORDER BY CASE o.status WHEN 'a_preparer' THEN 0 WHEN 'demande' THEN 1 WHEN 'prete' THEN 2 ELSE 3 END, o.updated_at DESC`,
    status ?? null, status ?? null, status ?? null,
  );
}
export const getOrder = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Order>(
    'SELECT o.*, c.name AS client_name FROM orders o LEFT JOIN clients c ON c.id = o.client_id WHERE o.id = ?',
    id,
  );

const SOLD_STATUSES: OrderStatus[] = ['expediee', 'livree'];

/** Enregistre une commande. Le stock du produit lié est décrémenté une seule fois, lorsqu'elle passe à « Expédiée » ou « Livrée ». */
export async function saveOrder(
  db: SQLiteDatabase,
  o: Omit<Order, 'id' | 'created_at' | 'updated_at' | 'stock_applied' | 'client_name'> & { id?: number },
) {
  let id = o.id;
  await db.withTransactionAsync(async () => {
    if (id) {
      await db.runAsync(
        `UPDATE orders SET kind=?, client_id=?, product_id=?, title=?, quantity=?, price_cents=?, status=?, notes=?, updated_at=datetime('now') WHERE id=?`,
        o.kind, o.client_id, o.product_id, o.title, o.quantity, o.price_cents, o.status, o.notes, id,
      );
    } else {
      const r = await db.runAsync(
        `INSERT INTO orders (kind, client_id, product_id, title, quantity, price_cents, status, notes) VALUES (?,?,?,?,?,?,?,?)`,
        o.kind, o.client_id, o.product_id, o.title, o.quantity, o.price_cents, o.status, o.notes,
      );
      id = r.lastInsertRowId;
    }
    const cur = await db.getFirstAsync<{ stock_applied: number; product_id: number | null; quantity: number; status: OrderStatus }>(
      'SELECT stock_applied, product_id, quantity, status FROM orders WHERE id = ?',
      id!,
    );
    if (cur && cur.product_id && !cur.stock_applied && SOLD_STATUSES.includes(cur.status)) {
      await db.runAsync('UPDATE products SET stock = MAX(stock - ?, 0) WHERE id = ?', cur.quantity, cur.product_id);
      await db.runAsync('UPDATE orders SET stock_applied = 1 WHERE id = ?', id!);
    }
  });
  return id!;
}
export const deleteOrder = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM orders WHERE id = ?', id);

// ---------- Réponses rapides & modèles ----------
export const listQuickReplies = (db: SQLiteDatabase) =>
  db.getAllAsync<QuickReply>('SELECT * FROM quick_replies ORDER BY position, id');

export async function saveQuickReply(db: SQLiteDatabase, r: { id?: number; label: string; body: string }) {
  if (r.id) {
    await db.runAsync('UPDATE quick_replies SET label=?, body=? WHERE id=?', r.label, r.body, r.id);
  } else {
    await db.runAsync(
      'INSERT INTO quick_replies (label, body, position) VALUES (?, ?, (SELECT IFNULL(MAX(position),0)+1 FROM quick_replies))',
      r.label, r.body,
    );
  }
}
export const deleteQuickReply = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM quick_replies WHERE id=?', id);

export const listTemplates = (db: SQLiteDatabase) => db.getAllAsync<Template>('SELECT * FROM templates ORDER BY name');
export async function saveTemplate(db: SQLiteDatabase, t: { id?: number; name: string; category: string | null; body: string }) {
  if (t.id) await db.runAsync('UPDATE templates SET name=?, category=?, body=? WHERE id=?', t.name, t.category, t.body, t.id);
  else await db.runAsync('INSERT INTO templates (name, category, body) VALUES (?,?,?)', t.name, t.category, t.body);
}
export const deleteTemplate = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM templates WHERE id=?', id);

// ---------- Réglages (non sensibles) ----------
export async function getSetting(db: SQLiteDatabase, key: string, fallback = '') {
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? fallback;
}
export const setSetting = (db: SQLiteDatabase, key: string, value: string) =>
  db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);

// ---------- Tableau de bord ----------
export async function getDashboard(db: SQLiteDatabase, refreshDays: number) {
  const one = async (sql: string, ...p: (string | number)[]) =>
    (await db.getFirstAsync<{ n: number }>(sql, ...p))?.n ?? 0;
  const [activeListings, unread, interested, salesMonth, ordersToPrepare, drafts, stockTotal, soldPieces] = await Promise.all([
    one(`SELECT COUNT(*) n FROM listings WHERE status='publie'`),
    one(`SELECT COUNT(*) n FROM conversations WHERE unread > 0`),
    one(`SELECT COUNT(*) n FROM conversations WHERE status IN ('interesse','negociation')`),
    one(
      `SELECT (SELECT COUNT(*) FROM orders WHERE status IN ('expediee','livree') AND kind='commande' AND strftime('%Y-%m', updated_at) = strftime('%Y-%m','now'))
            + (SELECT COUNT(*) FROM listings WHERE status='vendu' AND strftime('%Y-%m', updated_at) = strftime('%Y-%m','now')) AS n`,
    ),
    one(`SELECT COUNT(*) n FROM orders WHERE status='a_preparer'`),
    one(`SELECT COUNT(*) n FROM listings WHERE status IN ('brouillon','pret')`),
    one(`SELECT IFNULL(SUM(stock),0) n FROM products`),
    one(`SELECT IFNULL(SUM(quantity),0) n FROM orders WHERE status IN ('expediee','livree')`),
  ]);
  const toRefresh = (
    await db.getAllAsync<Row<Listing>>(
      `SELECT * FROM listings WHERE status='publie' AND julianday('now') - julianday(IFNULL(refreshed_at, published_at)) >= ? ORDER BY IFNULL(refreshed_at, published_at) LIMIT 5`,
      refreshDays,
    )
  ).map(parsePhotos<Listing>);
  const latest = (await listConversations(db)).slice(0, 5);
  return { activeListings, unread, interested, salesMonth, ordersToPrepare, drafts, stockTotal, soldPieces, toRefresh, latest };
}

// ---------- Effacement ----------
export async function wipeAllData(db: SQLiteDatabase) {
  await db.execAsync(
    'DELETE FROM messages; DELETE FROM conversations; DELETE FROM orders; DELETE FROM clients; DELETE FROM listings; DELETE FROM products;',
  );
}
