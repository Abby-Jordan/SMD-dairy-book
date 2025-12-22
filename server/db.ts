import path from "path";
import fs from "fs";

let _db: any = null;

export const getDb = () => {
  if (!_db) {
    const dataDir = path.join(process.cwd(), "data");
    const dbPath = path.join(dataDir, "dairybook.db");

    // Only try to create directory if we are not in a serverless environment or if we really need to
    // But on Vercel, we should ideally not be using SQLite if DATABASE_URL is present.
    if (!process.env.VERCEL) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Lazy load better-sqlite3 only when needed
    // Use dynamic import or require if necessary for native modules
    const Database = require("better-sqlite3");
    _db = new Database(dbPath);
    _db.pragma("journal_mode = WAL");
  }
  return _db;
};

// For backward compatibility but should be used carefully
export const db = undefined as any; // We will fix consumers to use getDb() or handle this better

export function initDb() {
  const database = getDb();
  database.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS shops (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL REFERENCES shops(id),
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      balance REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL REFERENCES shops(id),
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS milk_entries (
      id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL REFERENCES shops(id),
      provider TEXT NOT NULL,
      date TEXT NOT NULL,
      time_of_day TEXT NOT NULL,
      litres REAL NOT NULL,
      fat REAL,
      rate REAL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL REFERENCES shops(id),
      date TEXT NOT NULL,
      customer_name TEXT,
      description TEXT,
      quantity REAL NOT NULL,
      price REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL REFERENCES shops(id),
      name TEXT NOT NULL,
      role TEXT,
      daily_rate REAL NOT NULL,
      created_date TEXT NOT NULL,
      deleted_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // Migration: ensure staff table has created_date and deleted_date columns
  const staffColumns = database.prepare("PRAGMA table_info(staff)").all() as any[];
  const hasCreatedDate = staffColumns.some((col) => col.name === "created_date");
  const hasDeletedDate = staffColumns.some((col) => col.name === "deleted_date");

  if (!hasCreatedDate) {
    database.prepare("ALTER TABLE staff ADD COLUMN created_date TEXT").run();
    database.prepare("UPDATE staff SET created_date = date('now') WHERE created_date IS NULL").run();
  }
  if (!hasDeletedDate) {
    database.prepare("ALTER TABLE staff ADD COLUMN deleted_date TEXT").run();
  }

  database.prepare(`
    CREATE TABLE IF NOT EXISTS staff_attendance (
      id TEXT PRIMARY KEY,
      staff_id TEXT NOT NULL REFERENCES staff(id),
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  database.prepare(`
    CREATE TABLE IF NOT EXISTS customer_payments (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id),
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      kind TEXT NOT NULL,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

