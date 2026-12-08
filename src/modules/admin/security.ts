import { createHash, randomBytes } from "node:crypto";
import { query, transaction } from "@/lib/db";
import { verifyPassword } from "./password";

export class AdminError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const production = process.env.NODE_ENV === "production";
export const cookieName = production ? "__Host-kito_admin" : "kito_admin";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export const csrf = (token: string) => digest("kito-csrf/" + token);
export function sessionToken(req: Request) {
  const raw = req.headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith(cookieName+"="))?.slice(cookieName.length+1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? raw : "";
}
export function sessionCookie(token: string) {
  return cookieName+"="+token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+(token ? "28800" : "0")+(production ? "; Secure" : "");
}
export function verifyOrigin(req: Request) {
  const origin = req.headers.get("origin");
  let expected = new URL(req.url).origin;
  if (process.env.SITE_URL) expected = new URL(process.env.SITE_URL).origin;
  if (!origin || origin !== expected || req.headers.get("sec-fetch-site") === "cross-site") throw new AdminError(403,"Origem da solicitação inválida.");
}
export function verifyMutation(req: Request) {
  verifyOrigin(req);
  const token = sessionToken(req);
  if (!token || req.headers.get("x-csrf-token") !== csrf(token)) throw new AdminError(403,"Atualize a página antes de prosseguir.");
}
export type AdminIdentity = { id:string; email:string; permissions:string[] };
export async function getAdmin(req: Request, permission?:string) {
  const token = sessionToken(req);
  if (!token) return null;
  const [user] = await query<AdminIdentity>(`SELECT u.id,u.email,ARRAY(SELECT DISTINCT rp.permission_id FROM user_roles ur JOIN role_permissions rp ON rp.role_id=ur.role_id WHERE ur.user_id=u.id) AS permissions
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.digest=$1 AND s.expires_at>now() AND u.active`, [digest(token)]);
  return user && (!permission || user.permissions.includes(permission)) ? user : null;
}
export async function login(email:string, password:string) {
  if (email.length > 254 || password.length > 256) throw new AdminError(400,"Credenciais inválidas.");
  const bucket = digest("mail/"+email);
  const [limit] = await query<{attempts:number}>(`INSERT INTO admin_rate_limits(bucket) VALUES ($1)
    ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN admin_rate_limits.started_at < now()-interval '15 minutes' THEN 1 ELSE admin_rate_limits.attempts+1 END,
    started_at=CASE WHEN admin_rate_limits.started_at < now()-interval '15 minutes' THEN now() ELSE admin_rate_limits.started_at END RETURNING attempts`, [bucket]);
  if (limit.attempts > 8) throw new AdminError(429,"Tente novamente em 15 minutos.");
  const [user] = await query<{id:string;password_hash:string}>("SELECT id,password_hash FROM users WHERE email=$1 AND active",[email]);
  if (!await verifyPassword(password, user?.password_hash) || !user) throw new AdminError(401,"Usuário ou senha inválidos.");
  const token = randomBytes(32).toString("hex");
  await transaction(async tx => {
    await tx.query("DELETE FROM admin_rate_limits WHERE bucket=$1 OR started_at<now()-interval '24 hours'",[bucket]);
    await tx.query("DELETE FROM sessions WHERE expires_at<=now()");
    await tx.query("INSERT INTO sessions(digest,user_id,expires_at) VALUES ($1,$2,now()+interval '8 hours')",[digest(token),user.id]);
    await tx.query("INSERT INTO audit_log(user_id,action,resource) VALUES ($1,'entrar','sessão')",[user.id]);
  });
  return token;
}
export async function logout(req:Request) { await query("DELETE FROM sessions WHERE digest=$1",[digest(sessionToken(req))]); }
