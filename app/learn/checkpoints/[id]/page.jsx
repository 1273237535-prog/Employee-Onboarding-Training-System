import { FormalCheckpointClient } from '@/src/components/FormalCheckpointClient.jsx';

export const dynamic = 'force-dynamic';

export default async function CheckpointPage({ params }) {
  const { id } = await params;
  return <FormalCheckpointClient checkpointId={id} />;
}
