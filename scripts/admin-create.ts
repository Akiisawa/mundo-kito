import { transaction } from "../src/lib/db";
import { hashPassword } from "../src/modules/admin/password";

async function run() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  const role = process.argv[3] || "owner";
  if (!/^([^\s@]+@[^\s@]+\.[^\s@]+|[a-z0-9._-]{3,64})$/.test(email) || email.length > 254 || !["owner", "editor", "support"].includes(role)) {
    throw Error("Uso: npm run admin:create -- usuario_ou_email [owner|editor|support]");
  }
  const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD || "");
  delete process.env.ADMIN_PASSWORD;
  await transaction(async tx => {
    const [user] = await tx.query<{id:string}>("INSERT INTO users(email,password_hash) VALUES ($1,$2) RETURNING id", [email,passwordHash]);
    await tx.query("INSERT INTO user_roles(user_id,role_id) VALUES ($1,$2)", [user.id,role]);
    await tx.query("INSERT INTO audit_log(action,resource,resource_id) VALUES ('criar-acesso','users',$1)", [user.id]);
  });
  console.log("Acesso criado.");
}
run().then(() => process.exit(0)).catch(error => {
  console.error(error?.code === "23505" ? "Este acesso já existe." : error.message);
  process.exit(1);
});
