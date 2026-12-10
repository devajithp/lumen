import { Suspense } from 'react';
import { connection } from 'next/server';

type HealthResult = { ok: true } | { ok: false; reason: string };

async function checkApiHealth(): Promise<HealthResult> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    return { ok: false, reason: 'API_URL is not set' };
  }

  try {
    const res = await fetch(`${apiUrl}/health`);
    if (!res.ok) {
      return { ok: false, reason: `API responded with status ${res.status}` };
    }
    const data: { status?: string } = await res.json();
    return data.status === 'ok'
      ? { ok: true }
      : { ok: false, reason: 'API returned an unexpected response' };
  } catch (error) {
    console.error('Health check failed:', error);
    return { ok: false, reason: 'API is unreachable' };
  }
}

// Async Server Component: runs on the server on every request.
async function ApiStatus() {
  // Opt in to request-time rendering: this must not run during the build.
  await connection();
  const health = await checkApiHealth();
  return health.ok ? <p>API: ok</p> : <p role="alert">API error: {health.reason}</p>;
}

export default function Home() {
  return (
    <main style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Lumen</h1>
      {/* The page shell is sent immediately; the status streams in when the fetch finishes. */}
      <Suspense fallback={<p>API: checking…</p>}>
        <ApiStatus />
      </Suspense>
    </main>
  );
}
