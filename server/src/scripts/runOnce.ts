import { runChecks } from "../worker/runChecks.js";
import { pool } from "../db/pool.js";

runChecks()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());