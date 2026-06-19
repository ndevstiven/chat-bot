import { AgentRunDetailView } from "@/features/agent-runs/agent-run-detail-view";

export default async function AgentRunDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentRunDetailView runId={id} />;
}
