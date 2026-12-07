import type { SQLiteDatabase } from 'expo-sqlite';
import { SOLD_ORDER_STATUSES, type ConversationStatus, type ListingStatus, type OrderChannel, type OrderKind, type OrderStatus, type PaymentStatus } from '../constants';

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
  listing_id: number | null;
  conversation_id: number | null;
  title: string;
  quantity: number;
  price_cents: number;
  shipping_cents: number;
  status: OrderStatus;
  channel: OrderChannel;
  payment: PaymentStatus;
  carrier: string;
  tracking: string;
  /** Date limite d'envoi / de remise, format YYYY-MM-DD (heure locale). */
  ship_by: string | null;
  checklist: string[];
  stock_applied: number;
  notes: string;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  // Jointures
  client_name?: string | null;
  listing_title?: string | null;
  listing_photo?: string | null;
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
type OrderRow = Omit<Order, 'checklist' | 'listing_photo'> & { checklist: string; listing_photos?: string | null };
const parseOrder = (r: OrderRow): Order => {
  const { listing_photos, ...rest } = r;
  return { ...rest, checklist: safeJson(r.checklist), listing_photo: listing_photos ? safeJson(listing_photos)[0] ?? null : null };
};

const ORDER_SELECT = `SELECT o.*, c.name AS client_name, l.title AS listing_title, l.photos AS listing_photos
  FROM orders o
  LEFT JOIN clients c ON c.id = o.client_id
  LEFT JOIN listings l ON l.id = o.listing_id`;

export type OrderFilter = 'all' | 'open' | 'transit' | 'done' | 'demandes' | 'annulees' | 'late';

/**
 * Liste des commandes. Tri : en retard / échéance la plus proche d'abord pour les commandes à traiter,
 * plus récentes d'abord pour l'historique.
 */
export async function listOrders(db: SQLiteDatabase, filter: OrderFilter | OrderStatus = 'all', search = '') {
  const q = `%${search.trim()}%`;
  const where: Record<string, string> = {
    all: '1=1',
    open: `o.kind = 'commande' AND o.status IN ('attente_paiement','a_preparer','prete','litige')`,
    late: `o.status IN ('attente_paiement','a_preparer','prete') AND o.ship_by IS NOT NULL AND o.ship_by < date('now','localtime')`,
    transit: `o.status = 'expediee'`,
    done: `o.status = 'livree'`,
    demandes: `o.kind = 'demande' AND o.status NOT IN ('annulee','livree')`,
    annulees: `o.status = 'annulee'`,
  };
  const cond = where[filter] ?? 'o.status = ?';
  const params: (string | number)[] = where[filter] ? [] : [filter];
  const rows = await db.getAllAsync<OrderRow>(
    `${ORDER_SELECT}
     WHERE ${cond}
       AND (o.title LIKE ? OR IFNULL(c.name,'') LIKE ? OR IFNULL(c.lbc_pseudo,'') LIKE ? OR o.tracking LIKE ? OR o.notes LIKE ?)
     ORDER BY
       CASE o.status WHEN 'litige' THEN 0 WHEN 'a_preparer' THEN 1 WHEN 'prete' THEN 1 WHEN 'attente_paiement' THEN 2 WHEN 'demande' THEN 3 WHEN 'expediee' THEN 4 ELSE 5 END,
       CASE WHEN o.status IN ('attente_paiement','a_preparer','prete') THEN IFNULL(o.ship_by, '9999') ELSE '9999' END,
       o.updated_at DESC`,
    ...params, q, q, q, q, q,
  );
  return rows.map(parseOrder);
}

export async function getOrder(db: SQLiteDatabase, id: number) {
  const r = await db.getFirstAsync<OrderRow>(`${ORDER_SELECT} WHERE o.id = ?`, id);
  return r ? parseOrder(r) : null;
}

export const listOrdersForClient = async (db: SQLiteDatabase, clientId: number) =>
  (await db.getAllAsync<OrderRow>(`${ORDER_SELECT} WHERE o.client_id = ? ORDER BY o.updated_at DESC`, clientId)).map(parseOrder);

