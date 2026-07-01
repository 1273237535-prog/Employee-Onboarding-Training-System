import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function GET(_request, { params }) {
  const { id } = await params;
  const service = getServerFormalLearningService();

  try {
    return Response.json(await service.getQuiz(id));
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
