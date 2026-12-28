import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "../src/lib/db";
import { seedDatabase } from "../database/seeds/seed-data";

async function main() {
  const dbPath = path.resolve(process.cwd(), "database", "shiftrelay.db");
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    const p = `${dbPath}${suffix}`;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  await runMigrations();
  const res = await seedDatabase();
  console.log("[db:reset]", res.summary);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[db:reset] Failed:", err);
    process.exit(1);
  });
