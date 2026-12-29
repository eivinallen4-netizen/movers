/*
 * Tables behind the office CRM (/admin). Plain .mjs so scripts/crm-login.mjs can use the same list.
 * Leads themselves stay in quotes, leads and offer_leads; the CRM uses their `status` and `follow_up_on`.
 */

export const CRM_SCHEMA = [
  // password_hash is null until the person opens their link and picks one.
  `CREATE TABLE IF NOT EXISTS crm_users (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    is_owner INTEGER NOT NULL DEFAULT 0,
    disabled INTEGER NOT NULL DEFAULT 0,
    password_hash TEXT,
    link_hash TEXT,
    link_expires_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS crm_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  // Wrong passwords, so guessing gets locked out on every server at once.
  `CREATE TABLE IF NOT EXISTS crm_login_failures (
    who TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  // Notes people type, plus an automatic line for every change.
  `CREATE TABLE IF NOT EXISTS crm_history (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    kind TEXT NOT NULL,
    lead_id TEXT NOT NULL,
    author TEXT NOT NULL,
    type TEXT NOT NULL,
    body TEXT NOT NULL
  )`,
  // Choices the owner makes in the CRM, such as which email gets new leads.
  `CREATE TABLE IF NOT EXISTS crm_settings (
    name TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_by TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS crm_history_lead ON crm_history(kind, lead_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS crm_login_failures_who ON crm_login_failures(who, at)`,
];
