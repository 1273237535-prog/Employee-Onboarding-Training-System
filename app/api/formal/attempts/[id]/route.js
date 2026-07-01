import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function GET(_request, { params }) {
  const { id } = await params;
  const service = getServerFormalLearningService();

  try {
    const attempt = await service.getAttempt(id);
    if (!attempt) {
      return Response.json({ error: 'Formal attempt not found.' }, { status: 404 });
    }
    return Response.json(attempt);
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
