import { runChecks } from "./runChecks.js";
import { pool } from "../db/pool.js";

const INTERVAL_MS = 15_000; // untuk uji coba; nanti 60_000

let stopping = false;
let timer: NodeJS.Timeout | undefined;

async function tick() {
  const startedAt = Date.now();
  try {
    await runChecks();
  } catch (err) {
    console.error("Check cycle failed:", err);
  }
  if (stopping) return;
  const elapsed = Date.now() - startedAt;
  timer = setTimeout(tick, Math.max(0, INTERVAL_MS - elapsed));
}

async function shutdown() {
  stopping = true;
  clearTimeout(timer);
  await pool.end();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

tick();