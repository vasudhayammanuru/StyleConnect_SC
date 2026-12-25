import type { ChatMessage, ChatThread, Designer, UserProfile, UserRole } from '../types/models';

export function ensureThread(
  threads: ChatThread[],
  customer: { id: string; name: string },
  designer: Designer
): { thread: ChatThread; isNew: boolean } {
  const existing = threads.find(
    (t) => t.designerId === designer.id && (t.customerId === customer.id || customer.id === 'cust-demo')
  );
  if (existing) {
    return { thread: existing, isNew: false };
  }
  return {
    thread: {
      id: `thr-${designer.id}-${Date.now()}`,
      customerId: customer.id,
      customerName: customer.name,
      designerId: designer.id,
      designerName: designer.name,
      designerStudio: designer.studioName,
      designerImage: designer.heroImage,
      lastMessage: 'Conversation started',
      lastMessageTime: 'Now',
      unreadCount: 0,
    },
    isNew: true,
  };
}

export function createChatMessage(
  threadId: string,
  user: UserProfile,
  text: string,
  lookboardId?: string,
  roleOverride?: UserRole
): ChatMessage {
  return {
    id: `msg-${Date.now()}`,
    threadId,
    senderRole: roleOverride ?? user.role,
    senderName: user.name,
    text: text.trim(),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    lookboardId,
  };
}
