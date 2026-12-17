import Fastify from "fastify";
import { z } from "zod";
import { pool } from "./src/db/pool.js";

const app = Fastify({ logger: true });

const httpUrl = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  }, "URL must start with http:// or https://");

const createMonitorBody = z.object({
  name: z.string().trim().min(1).max(100),
  url: httpUrl,
});

const idParams = z.object({ id: z.coerce.number().int().positive() });

const resultsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

function validationError(error: z.ZodError) {
  return {
    error: "validation_failed",
    issues: error.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    })),
  };
}

app.get("/health", async () => ({ status: "ok" }));

app.get("/monitors", async () => {
  const { rows } = await pool.query(
    "SELECT id, name, url, created_at FROM monitors ORDER BY id"
  );
  return rows;
});

app.post("/monitors", async (request, reply) => {
  const parsed = createMonitorBody.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send(validationError(parsed.error));
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO monitors (name, url) VALUES ($1, $2)
       RETURNING id, name, url, created_at`,
      [parsed.data.name, parsed.data.url]
    );
    return reply.code(201).send(rows[0]);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return reply.code(409).send({ error: "monitor_url_already_exists" });
    }
    throw err;
  }
});

app.delete("/monitors/:id", async (request, reply) => {
  const parsed = idParams.safeParse(request.params);
  if (!parsed.success) {
    return reply.code(400).send(validationError(parsed.error));
  }

  const { rowCount } = await pool.query("DELETE FROM monitors WHERE id = $1", [
    parsed.data.id,
  ]);
  if (rowCount === 0) {
    return reply.code(404).send({ error: "monitor_not_found" });
  }
  return reply.code(204).send();
});

app.get("/monitors/:id/results", async (request, reply) => {
  const params = idParams.safeParse(request.params);
  if (!params.success) {
    return reply.code(400).send(validationError(params.error));
  }
  const query = resultsQuery.safeParse(request.query);
  if (!query.success) {
    return reply.code(400).send(validationError(query.error));
  }

  const { rows } = await pool.query(
    `SELECT checked_at, ok, status_code, response_time_ms, error
     FROM check_results
     WHERE monitor_id = $1
     ORDER BY checked_at DESC
     LIMIT $2`,
    [params.data.id, query.data.limit]
  );
  return rows;
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    await app.close();
    await pool.end();
    process.exit(0);
  });
}

const port = Number(process.env.PORT ?? 3000);
try {
  await app.listen({ port, host: "127.0.0.1" });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}