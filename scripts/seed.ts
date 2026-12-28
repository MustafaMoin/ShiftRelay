import { seedDatabase } from "../database/seeds/seed-data";

async function main() {
  const res = await seedDatabase();
  console.log("[db:seed]", res.summary);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[db:seed] Failed:", err);
    process.exit(1);
  });
