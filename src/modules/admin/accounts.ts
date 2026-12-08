import type { Tx } from "./catalog";
import { type Data, choice, flag, text } from "./input";
import { AdminError } from "./security";
import { hashPassword } from "./password";

export async function saveAccount(tx:Tx,userId:string|null,input:Data,actor:string) {
  const email=text(input.email,254,true).toLowerCase();
  if (!/^([^\s@]+@[^\s@]+\.[^\s@]+|[a-z0-9._-]{3,64})$/.test(email)) throw new AdminError(400,"Informe um usuário ou e-mail válido.");
  const role=choice(input.role,["owner","editor","support"],"editor"),active=flag(input.active,true);
  const pw=text(input.password,256);
  if((pw || !userId) && pw.length<4) throw new AdminError(400,"A senha deve conter ao menos 4 caracteres.");
  if (userId===actor && (!active || role!=="owner")) throw new AdminError(400,"Mantenha seu próprio acesso de proprietário ativo.");
  const hash=pw?await hashPassword(pw):null;
  if(userId) {
    const [row]=await tx.query("UPDATE users SET email=$2,active=$3,password_hash=coalesce($4,password_hash) WHERE id=$1 RETURNING id",[userId,email,active,hash]);
    if(!row) throw new AdminError(404,"Usuário não encontrado.");
    await tx.query("DELETE FROM user_roles WHERE user_id=$1",[userId]);
    await tx.query("DELETE FROM sessions WHERE user_id=$1",[userId]);
  } else {
    const [row]=await tx.query<{id:string}>("INSERT INTO users(email,active,password_hash) VALUES ($1,$2,$3) RETURNING id",[email,active,hash]);
    userId=row.id;
  }
  await tx.query("INSERT INTO user_roles(user_id,role_id) VALUES ($1,$2)",[userId,role]);
  return userId;
}
