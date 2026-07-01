import { ResultClient } from '@/src/components/ResultClient.jsx';

export const dynamic = 'force-dynamic';

export default async function ResultPage({ params }) {
  const { attemptId } = await params;
  return <ResultClient attemptId={attemptId} />;
}
