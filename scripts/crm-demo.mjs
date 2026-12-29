/*
 * Try the office CRM with made-up customers. Nothing here touches the real database, Housecall Pro,
 * Klaviyo or Meta: it runs a throwaway database in memory and blanks every live key.
 *
 *   node scripts/crm-demo.mjs      then open http://localhost:3120/admin
 *
 * Demo login: demo@example.test / demo-boxes-truck
 */
import { spawn } from "node:child_process";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { CRM_SCHEMA } from "../src/lib/server/crm-schema.mjs";

const PORT = 3120;
const db = new DatabaseSync(":memory:");

/* ---------- just enough of Turso's HTTP protocol ---------- */

const decode = (v) => (v.type === "null" ? null : v.type === "integer" ? BigInt(v.value) : v.value);
const encode = (v) =>
  v === null ? { type: "null" } : typeof v === "string" ? { type: "text", value: v } : Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v };
// Each client stream (its "baton") can store SQL text once and then refer to it by number.
const streams = new Map();
function run({ sql, sql_id, args = [] }, stored) {
  const st = db.prepare(sql ?? stored.get(sql_id));
  const values = args.map(decode);
  const cols = st.columns();
  const rows = cols.length ? st.all(...values) : [];
  const changes = cols.length ? 0 : Number(st.run(...values).changes);
  return { cols: cols.map((c) => ({ name: c.name })), rows: rows.map((r) => cols.map((c) => encode(r[c.name]))), affected_row_count: changes, last_insert_rowid: null };
}
function batch(steps, stored) {
  const step_results = [];
  const step_errors = [];
  const met = (c) =>
    !c ||
    (c.type === "ok" ? step_results[c.step] !== null : c.type === "error" ? step_errors[c.step] !== null : c.type === "not" ? !met(c.cond) : c.type === "and" ? c.conds.every(met) : c.type === "or" ? c.conds.some(met) : !db.isTransaction);
  for (const { condition, stmt } of steps) {
    let result = null;
    let error = null;
    if (met(condition)) {
      try {
        result = run(stmt, stored);
      } catch (e) {
        error = { message: e.message, code: "SQLITE_ERROR" };
      }
    }
    step_results.push(result);
    step_errors.push(error);
  }
  return { step_results, step_errors };
}
const server = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  if (req.url === "/emails") {
    const { to, subject, text } = JSON.parse(body);
    console.log(`\n--- email that would be sent ---\nTo: ${to.join(", ")}\nSubject: ${subject}\n\n${text}\n---`);
    res.setHeader("content-type", "application/json").end('{"id":"demo"}');
    return;
  }
  const { baton: sent, requests } = JSON.parse(body || '{"requests":[]}');
  const baton = sent ?? randomUUID();
  const stored = streams.get(baton) ?? new Map();
  streams.set(baton, stored);
  const results = requests.map((r) => {
    try {
      if (r.type === "execute") return { type: "ok", response: { type: "execute", result: run(r.stmt, stored) } };
      if (r.type === "batch") return { type: "ok", response: { type: "batch", result: batch(r.batch.steps, stored) } };
      if (r.type === "store_sql") stored.set(r.sql_id, r.sql);
      if (r.type === "close") streams.delete(baton);
      return { type: "ok", response: { type: r.type } };
    } catch (e) {
      return { type: "error", error: { message: e.message, code: "SQLITE_ERROR" } };
    }
  });
  res.setHeader("content-type", "application/json").end(JSON.stringify({ baton: streams.has(baton) ? baton : null, base_url: null, results }));
});
await new Promise((r) => server.listen(PORT + 1, "127.0.0.1", r));

/* ---------- the site, pointed at the demo database ---------- */

