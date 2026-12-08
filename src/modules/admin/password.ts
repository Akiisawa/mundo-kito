import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const missingHash = "00000000000000000000000000000000." + "00".repeat(64);

export async function hashPassword(password: string) {
  if (password.length < 4 || password.length > 256) throw Error("A senha deve ter entre 4 e 256 caracteres.");
  const salt = randomBytes(16).toString("hex");
  const result = await derive(password, salt, 64) as Buffer;
  return salt + "." + result.toString("hex");
}

export async function verifyPassword(password: string, encoded?: string) {
  const [salt, key] = (encoded || missingHash).split(".");
  const result = await derive(password, salt, 64) as Buffer;
  const expected = Buffer.from(key || "", "hex");
  return expected.length === result.length && timingSafeEqual(expected, result) && Boolean(encoded);
}
