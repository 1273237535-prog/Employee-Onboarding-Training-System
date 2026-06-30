import { notFound } from 'next/navigation';
import { ResultClient } from '@/src/components/ResultClient.jsx';
import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export const dynamic = 'force-dynamic';

export default async function ResultPage({ params }) {
  const { attemptId } = await params;
  const attempt = await getServerLearningService().getAttempt(attemptId);

  if (!attempt) {
    notFound();
  }

  return <ResultClient initialAttempt={attempt} />;
}
