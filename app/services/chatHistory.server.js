

// const MONGO_URI = "mongodb+srv://ys136450_db_user:c8fIhHbqyzkN4RYh@cluster0.vh06b9c.mongodb.net/?appName=Cluster0"


// services/chatHistory.server.js - CORRECTED VERSION
// services/chatHistory.server.js - COMPLETELY FIXED VERSION
import mongoose from "mongoose";
import { ChatHistory } from "../db/ChatHistory.model.js";

// ==============================
// MONGODB CONNECTION - FIXED
// ==============================
const MONGO_URI = ""
let connectionPromise = null;

export async function connectDB() {
  // If already connected, return
  if (mongoose.connection.readyState === 1) {
    console.log("✅ [DB] Already connected");
    return true;
  }

  // Prevent multiple simultaneous connections
  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    try {
      console.log("🔗 [DB] Connecting to MongoDB...");
      
      await mongoose.connect(MONGO_URI, {
        dbName: "shopify_ai_assistant",
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
        retryWrites: true,
        w: "majority"
      });

      console.log(`✅ [DB] Connected successfully to: ${mongoose.connection.name}`);
      console.log(`📊 [DB] Connection state: ${mongoose.connection.readyState}`);
      
      // Connection event handlers
      mongoose.connection.on('error', (err) => {
        console.error('❌ [DB] MongoDB connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.log('⚠️ [DB] MongoDB disconnected');
      });

      return true;
    } catch (error) {
      console.error("❌ [DB] Connection failed:", error.message);
      connectionPromise = null;
      throw error;
    }
  })();

  return connectionPromise;
}

// ==============================
// GET CONVERSATION - FIXED
// ==============================
export async function getConversation(threadId) {
  try {
    await connectDB();
    
    console.log(`📚 [DB] Loading conversation: ${threadId}`);
    
    const convo = await ChatHistory.findOne({ threadId }).lean();
    
    if (!convo) {
      console.log(`📝 [DB] New conversation: ${threadId}`);
      return {
        messages: [],
        lastShownProducts: [],
        metadata: {}
      };
    }
    
    // Format messages properly
    const messages = convo.messages?.map(msg => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp?.toISOString() || new Date().toISOString(),
      metadata: msg.metadata || {}
    })) || [];
    
    console.log(`✅ [DB] Loaded ${messages.length} messages, ${convo.lastShownProducts?.length || 0} products`);
    
    return {
      messages,
      lastShownProducts: convo.lastShownProducts || [],
      metadata: convo.metadata || {}
    };
  } catch (error) {
    console.error(`❌ [DB] Load conversation error:`, error.message);
    // Return empty but don't crash
    return {
      messages: [],
      lastShownProducts: [],
      metadata: {}
    };
  }
}

