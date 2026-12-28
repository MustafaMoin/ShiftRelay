import { ensureDbReady, runMigrations } from "../src/lib/db";

async function main() {
  const db = await ensureDbReady();
  const res = await runMigrations(db);
  console.log("[db:migrate] Applied migrations:", res.applied.length ? res.applied.join(", ") : "none (up to date)");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[db:migrate] Failed:", err);
    process.exit(1);
  });
