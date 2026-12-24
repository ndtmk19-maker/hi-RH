import { runSeed } from "@/db/seed";
import { resetDbHandle } from "@/db/client";

runSeed({ force: true });
resetDbHandle();
console.log("[reset] Database reset and re-seeded cleanly.");
