import { getServerFormalLearningService } from '@/src/lib/formal-learning-service.mjs';

export async function PATCH(request, { params }) {
  const { reviewId } = await params;
  const service = getServerFormalLearningService();

  try {
    const body = await request.json();
    return Response.json(await service.reviewManualReview(reviewId, body ?? {}));
  } catch (error) {
    return Response.json({ error: error.message, details: error.details }, { status: error.status || 500 });
  }
}
