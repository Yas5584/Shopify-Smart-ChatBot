// app/routes/api.chat.ts - ENHANCED VERSION
import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";

import { createShopifyAgent } from "../agents/shopify-agent";
import {
  getConversation,
  saveChatMessage,
  updateConversationMemory,
  checkDatabaseHealth
} from "../services/chatHistory.server";

// ==============================
// SHOP CONFIG
// ==============================

const SHOP_CONFIG = {
  domain: "quadrise-dev.myshopify.com",
  accessToken: "", // ⚠️ REPLACE THIS
  apiVersion: "2024-01",
  name: "Quadrise Store"
};


const userThreads = new Map(); // Simple in-memory thread tracking

function getThreadId(customerId = "guest") {
  // Return existing thread for this customer
  if (userThreads.has(customerId)) {
    const thread = userThreads.get(customerId);
    // Check if thread is recent (less than 30 minutes old)
    if (Date.now() - thread.createdAt < 30 * 60 * 1000) {
      return thread.id;
    }
  }
  
  // Create new thread
  const threadId = `thread_${Date.now()}_${customerId}`;
  userThreads.set(customerId, {
    id: threadId,
    createdAt: Date.now(),
    customerId
  });
  
  return threadId;
}


// ==============================
// MAIN CHAT HANDLER
// ==============================
export async function action({ request }: ActionFunctionArgs) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const startTime = Date.now();
  
  console.log(`🚀 [${requestId}] Chat request started`);
  
  try {
    // Parse request
    const body = await request.json();
    const { message, threadId: providedThreadId, customerId = "guest" } = body;
    
    if (!message?.trim()) {
      console.warn(`⚠️ [${requestId}] Empty message received`);
      return json({ 
        success: false, 
        error: "Message is required" 
      }, { status: 400 });
    }
    
    console.log(`📨 [${requestId}] Message: "${message.substring(0, 100)}..."`);
    
    // ==============================
    // 1. SETUP THREAD
    // // ==============================
    // const threadId = providedThreadId || `thread_${Date.now()}_${customerId}`;
    // console.log(`🧵 [${requestId}] Thread ID: ${threadId}, Customer: ${customerId}`);
        const threadId = getThreadId(customerId);
    console.log(`🧵 [${requestId}] Thread ID: ${threadId}, Customer: ${customerId}`);
    
    // ==============================
    // 2. LOAD CONVERSATION HISTORY
    // ==============================
    console.log(`📚 [${requestId}] Loading conversation...`);
    const convo = await getConversation(threadId);
    
    console.log(`📊 [${requestId}] History: ${convo.messages.length} messages, ${convo.lastShownProducts.length} products`);
    
    // ==============================
    // 3. CREATE AND RUN AGENT
    // ==============================
    console.log(`🤖 [${requestId}] Creating agent...`);
    const agent = createShopifyAgent(SHOP_CONFIG);
    
    const agentInput = {
      message: message.trim(),
      messages: convo.messages,
      lastShownProducts: convo.lastShownProducts
    };
    
    console.log(`⚡ [${requestId}] Invoking agent...`);
    const result = await agent.invoke(agentInput, threadId);
    
    const agentTime = Date.now() - startTime;
    console.log(`✅ [${requestId}] Agent completed in ${agentTime}ms`);
    console.log(`💡 [${requestId}] Intent: ${result.intent || 'unknown'}, Tool: ${result.toolCall?.name || 'none'}`);
    
    // ==============================
    // 4. SAVE TO DATABASE
    // ==============================
    console.log(`💾 [${requestId}] Saving to database...`);
    
    // Save user message
    const userSaved = await saveChatMessage(
      threadId,
      customerId,
      SHOP_CONFIG.domain,
      {
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
        metadata: {
          intent: result.intent,
          entities: result.entities
        }
      }
    );
    
    if (!userSaved) {
      console.error(`❌ [${requestId}] Failed to save user message`);
    }
    
    // Save assistant response
    const assistantSaved = await saveChatMessage(
      threadId,
      customerId,
      SHOP_CONFIG.domain,
      {
        role: "assistant",
        content: result.reply,
        timestamp: new Date().toISOString(),
        metadata: {
          tool: result.toolCall?.name,
          toolSuccess: result.toolResult?.success,
          intent: result.intent
        }
      }
    );
    
    if (!assistantSaved) {
      console.error(`❌ [${requestId}] Failed to save assistant message`);
    }
    
    // Update memory if needed
    if (result.lastShownProducts && result.lastShownProducts.length > 0) {
      const memoryUpdated = await updateConversationMemory(threadId, {
        lastShownProducts: result.lastShownProducts
      });
      
      if (memoryUpdated) {
        console.log(`🧠 [${requestId}] Memory updated with ${result.lastShownProducts.length} products`);
      } else {
        console.warn(`⚠️ [${requestId}] Memory update failed or thread not found`);
      }
    }
    
    // ==============================
    // 5. RETURN RESPONSE
    // ==============================
    const totalTime = Date.now() - startTime;
    
    const response = {
      success: true,
      data: {
        reply: result.reply,
        threadId,
        timestamp: new Date().toISOString(),
        metadata: {
          intent: result.intent,
          tool: result.toolCall?.name,
          productsShown: result.lastShownProducts?.length || 0,
          executionTime: totalTime,
          dbSaved: userSaved && assistantSaved
        }
      }
    };
    
    console.log(`🏁 [${requestId}] Request completed in ${totalTime}ms`);
    console.log(`💬 [${requestId}] Response: "${result.reply.substring(0, 100)}..."`);
    
    return json(response);
    
  } catch (error) {
    console.error(`🔥 [${requestId}] FATAL ERROR:`, error);
    console.error(`📝 Error stack:`, error.stack);
    
    return json({
      success: false,
      error: error.message || "Internal server error",
      code: "INTERNAL_ERROR",
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// ==============================
// ADDITIONAL ENDPOINTS
// ==============================

// Health check endpoint
export async function loader({ request }: ActionFunctionArgs) {
  const url = new URL(request.url);
  const action = url.searchParams.get("action");
  
  if (action === "health") {
    const dbHealth = await checkDatabaseHealth();
    
    return json({
      status: "online",
      timestamp: new Date().toISOString(),
      database: dbHealth,
      shop: {
        domain: SHOP_CONFIG.domain,
        hasToken: !!SHOP_CONFIG.accessToken && SHOP_CONFIG.accessToken !== ""
      }
    });
  }
  
  if (action === "test-save") {
    // Test database save
    const testThreadId = `test_${Date.now()}`;
    const saved = await saveChatMessage(
      testThreadId,
      "test_user",
      SHOP_CONFIG.domain,
      {
        role: "user",
        content: "Test message",
        timestamp: new Date().toISOString()
      }
    );
    
    return json({
      test: "save_message",
      success: saved,
      threadId: testThreadId,
      timestamp: new Date().toISOString()
    });
  }
  
  // Default info endpoint
  return json({
    status: "online",
    endpoint: "/api/chat",
    methods: ["POST"],
    shop: SHOP_CONFIG.domain,
    timestamp: new Date().toISOString(),
    parameters: {
      message: "string (required)",
      threadId: "string (optional)",
      customerId: "string (optional)"
    }
  });
}