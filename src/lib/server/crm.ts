import type { InStatement, Row } from "@libsql/client/web";
import { isStatus, type Kind, type Status } from "@/lib/crm";
import { LEAD_SERVICES } from "@/lib/lead";
import { OFFER_LABELS, type OfferPhoto, type OfferSlug } from "@/lib/offer";
import { ACCESS_TYPES, FLOOR_LEVELS, HEAR_ABOUT_US, MOVE_SIZES, MOVE_TYPES, PICKUP_WINDOWS, labelOf } from "@/lib/quote";
import { db, loadQuote, parsePhotos } from "@/lib/server/db";

/* Reads and writes for the office CRM (/admin). Callers check the login first (requireUser). */

const TABLES = { offer: "offer_leads", lead: "leads", quote: "quotes" } as const satisfies Record<Kind, string>;

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export type Lead = {
  kind: Kind;
  id: string;
  createdAt: string;
  status: Status;
  followUpOn: string | null;
  name: string;
  phone: string;
  email: string;
  /** What they want, in a few words: "3 bedrooms move from 89123". */
  wants: string;
  /** How they found the site, in plain words. */
  source: string;
  /** Which form they filled out. */
  form: string;
};

/** Turns ad tracking into words. Paid clicks carry a click id or a utm; the rest is the site they came from. */
function sourceFromAd(json: string): string {
  let ad: Record<string, string> = {};
  try {
    ad = (JSON.parse(json || "{}") as Record<string, string> | null) ?? {};
  } catch {
    // Unreadable tracking: treat as unknown.
  }
  const utm = (ad.utm_source ?? "").toLowerCase();
  const ref = (ad.ref ?? "").toLowerCase();
  if (ad.gclid) return "Google ad";
  if (/^(fb|ig|meta)$|facebook|instagram/.test(utm) || ad.fbclid || ad.inapp || /facebook|instagram/.test(ref)) return "Facebook or Instagram";
  if (/google/.test(utm) || /(^|\.)google\./.test(ref)) return "Google";
  if (/yelp/.test(utm + ref)) return "Yelp";
  if (utm) return ad.utm_source;
  if (ref) return ref.replace(/^www\./, "");
  if (ad.fbc) return "Facebook or Instagram";
  return "Not known";
}

/** "3 bedrooms" → "3-bedroom move". */
const moveOf = (size: string) => (size ? `${size.replace(/ (bedroom)s?$/, "-$1")} move` : "Move");

function toLead(r: Row): Lead {
  const kind = str(r.kind) as Kind;
  const a = str(r.a);
  const b = str(r.b);
  const zip = str(r.zip);
  const wants =
    kind === "offer"
      ? `${moveOf(a)}${zip ? ` from ${zip}` : ""}`
      : kind === "lead"
        ? labelOf(LEAD_SERVICES, a)
        : `${moveOf(labelOf(MOVE_SIZES, a))}${str(r.city) ? ` from ${str(r.city)}` : ""}`;
  return {
    kind,
    id: str(r.id),
    createdAt: str(r.created_at),
    status: isStatus(r.status) ? r.status : "new",
    followUpOn: str(r.follow_up_on) || null,
    name: str(r.name).trim() || "No name",
    phone: str(r.phone),
    email: str(r.email),
    wants,
    source: kind === "offer" ? sourceFromAd(b) : kind === "quote" && b ? labelOf(HEAR_ABOUT_US, b) : "Not known",
    form: kind === "offer" ? (OFFER_LABELS[str(r.offer) as OfferSlug] ?? str(r.offer)) : kind === "lead" ? "Short contact form" : "Full quote form",
  };
}

/** One row shape for all three forms. */
const ALL = `
  SELECT 'offer' AS kind, id, created_at, status, follow_up_on, name, phone, email, move_size AS a, ad_params AS b, zip, NULL AS city, offer FROM offer_leads
  UNION ALL
  SELECT 'lead', id, created_at, status, follow_up_on, first_name || ' ' || last_name, phone, email, service, NULL, NULL, NULL, NULL FROM leads
  UNION ALL
  SELECT 'quote', id, created_at, status, follow_up_on, first_name || ' ' || last_name, phone, email, move_size, hear_about_us, from_zip, from_city, NULL FROM quotes`;

/** Everyone who ever filled out a form, newest first. */
export async function listLeads(): Promise<Lead[]> {
  const c = await db();
  return (await c.execute(`SELECT * FROM (${ALL}) ORDER BY created_at DESC`)).rows.map(toLead);
}

export type HistoryLine = { id: string; createdAt: string; author: string; isNote: boolean; body: string };
export type Fact = [label: string, value: string];
export type LeadDetail = Lead & {
  facts: Fact[];
  /** Where they came from. Most calls don't need it. */
  background: Fact[];
  /** Longer text they typed themselves. */
  message: string;
  photos: OfferPhoto[];
  photosComing: boolean;
  okToText: boolean;
  /** Notes and changes from all of this person's forms, newest first. */
  history: HistoryLine[];
  others: Lead[];
};

