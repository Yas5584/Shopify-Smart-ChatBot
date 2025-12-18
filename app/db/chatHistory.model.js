// db/ChatHistory.model.js - FIXED VERSION
import mongoose from "mongoose";

const ChatMessageSchema = new mongoose.Schema({
  role: { 
    type: String, 
    enum: ["user", "assistant", "system"], 
    required: true 
  },
  content: { 
    type: String, 
    required: true 
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { _id: false }); // No separate _id for subdocuments

const ChatHistorySchema = new mongoose.Schema({
  threadId: { 
    type: String, 
    required: true, 
    unique: true,
    index: true 
  },
  customerId: { 
    type: String, 
    required: true,
    default: "guest",
    index: true 
  },
  shop: { 
    type: String, 
    required: true 
  },
  messages: {
    type: [ChatMessageSchema],
    default: []
  },
  lastShownProducts: {
    type: [mongoose.Schema.Types.Mixed],
    default: []
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { 
  timestamps: true,
  collection: 'chat_histories' // Explicit collection name
});

// Ensure indexes
ChatHistorySchema.index({ threadId: 1 });
ChatHistorySchema.index({ customerId: 1 });
ChatHistorySchema.index({ shop: 1 });
ChatHistorySchema.index({ updatedAt: -1 });

// Prevent model overwrite
const ChatHistory = mongoose.models.ChatHistory || 
                    mongoose.model("ChatHistory", ChatHistorySchema);

export { ChatHistory };