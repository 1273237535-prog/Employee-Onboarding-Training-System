import { runHealthCheck } from '@/src/lib/health-check.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const health = await runHealthCheck();
  const status = health.status === 'ok' ? 200 : 503;

  return Response.json(health, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
