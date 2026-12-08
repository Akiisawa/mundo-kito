import { closeDatabase, migrateDatabase, seedDatabase } from "../src/lib/db";

async function main() {
  const command = process.argv[2];
  if (!["migrate", "seed"].includes(command)) throw new Error("Use migrate ou seed.");
  await migrateDatabase();
  if (command === "seed") await seedDatabase();
  console.info(command === "seed" ? "Seed demonstrativo aplicado." : "Estrutura do banco atualizada.");
}
main().catch(error => {
  console.error(error instanceof Error ? error.message : "Falha na operação do banco.");
  process.exitCode = 1;
}).finally(closeDatabase);
