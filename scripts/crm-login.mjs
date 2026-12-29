/*
 * Makes the owner's login link for the office CRM (/admin). Run it once to get in, or again if you
 * ever get locked out. The link works once, for 48 hours, and lets you pick your own password.
 *
 *   node --env-file=.env.local scripts/crm-login.mjs "Your Name" you@example.com
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@libsql/client/web";
import { CRM_SCHEMA } from "../src/lib/server/crm-schema.mjs";

const [name, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if (!name?.trim() || !email?.includes("@")) {
  console.error('Usage: node --env-file=.env.local scripts/crm-login.mjs "Your Name" you@example.com');
  process.exit(1);
}
if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
  console.error("TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are missing. Did you include --env-file=.env.local?");
  process.exit(1);
}

const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
await db.batch(CRM_SCHEMA, "write");

const token = randomBytes(32).toString("base64url");
await db.execute({
  sql: `INSERT INTO crm_users (id, name, email, is_owner, link_hash, link_expires_at) VALUES (?, ?, ?, 1, ?, ?)
        ON CONFLICT(email) DO UPDATE SET is_owner = 1, disabled = 0,
          link_hash = excluded.link_hash, link_expires_at = excluded.link_expires_at`,
  args: [randomUUID(), name.trim(), email, createHash("sha256").update(token).digest("hex"), Date.now() + 48 * 3_600_000],
});

const site = process.env.CRM_SITE_URL || "https://www.moversandjunkremoval.net";
console.log(`\nOpen this link to pick your password (works once, for 48 hours):\n\n${site}/admin/welcome/${token}\n`);
console.log(`Trying it on this computer before the CRM is live? Use:\nhttp://localhost:3100/admin/welcome/${token}\n`);