const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "localhost", "-p", String(PORT)], {
  stdio: "inherit",
  env: {
    ...process.env,
    TURSO_DATABASE_URL: `http://127.0.0.1:${server.address().port}`,
    TURSO_AUTH_TOKEN: "demo",
    HOUSECALL_PRO_API_KEY: "",
    KLAVIYO_PRIVATE_API_KEY: "",
    KLAVIYO_ALERT_PHONE: "",
    META_CAPI_ACCESS_TOKEN: "",
    CRON_SECRET: "",
    // New-lead emails are caught above and printed here, never sent.
    RESEND_API_KEY: "demo",
    RESEND_BASE_URL: `http://127.0.0.1:${server.address().port}`,
  },
});
site.on("exit", (code) => process.exit(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => site.kill());

/* ---------- made-up people, added once the site has made its own tables ---------- */

for (const sql of CRM_SCHEMA) db.exec(sql);
const salt = randomBytes(16);
db.prepare("INSERT INTO crm_users (id, name, email, is_owner, password_hash) VALUES (?, 'Demo Owner', 'demo@example.test', 1, ?)").run(
  randomUUID(),
  `${salt.toString("hex")}:${scryptSync("demo-boxes-truck", salt, 64).toString("hex")}`,
);

const ready = () => {
  try {
    db.prepare("SELECT follow_up_on, sms_consent, housecall_record_id FROM quotes LIMIT 1").all();
    db.prepare("SELECT follow_up_on, housecall_record_id FROM leads LIMIT 1").all();
    db.prepare("SELECT follow_up_on, hold_note, zip, housecall_record_id FROM offer_leads LIMIT 1").all();
    return true;
  } catch {
    return false;
  }
};
while (!ready()) {
  await fetch(`http://localhost:${PORT}/admin/login`, { headers: { cookie: "movers_crm_session=warm-up" } }).catch(() => {});
  await new Promise((r) => setTimeout(r, 1500));
}

const ago = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString();
const day = (n) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const PHOTO = "https://res.cloudinary.com/demo/image/upload/sample.jpg";
const offer = db.prepare(`INSERT INTO offer_leads (id, created_at, status, follow_up_on, name, phone, email, move_size, zip, sms_consent, offer, page, ad_params, quote_photos, quote_send_later, housecall_record_id)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'demo')`);
const o = (h, status, due, name, last4, size, zip, slug, ad, photos = null, later = 0) =>
  offer.run(randomUUID(), ago(h), status, due, name, `(702) 555-${last4}`, "", size, zip, slug, slug === "quote" ? "/quote" : `/offers/${slug}`, ad && JSON.stringify(ad), photos && JSON.stringify(photos), later);
o(0.4, "new", null, "Maria Sample", "0101", "3 bedrooms", "89123", "whole-home-move", { fbclid: "x", utm_source: "facebook" }, [{ url: PHOTO, label: "Living room" }, { url: `${PHOTO}?2`, label: "Garage" }]);
o(3, "new", null, "James Example", "0102", "2 bedrooms", "89074", "quote", { ref: "www.google.com" }, null, 1);
o(50, "contacted", day(-1), "Tina Test", "0103", "4+ bedrooms", "89135", "whole-home-move", { inapp: "instagram" });
o(98, "contacted", day(2), "Omar Demo", "0104", "Studio or 1 bedroom", "89101", "quote", { gclid: "x" });
o(200, "booked", null, "Priya Placeholder", "0105", "3 bedrooms", "89052", "whole-home-move", { fbclid: "x" });
o(500, "done", null, "Alexandria Montgomery-Featherstonehaugh", "0106", "4+ bedrooms", "89148", "whole-home-move", null);
o(700, "lost", null, "Lee Sampleton", "0107", "2 bedrooms", "89119", "quote", { utm_source: "yelp" });
db.prepare(`INSERT INTO leads (id, created_at, first_name, last_name, phone, email, service, details, page)
  VALUES (?, ?, 'Dana', 'Dummy', '(702) 555-0108', 'dana@example.test', 'garage-cleanout', 'Old couch, a broken fridge and about 20 boxes. Gate code is 1234.', '/junk-removal')`).run(randomUUID(), ago(26));
const quoteId = randomUUID();
db.prepare(`INSERT INTO quotes (id, created_at, status, first_name, last_name, phone, email, hear_about_us, sms_consent, move_date, pickup_window, move_type, move_size,
    in_person_estimate, storage_needed, from_label, from_city, from_zip, from_access, from_floor, to_label, to_access, to_floor, additional_notes)
  VALUES (?, ?, 'new', 'Maria', 'Sample', '(702) 555-0101', 'maria@example.test', 'referral', 1, ?, '9am-12pm', 'residential', '2-3br',
    0, 0, '100 Example St, Las Vegas, NV 89123', 'Las Vegas', '89123', 'walk-up', '2', '200 Sample Ave, Henderson, NV 89074', 'ground', 'ground', 'The dog is friendly.')`).run(quoteId, ago(30), day(12));
const itemId = randomUUID();
db.prepare("INSERT INTO quote_items (id, quote_id, position, name, category, notes) VALUES (?, ?, 0, 'Living room', 'living-room', 'Big sectional')").run(itemId, quoteId);
db.prepare("INSERT INTO quote_photos (item_id, position, url) VALUES (?, 0, ?)").run(itemId, PHOTO);

console.log(`\nDemo CRM ready: http://localhost:${PORT}/admin  (demo@example.test / demo-boxes-truck)\n`);
