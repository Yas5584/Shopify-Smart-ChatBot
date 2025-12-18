import prisma from "../db.server.js";

export async function getOrCreateConversation(sessionId) {
  let conversation = await prisma.conversation.findUnique({
    where: { sessionId },
    include: { messages: { orderBy: { createdAt: 'asc' } } }
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        sessionId,
        messages: { create: [] }
      },
      include: { messages: true }
    });
  }

  return conversation;
}

export async function getConversationMessages(sessionId) {
  const conversation = await getOrCreateConversation(sessionId);
  return conversation.messages || [];
}

export async function saveMessage(sessionId, role, content, metadata) {
  const conversation = await getOrCreateConversation(sessionId);
  
  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role,
      content,
      metadata: metadata ? JSON.stringify(metadata) : null
    }
  });

  return message;
}

export async function clearConversation(sessionId) {
  const conversation = await prisma.conversation.findUnique({
    where: { sessionId }
  });

  if (conversation) {
    await prisma.message.deleteMany({
      where: { conversationId: conversation.id }
    });
  }
}
