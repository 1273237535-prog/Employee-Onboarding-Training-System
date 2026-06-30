import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export async function GET(_request, { params }) {
  const { id } = await params;
  const service = getServerLearningService();

  try {
    return Response.json(await service.getCheckpoint(id));
  } catch (error) {
    return Response.json({ error: error.message }, { status: error.status || 500 });
  }
}
