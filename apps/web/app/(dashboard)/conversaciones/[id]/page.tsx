import { ConversationDetailView } from "@/features/conversations/conversation-detail-view";

export default async function ConversationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationDetailView conversationId={id} />;
}
