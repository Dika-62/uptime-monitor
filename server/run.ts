import { runChecks } from "./runChecks.js";
import { pool } from "./db.js";

runChecks()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());