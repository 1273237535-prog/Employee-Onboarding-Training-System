import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export async function POST(request, { params }) {
  const { id } = await params;
  const service = getServerLearningService();

  try {
    const body = await request.json();
    const attempt = await service.submitAttempt(id, body?.selections ?? {});
    return Response.json({ ...attempt, attemptId: attempt.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status || 500 });
  }
}