export const listOrdersForConversation = async (db: SQLiteDatabase, conversationId: number) =>
  (await db.getAllAsync<OrderRow>(`${ORDER_SELECT} WHERE o.conversation_id = ? ORDER BY o.updated_at DESC`, conversationId)).map(parseOrder);

export type OrderInput = Omit<
  Order,
  'id' | 'created_at' | 'updated_at' | 'stock_applied' | 'client_name' | 'listing_title' | 'listing_photo' | 'paid_at' | 'shipped_at' | 'delivered_at'
> & { id?: number };

/** Valeurs par défaut d'une nouvelle commande. */
export const emptyOrder = (patch: Partial<OrderInput> = {}): OrderInput => ({
  kind: 'commande',
  client_id: null,
  product_id: null,
  listing_id: null,
  conversation_id: null,
  title: '',
  quantity: 1,
  price_cents: 0,
  shipping_cents: 0,
  status: 'attente_paiement',
  channel: 'lbc_envoi',
  payment: 'attente',
  carrier: '',
  tracking: '',
  ship_by: null,
  checklist: [],
  notes: '',
  ...patch,
});

/**
 * Enregistre une commande.
 * - Horodate automatiquement paiement / envoi / fin.
 * - Le stock de la pièce liée est décrémenté une seule fois, au passage à « Expédiée » ou « Terminée »,
 *   et réintégré si la commande est ensuite annulée.
 */
