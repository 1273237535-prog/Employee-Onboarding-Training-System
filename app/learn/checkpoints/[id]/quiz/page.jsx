import { QuizClient } from '@/src/components/QuizClient.jsx';

export const dynamic = 'force-dynamic';

export default async function QuizPage({ params }) {
  const { id } = await params;
  return <QuizClient checkpointId={id} />;
}
