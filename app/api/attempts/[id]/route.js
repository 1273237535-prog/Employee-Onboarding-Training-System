import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export async function GET(_request, { params }) {
  const { id } = await params;
  const service = getServerLearningService();
  const attempt = await service.getAttempt(id);

  if (!attempt) {
    return Response.json({ error: 'Attempt not found.' }, { status: 404 });
  }

  return Response.json(attempt);
}
