type CheckResult = {
  url: string;
  ok: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  error: string | null;
};

async function checkUrl(url: string, timeoutMs = 5000): Promise<CheckResult> {
  const start = performance.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return {
      url,
      ok: res.ok,
      statusCode: res.status,
      responseTimeMs: Math.round(performance.now() - start),
      error: null,
    };
  } catch (err) {
    return {
      url,
      ok: false,
      statusCode: null,
      responseTimeMs: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

const url = process.argv[2] ?? "https://example.com";
checkUrl(url).then(console.log);