import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export async function GET() {
  const service = getServerLearningService();
  return Response.json(await service.getAdminDashboard());
}
