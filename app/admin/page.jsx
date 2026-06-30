import { AdminDashboard } from '@/src/components/AdminDashboard.jsx';
import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  return <AdminDashboard dashboard={await getServerLearningService().getAdminDashboard()} />;
}
