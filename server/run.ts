import { checkUrl } from "./check.js";
import { pool } from "./db.js";

type Monitor = { id: number; name: string; url: string };

async function main() {
  const { rows: monitors } = await pool.query<Monitor>(
    "SELECT id, name, url FROM monitors"
  );

  for (const monitor of monitors) {
    const result = await checkUrl(monitor.url);
    await pool.query(
      `INSERT INTO check_results (monitor_id, ok, status_code, response_time_ms, error)
       VALUES ($1, $2, $3, $4, $5)`,
      [monitor.id, result.ok, result.statusCode, result.responseTimeMs, result.error]
    );
    console.log(
      `${monitor.name}: ok=${result.ok} status=${result.statusCode} ${result.responseTimeMs}ms`
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());