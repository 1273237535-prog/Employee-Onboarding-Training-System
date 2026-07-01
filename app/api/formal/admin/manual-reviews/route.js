import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function GET(request) {
  const service = getServerFormalLearningService();

  try {
    const { searchParams } = new URL(request.url);
    const reviews = await service.listManualReviews({
      status: searchParams.get('status') || undefined,
    });
    return Response.json({ reviews });
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
