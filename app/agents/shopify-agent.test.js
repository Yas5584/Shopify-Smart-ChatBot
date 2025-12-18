import { getShopifyAgent } from "./shopify-agent.js";

async function testShopifyAgent() {
  const app = getShopifyAgent();

  const testState = {
    messages: [],
    userInput: "Do you have any blue shirts?",
    shop: { name: "My Shopify Store", id: "gid://shopify/Shop/123" },
    customerId: "gid://shopify/Customer/456"
  };

  const config = {
    configurable: {
      thread_id: "test-thread-1"
    }
  };

  try {
    console.log("Testing workflow...");
    const result = await app.invoke(testState, config);
    console.log("\nWorkflow Test Results:");
    console.log("Reply:", result.reply);
    console.log("Intent:", result.intent);
    console.log("Tool Used:", result.tool);
    console.log("Actions:", result.actions);
    console.log("Components:", result.components);
  } catch (error) {
    console.error("Workflow Test Failed:", error.message);
    process.exit(1);
  }
}

testShopifyAgent();
