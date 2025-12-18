// test-db.js - Test MongoDB Connection
import { connectDB, saveChatMessage, getConversation, checkDatabaseHealth } from './services/chatHistory.server.js';

async function testDatabase() {
  console.log("🧪 Testing MongoDB Connection...\n");
  
  try {
    // 1. Test connection
    console.log("1. Testing connection...");
    const connected = await connectDB();
    console.log(`✅ Connection: ${connected ? 'SUCCESS' : 'FAILED'}\n`);
    
    // 2. Test health check
    console.log("2. Health check...");
    const health = await checkDatabaseHealth();
    console.log("📊 Health Status:", health);
    console.log(`✅ Connected: ${health.connected}`);
    console.log(`📁 Database: ${health.databaseName}`);
    console.log(`📈 Collection count: ${health.collectionCount}\n`);
    
    // 3. Test save message
    console.log("3. Testing save message...");
    const testThreadId = `test_${Date.now()}`;
    const saved = await saveChatMessage(
      testThreadId,
      "test_customer",
      "test.myshopify.com",
      {
        role: "user",
        content: "Hello, this is a test message",
        timestamp: new Date().toISOString()
      }
    );
    
    console.log(`✅ Save test: ${saved ? 'SUCCESS' : 'FAILED'}`);
    console.log(`📝 Test thread ID: ${testThreadId}\n`);
    
    // 4. Test retrieve message
    console.log("4. Testing retrieve message...");
    const retrieved = await getConversation(testThreadId);
    console.log(`✅ Retrieve test: ${retrieved.messages.length > 0 ? 'SUCCESS' : 'FAILED'}`);
    console.log(`📝 Retrieved ${retrieved.messages.length} messages`);
    
    if (retrieved.messages.length > 0) {
      const msg = retrieved.messages[0];
      console.log(`📄 Message content: "${msg.content}"`);
      console.log(`👤 Role: ${msg.role}`);
      console.log(`⏰ Timestamp: ${msg.timestamp}`);
    }
    
    console.log("\n🎉 All database tests completed!");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.error("📝 Error details:", error);
  }
}

// Run test
testDatabase().then(() => {
  console.log("\n🏁 Test script finished");
  process.exit(0);
}).catch(error => {
  console.error("🔥 Fatal error:", error);
  process.exit(1);
});