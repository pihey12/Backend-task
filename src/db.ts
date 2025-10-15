import Database from 'better-sqlite3';
import { CONFIG } from './config';


let db: Database.Database | null = null;


export function getDb() {
    if (!db) {
        db = new Database(CONFIG.SQLITE_PATH);
        db.pragma('journal_mode = WAL');
        db.prepare(`
CREATE TABLE IF NOT EXISTS users (
id INTEGER PRIMARY KEY AUTOINCREMENT,
first_name TEXT NOT NULL,
last_name TEXT NOT NULL,
birthday TEXT NOT NULL, -- YYYY-MM-DD
timezone TEXT NOT NULL, -- e.g. "Asia/Manila"
created_at TEXT NOT NULL DEFAULT (datetime('now')),
updated_at TEXT NOT NULL DEFAULT (datetime('now')),
last_sent_birthday_year INTEGER -- last year we successfully sent the birthday message
)
`).run();
    }
    return db!;
}
