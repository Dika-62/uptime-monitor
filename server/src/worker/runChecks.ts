import { checkUrl } from "../checker/checkUrl.js";
import { pool } from "../db/pool.js";

type Monitor = { id: number; name: string; url: string };

export async function runChecks(): Promise<void> {
  const { rows: monitors } = await pool.query<Monitor>(
    "SELECT id, name, url FROM monitors"
  );

  await Promise.all(
    monitors.map(async (monitor) => {
      const result = await checkUrl(monitor.url);
      await pool.query(
        `INSERT INTO check_results (monitor_id, ok, status_code, response_time_ms, error)
         VALUES ($1, $2, $3, $4, $5)`,
        [monitor.id, result.ok, result.statusCode, result.responseTimeMs, result.error]
      );
      console.log(
        `${monitor.name}: ok=${result.ok} status=${result.statusCode} ${result.responseTimeMs}ms`
      );
    })
  );
}