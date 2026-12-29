import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/server/db";

/*
 * Logins for the office CRM (/admin). People and sessions live in Turso, so there is nothing extra to
 * set up on Vercel. Nobody can sign themselves up: the first owner comes from scripts/crm-login.mjs,
 * everyone else from the Team page. Both hand out a one-time link where the person picks a password.
 */

export type CrmUser = { id: string; name: string; email: string; isOwner: boolean };

// Named for this company, so it never clashes with another CRM open on the same computer (localhost shares cookies).
const COOKIE = "movers_crm_session";
const SESSION_MS = 30 * 86_400_000;
const LINK_MS = 48 * 3_600_000;
const LOCK_MS = 15 * 60_000;
export const PASSWORD_MIN = 10;

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

async function passwordMatches(password: string, stored: string | null) {
  // No such person: do the same work anyway, so the response time doesn't give away who has a login.
  const [salt, key] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const same = timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
  return same && stored !== null;
}

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const c = await db();
  await c.batch(
    [
      { sql: "DELETE FROM crm_sessions WHERE expires_at < ?", args: [Date.now()] },
      { sql: "INSERT INTO crm_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", args: [sha(token), userId, Date.now() + SESSION_MS] },
    ],
    "write",
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_MS / 1000,
  });
}

/** Who is signed in, or null. */
export const getUser = cache(async (): Promise<CrmUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const c = await db();
  const { rows } = await c.execute({
    sql: `SELECT u.id, u.name, u.email, u.is_owner FROM crm_sessions s JOIN crm_users u ON u.id = s.user_id
          WHERE s.token_hash = ? AND s.expires_at > ? AND u.disabled = 0`,
    args: [sha(token), Date.now()],
  });
  const r = rows[0];
  return r ? { id: String(r.id), name: String(r.name), email: String(r.email), isOwner: Number(r.is_owner) === 1 } : null;
});

/** Every /admin page and action that touches customer data starts with this. */
export async function requireUser(): Promise<CrmUser> {
  return (await getUser()) ?? redirect("/admin/login");
}

export async function requireOwner(): Promise<CrmUser> {
  const user = await requireUser();
  if (!user.isOwner) redirect("/admin");
  return user;
}

/** Returns an error to show, or null once signed in. */
export async function signIn(rawEmail: string, password: string): Promise<string | null> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !password) return "Type your email and your password.";
  if (email.length > 254 || password.length > 200) return "That email or password isn't right.";

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const keys = [`ip:${ip}`, `email:${email}`];
  const c = await db();
  const since = Date.now() - LOCK_MS;
  const recent = await c.execute({
    sql: "SELECT who, COUNT(*) AS n FROM crm_login_failures WHERE who IN (?, ?) AND at > ? GROUP BY who",
    args: [...keys, since],
  });
  // The email limit is higher, so a stranger can't easily lock someone out of their own login.
  if (recent.rows.some((r) => Number(r.n) >= (r.who === keys[0] ? 10 : 30))) return "Too many wrong tries. Please wait 15 minutes, then try again.";

  const { rows } = await c.execute({ sql: "SELECT id, password_hash FROM crm_users WHERE email = ? AND disabled = 0", args: [email] });
  const user = rows[0];
  if (!(await passwordMatches(password, (user?.password_hash as string | null | undefined) ?? null))) {
    await c.batch(
      [
        { sql: "DELETE FROM crm_login_failures WHERE at < ?", args: [since] },
        ...keys.map((who) => ({ sql: "INSERT INTO crm_login_failures (who, at) VALUES (?, ?)", args: [who, Date.now()] })),
      ],
      "write",
    );
    return "That email or password isn't right. Check both and try again.";
  }
  await c.execute({ sql: "DELETE FROM crm_login_failures WHERE who = ?", args: [`email:${email}`] });
  await startSession(String(user.id));
  return null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await db()).execute({ sql: "DELETE FROM crm_sessions WHERE token_hash = ?", args: [sha(token)] });
  jar.delete({ name: COOKIE, path: "/admin" });
}

/* ---------- one-time "pick your password" links ---------- */

export async function personForLink(token: string): Promise<{ name: string; email: string } | null> {
  const c = await db();
  const { rows } = await c.execute({
    sql: "SELECT name, email FROM crm_users WHERE link_hash = ? AND link_expires_at > ? AND disabled = 0",
    args: [sha(token), Date.now()],
  });
  return rows[0] ? { name: String(rows[0].name), email: String(rows[0].email) } : null;
}

/** Saves the password, uses up the link, signs out their other devices and signs them in here. */
export async function choosePassword(token: string, password: string): Promise<string | null> {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters. Three random words work well.`;
  if (password.length > 200) return "That password is too long.";
  const c = await db();
  const { rows } = await c.execute({
    sql: `UPDATE crm_users SET password_hash = ?, link_hash = NULL, link_expires_at = NULL
          WHERE link_hash = ? AND link_expires_at > ? AND disabled = 0 RETURNING id`,
    args: [await hashPassword(password), sha(token), Date.now()],
  });
  if (!rows[0]) return "This link was already used or has run out. Ask for a new one.";
  const id = String(rows[0].id);
  await c.execute({ sql: "DELETE FROM crm_sessions WHERE user_id = ?", args: [id] });
  await startSession(id);
  return null;
}

/* ---------- team (owners only; callers check) ---------- */

export type TeamMember = CrmUser & { ready: boolean };

export async function listTeam(): Promise<TeamMember[]> {
  const c = await db();
  const { rows } = await c.execute(
    "SELECT id, name, email, is_owner, password_hash IS NOT NULL AS ready FROM crm_users WHERE disabled = 0 ORDER BY created_at",
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    isOwner: Number(r.is_owner) === 1,
    ready: Number(r.ready) === 1,
  }));
}

const newLink = () => {
  const token = randomBytes(32).toString("base64url");
  return { path: `/admin/welcome/${token}`, hash: sha(token), expires: Date.now() + LINK_MS };
};

/** Adds someone (or lets a removed person back in). Null if that email already has a login. */
export async function addPerson(name: string, email: string): Promise<string | null> {
  const link = newLink();
  const c = await db();
  const res = await c.execute({
    sql: `INSERT INTO crm_users (id, name, email, link_hash, link_expires_at) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(email) DO UPDATE SET name = excluded.name, is_owner = 0, disabled = 0, password_hash = NULL,
            link_hash = excluded.link_hash, link_expires_at = excluded.link_expires_at
          WHERE crm_users.disabled = 1`,
    args: [randomUUID(), name, email, link.hash, link.expires],
  });
  return res.rowsAffected > 0 ? link.path : null;
}

/** A fresh link for someone who forgot their password. The old password works until they use it. */
export async function resetLink(userId: string): Promise<string | null> {
  const link = newLink();
  const c = await db();
  const res = await c.execute({
    sql: "UPDATE crm_users SET link_hash = ?, link_expires_at = ? WHERE id = ? AND disabled = 0",
    args: [link.hash, link.expires, userId],
  });
  return res.rowsAffected > 0 ? link.path : null;
}

export async function removePerson(userId: string) {
  const c = await db();
  await c.batch(
    [
      { sql: "UPDATE crm_users SET disabled = 1, password_hash = NULL, link_hash = NULL WHERE id = ?", args: [userId] },
      { sql: "DELETE FROM crm_sessions WHERE user_id = ?", args: [userId] },
    ],
    "write",
  );
}
