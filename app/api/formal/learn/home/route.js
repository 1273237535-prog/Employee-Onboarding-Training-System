import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function GET() {
  const service = getServerFormalLearningService();

  try {
    return Response.json(await service.getHome());
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
