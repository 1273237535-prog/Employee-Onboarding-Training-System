import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function POST(request, { params }) {
  const { id } = await params;
  const service = getServerFormalLearningService();

  try {
    const body = await request.json();
    const attempt = await service.submitAttempt(id, body?.answers ?? {});
    return Response.json({ ...attempt, attemptId: attempt.id });
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
