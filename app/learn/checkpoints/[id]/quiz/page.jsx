import { notFound } from 'next/navigation';
import { QuizClient } from '@/src/components/QuizClient.jsx';
import { learningMap } from '@/src/lib/learning-model.mjs';
import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return learningMap.checkpoints.map((checkpoint) => ({ id: checkpoint.id }));
}

export default async function QuizPage({ params }) {
  const { id } = await params;
  let checkpoint;

  try {
    checkpoint = await getServerLearningService().getQuiz(id);
  } catch {
    notFound();
  }

  return <QuizClient checkpoint={checkpoint} />;
}