// ==============================
// SAVE CHAT MESSAGE - FIXED
// ==============================
export async function saveChatMessage(threadId, customerId, shop, message) {
  try {
    await connectDB();
    
    console.log(`💾 [DB] Saving ${message.role} message to thread: ${threadId}`);
    
    const messageData = {
      role: message.role,
      content: message.content,
      timestamp: message.timestamp ? new Date(message.timestamp) : new Date(),
      metadata: message.metadata || {}
    };
    
    const update = {
      $setOnInsert: {
        threadId,
        customerId: customerId || "guest",
        shop,
        createdAt: new Date()
      },
      $push: {
        messages: messageData
      },
      $set: {
        updatedAt: new Date()
      }
    };
    
    const result = await ChatHistory.findOneAndUpdate(
      { threadId },
      update,
      { 
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );
    
    if (!result) {
      throw new Error("Failed to save message");
    }
    
    console.log(`✅ [DB] Message saved. Total messages: ${result.messages?.length || 0}`);
    return true;
  } catch (error) {
    console.error(`❌ [DB] Save message error:`, error.message);
    console.error(`📝 Error details:`, {
      threadId,
      customerId,
      shop,
      messageLength: message.content?.length
    });
    return false;
  }
}

// ==============================
// UPDATE CONVERSATION MEMORY - FIXED
// ==============================
export async function updateConversationMemory(threadId, memory) {
  try {
    await connectDB();
    
    console.log(`💾 [DB] Updating memory for: ${threadId}`);
    
    const updateData = {
      $set: {
        updatedAt: new Date()
      }
    };
    
    // Update last shown products if provided
    if (memory.lastShownProducts !== undefined) {
      updateData.$set.lastShownProducts = memory.lastShownProducts;
      console.log(`📦 [DB] Setting ${memory.lastShownProducts.length} products`);
    }
    
    // Update metadata if provided
    if (memory.metadata) {
      updateData.$set.metadata = memory.metadata;
    }
    
    const result = await ChatHistory.findOneAndUpdate(
      { threadId },
      updateData,
      { 
        new: true,
        upsert: false // Don't create if doesn't exist
      }
    );
    
    if (result) {
      console.log(`✅ [DB] Memory updated for thread: ${threadId}`);
      return result;
    } else {
      console.log(`⚠️ [DB] Thread ${threadId} not found for memory update`);
      return null;
    }
  } catch (error) {
    console.error(`❌ [DB] Update memory error:`, error.message);
    return null;
  }
}

// ==============================
// BATCH SAVE MESSAGES - NEW
// ==============================
export async function saveChatMessages(threadId, customerId, shop, messages) {
  try {
    await connectDB();
    
    console.log(`💾 [DB] Batch saving ${messages.length} messages to: ${threadId}`);
    
    const formattedMessages = messages.map(msg => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      metadata: msg.metadata || {}
    }));
    
    const update = {
      $setOnInsert: {
        threadId,
        customerId: customerId || "guest",
        shop,
        createdAt: new Date()
      },
      $push: {
        messages: { $each: formattedMessages }
      },
      $set: {
        updatedAt: new Date()
      }
    };
    
    const result = await ChatHistory.findOneAndUpdate(
      { threadId },
      update,
      { 
        upsert: true,
        new: true,
        runValidators: true
      }
    );
    
    console.log(`✅ [DB] Batch save complete. Total messages: ${result.messages?.length || 0}`);
    return true;
  } catch (error) {
    console.error(`❌ [DB] Batch save error:`, error.message);
    return false;
  }
}

// ==============================
// GET ALL CONVERSATIONS - NEW
// ==============================
export async function getAllConversations(customerId, shop, limit = 50) {
  try {
    await connectDB();
    
    const filter = {};
    if (customerId) filter.customerId = customerId;
    if (shop) filter.shop = shop;
    
    const conversations = await ChatHistory.find(filter)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();
    
    return conversations.map(convo => ({
      threadId: convo.threadId,
      customerId: convo.customerId,
      shop: convo.shop,
      messageCount: convo.messages?.length || 0,
      lastUpdated: convo.updatedAt,
      lastMessage: convo.messages?.[convo.messages.length - 1]?.content?.substring(0, 100)
    }));
  } catch (error) {
    console.error(`❌ [DB] Get conversations error:`, error.message);
    return [];
  }
}

// ==============================
// DELETE CONVERSATION - NEW
// ==============================
export async function deleteConversation(threadId) {
  try {
    await connectDB();
    
    const result = await ChatHistory.deleteOne({ threadId });
    
    console.log(`🗑️ [DB] Deleted conversation: ${threadId} (${result.deletedCount} records)`);
    return result.deletedCount > 0;
  } catch (error) {
    console.error(`❌ [DB] Delete error:`, error.message);
    return false;
  }
}

// ==============================
// HEALTH CHECK - NEW
// ==============================
export async function checkDatabaseHealth() {
  try {
    await connectDB();
    
    // Test query
    const count = await ChatHistory.countDocuments({});
    
    return {
      connected: true,
      status: mongoose.connection.readyState,
      collectionCount: count,
      databaseName: mongoose.connection.name,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

export default {
  connectDB,
  getConversation,
  saveChatMessage,
  updateConversationMemory,
  saveChatMessages,
  getAllConversations,
  deleteConversation,
  checkDatabaseHealth
};