export async function saveOrder(db: SQLiteDatabase, o: OrderInput) {
  let id = o.id;
  const checklist = JSON.stringify(o.checklist);
  await db.withTransactionAsync(async () => {
    const values = [
      o.kind, o.client_id, o.product_id, o.listing_id, o.conversation_id, o.title, o.quantity, o.price_cents, o.shipping_cents,
      o.status, o.channel, o.payment, o.carrier, o.tracking, o.ship_by, checklist, o.notes,
    ];
    if (id) {
      await db.runAsync(
        `UPDATE orders SET kind=?, client_id=?, product_id=?, listing_id=?, conversation_id=?, title=?, quantity=?, price_cents=?, shipping_cents=?,
           status=?, channel=?, payment=?, carrier=?, tracking=?, ship_by=?, checklist=?, notes=?, updated_at=datetime('now') WHERE id=?`,
        ...values, id,
      );
    } else {
      const r = await db.runAsync(
        `INSERT INTO orders (kind, client_id, product_id, listing_id, conversation_id, title, quantity, price_cents, shipping_cents,
           status, channel, payment, carrier, tracking, ship_by, checklist, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        ...values,
      );
      id = r.lastInsertRowId;
    }
    // Horodatages des étapes (une seule fois)
    await db.runAsync(
      `UPDATE orders SET
         paid_at = CASE WHEN paid_at IS NULL AND payment IN ('paye','verse') THEN datetime('now') ELSE paid_at END,
         shipped_at = CASE WHEN shipped_at IS NULL AND status IN ('expediee','livree') AND channel <> 'main_propre' THEN datetime('now') ELSE shipped_at END,
         delivered_at = CASE WHEN delivered_at IS NULL AND status = 'livree' THEN datetime('now') ELSE delivered_at END
       WHERE id = ?`,
      id!,
    );
    // Stock
    const cur = await db.getFirstAsync<{ stock_applied: number; product_id: number | null; quantity: number; status: OrderStatus }>(
      'SELECT stock_applied, product_id, quantity, status FROM orders WHERE id = ?',
      id!,
    );
    if (cur?.product_id && !cur.stock_applied && SOLD_ORDER_STATUSES.includes(cur.status)) {
      await db.runAsync('UPDATE products SET stock = MAX(stock - ?, 0) WHERE id = ?', cur.quantity, cur.product_id);
      await db.runAsync('UPDATE orders SET stock_applied = 1 WHERE id = ?', id!);
    } else if (cur?.product_id && cur.stock_applied && cur.status === 'annulee') {
      await db.runAsync('UPDATE products SET stock = stock + ? WHERE id = ?', cur.quantity, cur.product_id);
      await db.runAsync('UPDATE orders SET stock_applied = 0 WHERE id = ?', id!);
    }
  });
  return id!;
}

/** Supprime une commande et réintègre le stock s'il avait été décompté. */
export async function deleteOrder(db: SQLiteDatabase, id: number) {
  await db.withTransactionAsync(async () => {
    const cur = await db.getFirstAsync<{ stock_applied: number; product_id: number | null; quantity: number }>(
      'SELECT stock_applied, product_id, quantity FROM orders WHERE id = ?',
      id,
    );
    if (cur?.product_id && cur.stock_applied) {
      await db.runAsync('UPDATE products SET stock = stock + ? WHERE id = ?', cur.quantity, cur.product_id);
    }
    await db.runAsync('DELETE FROM orders WHERE id = ?', id);
  });
}

export async function getOrderStats(db: SQLiteDatabase) {
  const r = await db.getFirstAsync<{
    to_ship: number; late: number; waiting_payment: number; transit: number; disputes: number; demandes: number;
    month_sales: number; month_revenue: number; total_sales: number; total_revenue: number; money_pending: number;
  }>(
    `SELECT
      (SELECT COUNT(*) FROM orders WHERE kind='commande' AND status IN ('a_preparer','prete')) AS to_ship,
      (SELECT COUNT(*) FROM orders WHERE status IN ('attente_paiement','a_preparer','prete') AND ship_by IS NOT NULL AND ship_by < date('now','localtime')) AS late,
      (SELECT COUNT(*) FROM orders WHERE kind='commande' AND status='attente_paiement') AS waiting_payment,
      (SELECT COUNT(*) FROM orders WHERE status='expediee') AS transit,
      (SELECT COUNT(*) FROM orders WHERE status='litige') AS disputes,
      (SELECT COUNT(*) FROM orders WHERE kind='demande' AND status NOT IN ('annulee','livree')) AS demandes,
      (SELECT COUNT(*) FROM orders WHERE kind='commande' AND status IN ('expediee','livree') AND strftime('%Y-%m', IFNULL(shipped_at, IFNULL(delivered_at, updated_at))) = strftime('%Y-%m','now')) AS month_sales,
      (SELECT IFNULL(SUM(price_cents*quantity),0) FROM orders WHERE kind='commande' AND status IN ('expediee','livree') AND strftime('%Y-%m', IFNULL(shipped_at, IFNULL(delivered_at, updated_at))) = strftime('%Y-%m','now')) AS month_revenue,
      (SELECT COUNT(*) FROM orders WHERE kind='commande' AND status IN ('expediee','livree')) AS total_sales,
      (SELECT IFNULL(SUM(price_cents*quantity),0) FROM orders WHERE kind='commande' AND status IN ('expediee','livree')) AS total_revenue,
      (SELECT IFNULL(SUM(price_cents*quantity),0) FROM orders WHERE kind='commande' AND payment='paye' AND status NOT IN ('annulee')) AS money_pending`,
  );
  return r!;
}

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
      `SELECT COUNT(*) AS n FROM orders WHERE kind='commande' AND status NOT IN ('annulee','demande')
         AND strftime('%Y-%m', created_at) = strftime('%Y-%m','now')`,
    ),
    one(`SELECT COUNT(*) n FROM orders WHERE kind='commande' AND status IN ('a_preparer','prete')`),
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
  const urgentOrders = (await listOrders(db, 'open')).filter((o) => o.status !== 'attente_paiement').slice(0, 3);
  const lateOrders = await one(
    `SELECT COUNT(*) n FROM orders WHERE status IN ('attente_paiement','a_preparer','prete') AND ship_by IS NOT NULL AND ship_by < date('now','localtime')`,
  );
  return { activeListings, unread, interested, salesMonth, ordersToPrepare, lateOrders, urgentOrders, drafts, stockTotal, soldPieces, toRefresh, latest };
}

// ---------- Effacement ----------
export async function wipeAllData(db: SQLiteDatabase) {
  await db.execAsync(
    'DELETE FROM messages; DELETE FROM conversations; DELETE FROM orders; DELETE FROM clients; DELETE FROM listings; DELETE FROM products;',
  );
}
