import type { SQLiteDatabase } from 'expo-sqlite';
import { secureGet, secureSet } from '../lib/secure';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { DEFAULT_QUICK_REPLIES, DEFAULT_TEMPLATES } from '../constants';

export const DB_NAME = 'wrracing.db';
const DB_KEY_ID = 'wrracing_db_key';
const SCHEMA_VERSION = 2;

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Clé de chiffrement de la base (SQLCipher), générée aléatoirement au premier lancement
 * et conservée uniquement dans le trousseau sécurisé du téléphone (Keychain / Keystore).
 */
async function getOrCreateDbKey(): Promise<string> {
  let key = await secureGet(DB_KEY_ID);
  if (!key) {
    key = toHex(Crypto.getRandomBytes(32));
    await secureSet(DB_KEY_ID, key);
  }
  return key;
}

export async function initDatabase(db: SQLiteDatabase) {
  if (Platform.OS !== 'web') {
    const key = await getOrCreateDbKey();
    // Doit être la première instruction exécutée sur la connexion (sans effet si SQLCipher n'est pas compilé, ex. Expo Go).
    await db.execAsync(`PRAGMA key = "x'${key}'";`);
  }
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        reference TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        price_cents INTEGER NOT NULL DEFAULT 0,
        description TEXT NOT NULL DEFAULT '',
        stock INTEGER NOT NULL DEFAULT 0,
        compatibility TEXT NOT NULL DEFAULT '',
        photos TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS listings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        title TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        price_cents INTEGER NOT NULL DEFAULT 0,
        condition TEXT NOT NULL DEFAULT 'Bon état',
        category TEXT NOT NULL DEFAULT 'Pièces diverses',
        lbc_category TEXT NOT NULL DEFAULT 'Équipement moto',
        keywords TEXT NOT NULL DEFAULT '',
        photos TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'brouillon',
        lbc_url TEXT NOT NULL DEFAULT '',
        published_at TEXT,
        refreshed_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        lbc_pseudo TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
        listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
        buyer_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'nouveau',
        unread INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        direction TEXT NOT NULL CHECK (direction IN ('in','out')),
        body TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL DEFAULT 'commande',
        client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        price_cents INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'a_preparer',
        stock_applied INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS quick_replies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        label TEXT NOT NULL,
        body TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT,
        body TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
      CREATE INDEX IF NOT EXISTS idx_conv_last ON conversations(last_message_at);
    `);

    await db.withTransactionAsync(async () => {
      for (const [i, r] of DEFAULT_QUICK_REPLIES.entries()) {
        await db.runAsync('INSERT INTO quick_replies (label, body, position) VALUES (?, ?, ?)', r.label, r.body, i);
      }
      for (const t of DEFAULT_TEMPLATES) {
        await db.runAsync('INSERT INTO templates (name, category, body) VALUES (?, ?, ?)', t.name, t.category, t.body);
      }
    });
  }

  if (version < 2) {
    // v2 : suivi complet des commandes Leboncoin (mode de vente, paiement, envoi, échéance, préparation).
    await db.execAsync(`
      ALTER TABLE orders ADD COLUMN channel TEXT NOT NULL DEFAULT 'lbc_envoi';
      ALTER TABLE orders ADD COLUMN payment TEXT NOT NULL DEFAULT 'attente';
      ALTER TABLE orders ADD COLUMN carrier TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN tracking TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN shipping_cents INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE orders ADD COLUMN ship_by TEXT;
      ALTER TABLE orders ADD COLUMN listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL;
      ALTER TABLE orders ADD COLUMN conversation_id INTEGER REFERENCES conversations(id) ON DELETE SET NULL;
      ALTER TABLE orders ADD COLUMN checklist TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE orders ADD COLUMN paid_at TEXT;
      ALTER TABLE orders ADD COLUMN shipped_at TEXT;
      ALTER TABLE orders ADD COLUMN delivered_at TEXT;
      UPDATE orders SET payment = 'verse', delivered_at = updated_at WHERE status = 'livree';
      UPDATE orders SET payment = 'paye', shipped_at = updated_at WHERE status = 'expediee';
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, ship_by);
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}