export async function getLead(kind: Kind, id: string): Promise<LeadDetail | null> {
  const c = await db();
  const [one, raw] = await c.batch(
    [
      { sql: `SELECT * FROM (${ALL}) WHERE kind = ? AND id = ?`, args: [kind, id] },
      { sql: `SELECT * FROM ${TABLES[kind]} WHERE id = ?`, args: [id] },
    ],
    "read",
  );
  const r = raw.rows[0];
  if (!one.rows[0] || !r) return null;
  const lead = toLead(one.rows[0]);

  const facts: Fact[] = [];
  const add = (label: string, value: string) => value && facts.push([label, value]);
  const longDate = (d: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d)
      ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })
      : d;
  let message = "";
  let photos: OfferPhoto[] = [];

  if (kind === "offer") {
    add("Home size", str(r.move_size));
    add("Move date", longDate(str(r.move_date)));
    add("Moving from ZIP", str(r.zip));
    photos = parsePhotos(r.quote_photos);
  } else if (kind === "lead") {
    add("Needs", labelOf(LEAD_SERVICES, str(r.service)));
    message = str(r.details);
  } else {
    const q = await loadQuote(id);
    if (q) {
      const access = (a: string, f: string) => [labelOf(ACCESS_TYPES, a), labelOf(FLOOR_LEVELS, f)].filter((v, i, all) => v && all.indexOf(v) === i).join(", ");
      add("Home size", labelOf(MOVE_SIZES, q.moveSize));
      add("Type of move", labelOf(MOVE_TYPES, q.moveType));
      add("Move date", longDate(q.moveDate));
      add("Pickup time", labelOf(PICKUP_WINDOWS, q.pickupWindow));
      add("Moving from", q.from?.label ?? "");
      add("Getting in at pickup", access(q.fromAccess, q.fromFloor));
      add("Moving to", q.to?.label ?? "");
      add("Getting in at drop-off", access(q.toAccess, q.toFloor));
      add("Rooms and items", q.items.map((i) => (i.notes ? `${i.name} (${i.notes})` : i.name)).join("\n"));
      photos = q.items.flatMap((i) => i.photos.map((url) => ({ url, label: i.name })));
      message = q.additionalNotes;
    }
  }

  const others = (
    await c.execute({
      sql: `SELECT * FROM (${ALL}) WHERE phone = ? AND NOT (kind = ? AND id = ?) ORDER BY created_at DESC LIMIT 10`,
      args: [lead.phone, kind, id],
    })
  ).rows.map(toLead);

  const forms = [{ kind, id }, ...others];
  const history = await c.execute({
    sql: `SELECT * FROM crm_history WHERE ${forms.map(() => "(kind = ? AND lead_id = ?)").join(" OR ")} ORDER BY created_at DESC, rowid DESC`,
    args: forms.flatMap((f) => [f.kind, f.id]),
  });

  return {
    ...lead,
    facts,
    background: (
      [
        ["How they found you", lead.source],
        ["Form they filled out", lead.form],
        ["Page they were on", str(r.page)],
        ["Housecall Pro", r.housecall_record_id ? "Sent there too" : "Not there yet"],
      ] satisfies Fact[]
    ).filter(([, value]) => value),
    message,
    photos: photos.filter((p) => p.url.startsWith("https://res.cloudinary.com/")),
    photosComing: Number(r.quote_send_later ?? 0) === 1,
    okToText: Number(r.sms_consent ?? 0) === 1,
    history: history.rows.map((h) => ({
      id: str(h.id),
      createdAt: str(h.created_at),
      author: str(h.author),
      isNote: h.type === "note",
      body: str(h.body),
    })),
    others,
  };
}

/** Adds a history line, but only if that lead exists. */
const historyLine = (kind: Kind, id: string, author: string, type: "note" | "change", body: string): InStatement => ({
  sql: `INSERT INTO crm_history (id, kind, lead_id, author, type, body)
        SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM ${TABLES[kind]} WHERE id = ?)`,
  args: [crypto.randomUUID(), kind, id, author, type, body, id],
});

export async function addNote(kind: Kind, id: string, author: string, body: string): Promise<boolean> {
  const c = await db();
  return (await c.execute(historyLine(kind, id, author, "note", body))).rowsAffected > 0;
}

/** Where a lead stands now, so a change can be undone. */
export async function getStanding(kind: Kind, id: string): Promise<{ status: Status; followUpOn: string | null } | null> {
  const c = await db();
  const r = (await c.execute({ sql: `SELECT status, follow_up_on FROM ${TABLES[kind]} WHERE id = ?`, args: [id] })).rows[0];
  return r ? { status: isStatus(r.status) ? r.status : "new", followUpOn: str(r.follow_up_on) || null } : null;
}

export async function setStanding(kind: Kind, id: string, author: string, to: { status: Status; followUpOn: string | null }, line: string) {
  const c = await db();
  await c.batch(
    [
      { sql: `UPDATE ${TABLES[kind]} SET status = ?, follow_up_on = ? WHERE id = ?`, args: [to.status, to.followUpOn, id] },
      historyLine(kind, id, author, "change", line),
    ],
    "write",
  );
}
