// // shopify-agent.js - COMPLETELY FIXED VERSION
// import { StateGraph, END, Annotation } from "@langchain/langgraph";
// import { MemorySaver } from "@langchain/langgraph";

// import {
//   searchShopifyProducts,
//   getProductDetails,
//   trackShopifyOrder,
//   createDraftOrderAndInvoice,
//   getShopifyFAQs
// } from "../services/shopify-tools.server.js";

// import { resolveProduct } from "./shopify-product-resolver.js";
// import { CallChat } from "../services/llm.server.js";

// /* =========================
//    ENHANCED STATE MODEL
// ========================= */
// const ShopifyAgentState = Annotation.Root({
//   messages: Annotation({
//     value: (oldV, newV) => [...(oldV || []), ...(newV || [])],
//     default: () => []
//   }),

//   userInput: Annotation({ value: (_o, v) => v, default: () => "" }),
  
//   shopContext: Annotation({
//     value: (_o, v) => v,
//     default: () => ({
//       domain: "",
//       name: "",
//       apiToken: "",
//       apiVersion: "2024-01"
//     })
//   }),

//   // Memory fields
//   lastShownProducts: Annotation({
//     value: (_o, v) => v,
//     default: () => []
//   }),

//   selectedProductId: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // Intent classification
//   intent: Annotation({ 
//     value: (_o, v) => v, 
//     default: () => "unknown"
//   }),
  
//   entities: Annotation({
//     value: (_o, v) => ({ ...(_o || {}), ...(v || {}) }),
//     default: () => ({})
//   }),

//   // Tool execution chain
//   toolCall: Annotation({
//     value: (_o, v) => v,
//     default: () => ({ name: null, payload: {} })
//   }),

//   toolResult: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // Response
//   reply: Annotation({
//     value: (_o, v) => v,
//     default: () => ""
//   })
// });

// /* =========================
//    UPDATE CONTEXT
// ========================= */
// async function updateContext(state) {
//   console.log(`📝 [AGENT] User: "${state.userInput.substring(0, 50)}..."`);
  
//   return {
//     ...state,
//     messages: [
//       ...state.messages,
//       { 
//         role: "user", 
//         content: state.userInput
//       }
//     ]
//   };
// }

// /* =========================
//    ROBUST INTENT CLASSIFIER - FIXED
// ========================= */
// async function classifyIntentNode(state) {
//   const input = state.userInput.toLowerCase().trim();
//   console.log(`🎯 [CLASSIFIER] Input: "${input}"`);
  
//   // DIRECT RULES FIRST (No LLM for common cases)
//   if (/^\d+$/.test(input) && state.lastShownProducts?.length > 0) {
//     return {
//       ...state,
//       intent: "follow_up",
//       entities: { selected_index: parseInt(input) }
//     };
//   }
  
//   if (/hi|hello|hey/.test(input)) {
//     return { ...state, intent: "greeting" };
//   }
  
//   if (/faq|frequently asked|questions/.test(input)) {
//     return { ...state, intent: "faq" };
//   }
  
//   if (/recommend|suggestion|what.*good|best.*product/.test(input)) {
//     return { ...state, intent: "list_products" };
//   }
  
//   if (/track.*order|order.*status|where.*order/.test(input)) {
//     return { ...state, intent: "order_status" };
//   }
  
//   if (/this|that|it|the one/.test(input) && state.lastShownProducts?.length > 0) {
//     return { ...state, intent: "follow_up" };
//   }
  
//   if (/how many|count.*products|total products/.test(input)) {
//     return { ...state, intent: "product_count" };
//   }
  
//   if (/list.*products|show.*products|all products/.test(input)) {
//     return { ...state, intent: "list_products" };
//   }
  
//   if (/describe.*more|tell.*more|details/.test(input) && state.lastShownProducts?.length > 0) {
//     return { ...state, intent: "follow_up" };
//   }
  
//   // For other cases, use LLM
// const prompt = `
// # SHOPPING INTENT CLASSIFIER v5
// # Accuracy Target: 9/10
// # RULES: Apply in order, first match wins

// USER QUERY: "${state.userInput}"
// CONTEXT: ${state.lastShownProducts.length > 0 ? `${state.lastShownProducts.length} products shown recently` : "No products shown yet"}

// ## DECISION MATRIX (ORDERED PRIORITY)

// ### 1. NUMERIC SELECTION → "follow_up"
// MATCH: /^\\d+$/ AND lastShownProducts.length > 0
// EXAMPLES: "1", "2", "3" (when products were shown)

// ### 2. PRONOUN REFERENCE → "follow_up"  
// MATCH: /\\b(this|that|it|these|those|the one|that one|this one)\\b/i
// EXAMPLES: "this one", "that product", "tell me about it"

// ### 3. DETAIL REQUEST → "follow_up"
// MATCH: /\\b(describe more|tell me more|more details|more about|details about)\\b/i
// EXAMPLES: "describe more", "tell me more about it"

// ### 4. COUNT INQUIRY → "product_count"
// MATCH: /\\b(how many|total count|number of|count of)\\b/i
// EXAMPLES: "how many products", "total count"

// ### 5. EXPLICIT LIST → "list_products"
// MATCH: /\\b(list|show|display|view).*\\b(products|items|everything|all)\\b/i
// EXAMPLES: "list products", "show all items", "display everything"

// ### 6. FAQ/HELP → "faq"
// MATCH: /\\b(faq|frequently asked|help|support|policy|shipping|return|refund|contact)\\b/i
// EXAMPLES: "FAQ", "return policy", "shipping info"

// ### 7. ORDER TRACK → "order_status"
// MATCH: /\\b(track|status|where is|location of).*\\b(order|package|delivery)\\b/i OR /#\\d+/
// EXAMPLES: "track order", "order status", "where is order #123"

// ### 8. PRICE QUESTION → "price_check"
// MATCH: /\\b(price|cost|how much|\\$|dollar|pricing)\\b/i
// EXAMPLES: "price of jacket", "how much does it cost"

// ### 9. RECOMMENDATION → "recommendations"
// MATCH: /\\b(recommend|suggest|what.*good|best.*for|popular.*item)\\b/i
// EXAMPLES: "recommend products", "suggest something good"

// ### 10. PURCHASE INTENT → "place_order"
// MATCH: /\\b(buy|purchase|order|checkout|add to cart|place order)\\b/i
// EXAMPLES: "buy now", "purchase this", "add to cart"

// ### 11. GREETING → "greeting"
// MATCH: /\\b(hi|hello|hey|greetings|good morning|good afternoon)\\b/i
// EXAMPLES: "hello", "hi there", "good morning"

// ### 12. SPECIFIC PRODUCT → "product_details"
// MATCH: Mentions exact product title from context OR contains specific model/brand
// EXAMPLES: "Leather Jacket details", "tell me about Sony camera"

// ### 13. GENERAL SEARCH → "product_search"
// MATCH: Contains product category words OR "do you have" + product
// EXAMPLES: "jacket", "do you have laptops", "camera in store"

// ### 14. DEFAULT → "other"
// MATCH: None of the above
// EXAMPLES: "thank you", "okay", miscellaneous statements

// ## CONFIDENCE NOTES:
// - Use exact string matching for reliability
// - Prioritize context-aware intents (follow_up)
// - When in doubt between product_search and product_details, choose product_search
// - Greetings must be standalone or beginning of conversation

// ## OUTPUT FORMAT:
// {
//   "intent": "selected_intent_from_above",
//   "entities": {},
//   "confidence": "high" // Optional but helpful for debugging
// }
// `;


//   try {
//     const raw = await CallChat(prompt);
//     const match = raw.match(/\{[\s\S]*\}/);
//     if (match) {
//       const parsed = JSON.parse(match[0]);
//       console.log(`✅ [CLASSIFIER] LLM Intent: ${parsed.intent}`);
//       return {
//         ...state,
//         intent: parsed.intent,
//         entities: parsed.entities || {}
//       };
//     }
//   } catch (err) {
//     console.error("❌ [CLASSIFIER] Error:", err.message);
//   }
  
//   // Fallback: if it contains product keywords, treat as product_search
//   if (/\b(jacket|camera|laptop|shirt|shoe|product)\b/i.test(input)) {
//     return { ...state, intent: "product_search" };
//   }
  
//   return { ...state, intent: "other" };
// }

// /* =========================
//    DETERMINISTIC TOOL ROUTER - FIXED
// ========================= */
// async function routeToolNode(state) {
//   console.log(`🔄 [ROUTER] Intent: ${state.intent}`);
  
//   const input = state.userInput.trim();
//   const { intent, entities, lastShownProducts } = state;
  
//   // ALWAYS use tools for these intents, never fallback to LLM
//   switch (intent) {
//     case "faq":
//       return {
//         ...state,
//         toolCall: {
//           name: "getShopifyFAQs",
//           payload: { topic: "general" }
//         }
//       };
      
//     case "list_products":
//     case "product_count":
//     case "recommendations":
//       return {
//         ...state,
//         toolCall: {
//           name: "searchShopifyProducts",
//           payload: { query: "", limit: 20 }
//         }
//       };
      
//     case "product_search":
//     case "product_details":
//     case "price_check":
//       return {
//         ...state,
//         toolCall: {
//           name: "resolveProduct",
//           payload: { query: input }
//         }
//       };
      
//     case "follow_up":
//       // Handle numeric selection
//       if (entities.selected_index && lastShownProducts?.length >= entities.selected_index) {
//         const product = lastShownProducts[entities.selected_index - 1];
//         return {
//           ...state,
//           toolCall: {
//             name: "getProductDetails",
//             payload: { 
//               productHandle: product.handle || product.id,
//               productId: product.id 
//             }
//           }
//         };
//       }
//       // Handle pronoun references
//       if (/this|that|it|describe.*more|tell.*more/.test(input.toLowerCase())) {
//         // Get last selected or first shown product
//         const product = lastShownProducts[0] || state.lastShownProducts?.find(p => p.id === state.selectedProductId);
//         if (product) {
//           return {
//             ...state,
//             toolCall: {
//               name: "getProductDetails",
//               payload: { 
//                 productHandle: product.handle || product.id,
//                 productId: product.id 
//               }
//             }
//           };
//         }
//       }
//       // Fallback to product search
//       return {
//         ...state,
//         toolCall: {
//           name: "resolveProduct",
//           payload: { query: input }
//         }
//       };
      
//     case "order_status":
//       // Extract order number or ask for it
//       const orderMatch = input.match(/#?(\d+)/);
//       if (orderMatch) {
//         return {
//           ...state,
//           toolCall: {
//             name: "trackShopifyOrder",
//             payload: { orderNumber: orderMatch[1] }
//           }
//         };
//       } else {
//         // No order number provided - we'll ask for it
//         return {
//           ...state,
//           toolCall: {
//             name: "askForOrderNumber",
//             payload: {}
//           }
//         };
//       }
      
//     case "greeting":
//       // No tool needed
//       return state;
      
//     default:
//       // For "other" intent, try product search first
//       return {
//         ...state,
//         toolCall: {
//           name: "resolveProduct",
//           payload: { query: input }
//         }
//       };
//   }
// }

// /* =========================
//    EXECUTE TOOL WITH FALLBACKS - FIXED
// ========================= */
// async function executeToolNode(state) {
//   const { toolCall, shopContext } = state;
  
//   if (!toolCall.name) {
//     console.log("🛠️ [EXECUTE] No tool to execute");
//     return state;
//   }
  
//   console.log(`🛠️ [EXECUTE] Tool: ${toolCall.name}`);
  
//   try {
//     // Prepare session for Shopify API
//     const session = {
//       shop: shopContext.domain,
//       accessToken: shopContext.apiToken,
//       apiVersion: shopContext.apiVersion
//     };
    
//     switch (toolCall.name) {
//       case "getShopifyFAQs": {
//         console.log("📚 Fetching FAQs...");
//         const result = await getShopifyFAQs(toolCall.payload.topic, shopContext);
//         return { ...state, toolResult: result };
//       }
      
//       case "searchShopifyProducts": {
//         console.log("🔍 Searching products...");
//         const result = await searchShopifyProducts(
//           toolCall.payload.query || "",
//           shopContext,
//           session
//         );
        
//         if (result.success && result.products?.length > 0) {
//           return {
//             ...state,
//             toolResult: result,
//             lastShownProducts: result.products.slice(0, 10)
//           };
//         } else {
//           return {
//             ...state,
//             toolResult: {
//               success: false,
//               error: "No products found in the store",
//               products: []
//             }
//           };
//         }
//       }
      
//       case "resolveProduct": {
//         console.log(`🔍 Resolving product: "${toolCall.payload.query}"`);
//         const resolved = await resolveProduct(state.userInput, {
//           lastShownProducts: state.lastShownProducts,
//           selectedProductId: state.selectedProductId,
//           shopContext,
//           session
//         });
        
//         if (resolved.type === "single") {
//           // Get full details
//           const details = await getProductDetails(
//             resolved.product.handle || resolved.product.id,
//             shopContext,
//             session
//           );
          
//           return {
//             ...state,
//             toolResult: details,
//             selectedProductId: resolved.product.id,
//             lastShownProducts: [resolved.product]
//           };
//         } else if (resolved.type === "multiple") {
//           return {
//             ...state,
//             toolResult: resolved,
//             lastShownProducts: resolved.products.map(p => p.product).slice(0, 6)
//           };
//         } else {
//           // No products found - fallback to search
//           console.log("🔄 No specific product found, searching store...");
//           const searchResult = await searchShopifyProducts(
//             toolCall.payload.query || "",
//             shopContext,
//             session
//           );
          
//           return {
//             ...state,
//             toolResult: searchResult,
//             lastShownProducts: searchResult.products || []
//           };
//         }
//       }
      
//       case "getProductDetails": {
//         console.log(`📋 Getting product details...`);
//         const details = await getProductDetails(
//           toolCall.payload.productHandle || toolCall.payload.productId,
//           shopContext,
//           session
//         );
        
//         return {
//           ...state,
//           toolResult: details,
//           selectedProductId: toolCall.payload.productId
//         };
//       }
      
//       case "trackShopifyOrder": {
//         console.log(`📦 Tracking order: ${toolCall.payload.orderNumber}`);
//         const result = await trackShopifyOrder(
//           toolCall.payload.orderNumber,
//           null,
//           shopContext,
//           session
//         );
        
//         return { ...state, toolResult: result };
//       }
      
//       case "askForOrderNumber": {
//         // Special case: need to ask user for order number
//         return {
//           ...state,
//           toolResult: {
//             success: false,
//             needsOrderNumber: true,
//             message: "Please provide your order number (e.g., #1001 or 1001)"
//           }
//         };
//       }
      
//       default:
//         console.warn(`⚠️ Unknown tool: ${toolCall.name}`);
//         return state;
//     }
//   } catch (error) {
//     console.error(`❌ [EXECUTE] Error:`, error.message);
    
//     // Return friendly error instead of crashing
//     return {
//       ...state,
//       toolResult: {
//         success: false,
//         error: `Sorry, I encountered an error: ${error.message}`,
//         rawError: error.message
//       }
//     };
//   }
// }

// /* =========================
//    TOOL-AWARE RESPONSE GENERATOR - FIXED
// ========================= */
// async function generateResponseNode(state) {
//   const { messages, userInput, toolResult, intent } = state;
  
//   console.log(`💬 [RESPONSE] Generating response for intent: ${intent}`);
//   console.log(`📊 Tool result:`, toolResult?.success ? "success" : "error/empty");
  
//   // =========================
//   // 1. HANDLE SPECIAL CASES FIRST
//   // =========================
  
//   // Handle greeting
//   if (intent === "greeting") {
//     const reply = "👋 Hi! I'm your Smart AI Shopping Assistant. I can help you find products, check prices, track orders, and answer questions. How can I help you today?";
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle ask for order number
//   if (toolResult?.needsOrderNumber) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle tool errors
//   if (toolResult?.error || (toolResult && !toolResult.success)) {
//     const errorMsg = toolResult.error || "Operation failed";
//     let reply = "";
    
//     if (errorMsg.includes("Product not found") || errorMsg.includes("No products found")) {
//       reply = `I couldn't find any products matching your search. Could you try:\n1. Being more specific (e.g., "blue running shoes")\n2. Browse our categories\n3. Or ask me to show all products`;
//     } else if (errorMsg.includes("Order not found")) {
//       reply = `I couldn't find that order. Please check your order number and try again. Example format: #1001 or 1001`;
//     } else {
//       reply = `I encountered an issue: ${errorMsg}\n\nPlease try again or ask something else.`;
//     }
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // =========================
//   // 2. BUILD RESPONSE BASED ON TOOL DATA
//   // =========================
  
//   // FAQ Response
//   if (toolResult?.faqs) {
//     const faqText = toolResult.faqs.map((faq, i) => 
//       `**${faq.question}**\n${faq.answer}\n`
//     ).join("\n");
    
//     const reply = `Here are some frequently asked questions:\n\n${faqText}\n\nIs there anything specific you'd like to know more about?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Product List Response
//   if (toolResult?.products && toolResult.products.length > 0) {
//     if (toolResult.products.length === 1) {
//       const p = toolResult.products[0];
//       const reply = `I found this product for you:\n\n**${p.title}**\n${p.description ? `Description: ${p.description.substring(0, 150)}...\n` : ''}${p.price ? `Price: $${p.price} ${p.currency || ''}\n` : 'Price: Not available\n'}${p.inventory ? `Availability: ${p.inventory > 0 ? 'In stock' : 'Out of stock'}\n` : ''}\nWould you like more details about this product?`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     } else {
//       // Multiple products
//       const productList = toolResult.products.slice(0, 6).map((p, i) => 
//         `${i + 1}. **${p.title}**${p.price ? ` - $${p.price}` : ''}${p.description ? `\n   ${p.description.substring(0, 80)}...` : ''}`
//       ).join("\n\n");
      
//       const reply = `I found ${toolResult.count || toolResult.products.length} products:\n\n${productList}\n\nPlease select a product by number (1, 2, 3, etc.) for more details, or ask me about a specific product.`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     }
//   }
  
//   // Product Details Response
//   if (toolResult?.product) {
//     const p = toolResult.product;
//     const reply = `**${p.title}**\n\n${p.description || 'No description available.'}\n\n${p.price ? `**Price:** $${p.price} ${p.currency || ''}\n` : ''}${p.vendor ? `**Brand:** ${p.vendor}\n` : ''}${p.type ? `**Type:** ${p.type}\n` : ''}${p.inventory !== undefined ? `**Stock:** ${p.inventory > 0 ? `${p.inventory} available` : 'Out of stock'}\n` : ''}\nWould you like to know anything else about this product?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Order Status Response
//   if (toolResult?.order) {
//     const o = toolResult.order;
//     const items = o.items?.map(item => 
//       `${item.quantity}x ${item.title} - $${item.price}`
//     ).join("\n") || "No items listed";
    
//     const reply = `**Order ${o.name}**\nStatus: ${o.status || 'Unknown'}\nDate: ${o.date ? new Date(o.date).toLocaleDateString() : 'Unknown'}\nTotal: $${o.total} ${o.currency || ''}\n\n**Items:**\n${items}\n\nIs there anything else you'd like to know about this order?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // =========================
//   // 3. FALLBACK TO LLM
//   // =========================
  
//   // If no tool data but intent was handled
//   if (intent === "other" || !toolResult) {
//     const prompt = `
// You are a helpful shopping assistant. The user said: "${userInput}"

// Previous conversation:
// ${messages.slice(-3).map(m => `${m.role}: ${m.content}`).join("\n")}

// Last shown products (for context):
// ${state.lastShownProducts.map((p, i) => `${i + 1}. ${p.title}`).join("\n")}

// Provide a helpful response. If they're asking about products, suggest they search for something specific or ask to see all products.
// `;
    
//     try {
//       const reply = await CallChat(prompt);
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     } catch (error) {
//       const fallbackReply = "I understand. How else can I help you with your shopping today?";
//       return {
//         ...state,
//         reply: fallbackReply,
//         messages: [...messages, { role: "assistant", content: fallbackReply }]
//       };
//     }
//   }
  
//   // Default fallback
//   const defaultReply = "I've processed your request. How else can I assist you today?";
//   return {
//     ...state,
//     reply: defaultReply,
//     messages: [...messages, { role: "assistant", content: defaultReply }]
//   };
// }

// /* =========================
//    BUILD GRAPH
// ========================= */
// export function buildShopifyAgent() {
//   const graph = new StateGraph(ShopifyAgentState);

//   // Add nodes
//   graph.addNode("update_context", updateContext);
//   graph.addNode("classify_intent", classifyIntentNode);
//   graph.addNode("route_tool", routeToolNode);
//   graph.addNode("execute_tool", executeToolNode);
//   graph.addNode("generate_response", generateResponseNode);

//   // Add edges
//   graph.addEdge("update_context", "classify_intent");
//   graph.addEdge("classify_intent", "route_tool");
//   graph.addEdge("route_tool", "execute_tool");
//   graph.addEdge("execute_tool", "generate_response");
//   graph.addEdge("generate_response", END);

//   graph.setEntryPoint("update_context");

//   return graph.compile();
// }

// /* =========================
//    AGENT FACTORY
// ========================= */
// let agentInstance = null;

// export function createShopifyAgent(shopConfig) {
//   if (!agentInstance) {
//     agentInstance = buildShopifyAgent();
//   }
  
//   return {
//     async invoke(input, threadId) {
//       const state = {
//         userInput: input.message || input.userInput || "",
//         shopContext: {
//           domain: shopConfig.domain,
//           name: shopConfig.name || shopConfig.domain.replace('.myshopify.com', ''),
//           apiToken: shopConfig.accessToken,
//           apiVersion: shopConfig.apiVersion || "2024-01"
//         },
//         messages: input.messages || [],
//         lastShownProducts: input.lastShownProducts || []
//       };
      
//       const config = {
//         configurable: {
//           thread_id: threadId || `thread_${Date.now()}`,
//           shop_id: shopConfig.domain
//         }
//       };
      
//       return await agentInstance.invoke(state, { config });
//     }
//   };
// }

// export default {
//   buildShopifyAgent,
//   createShopifyAgent
// };




// // shopify-agent.js - WITH INTENT SELF-CHECK LOOP & ZERO-MISTAKE ROUTING
// import { StateGraph, END, Annotation } from "@langchain/langgraph";
// import { MemorySaver } from "@langchain/langgraph";

// import {
//   searchShopifyProducts,
//   getProductDetails,
//   trackShopifyOrder,
//   createDraftOrderAndInvoice,
//   getShopifyFAQs
// } from "../services/shopify-tools.server.js";

// import { resolveProduct } from "./shopify-product-resolver.js";
// import { CallChat } from "../services/llm.server.js";

// /* =========================
//    ENHANCED STATE MODEL WITH INTENT TRACKING
// ========================= */
// const ShopifyAgentState = Annotation.Root({
//   messages: Annotation({
//     value: (oldV, newV) => [...(oldV || []), ...(newV || [])],
//     default: () => []
//   }),

//   userInput: Annotation({ value: (_o, v) => v, default: () => "" }),
  
//   shopContext: Annotation({
//     value: (_o, v) => v,
//     default: () => ({
//       domain: "",
//       name: "",
//       apiToken: "",
//       apiVersion: "2024-01"
//     })
//   }),

//   // Memory fields
//   lastShownProducts: Annotation({
//     value: (_o, v) => v,
//     default: () => []
//   }),

//   selectedProductId: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // Intent classification with history
//   intent: Annotation({ 
//     value: (_o, v) => v, 
//     default: () => "unknown"
//   }),
  
//   previousIntent: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),
  
//   intentConfidence: Annotation({
//     value: (_o, v) => v,
//     default: () => "low"
//   }),
  
//   entities: Annotation({
//     value: (_o, v) => v,
//     default: () => ({})
//   }),

//   // Tool execution chain
//   toolCall: Annotation({
//     value: (_o, v) => v,
//     default: () => ({ name: null, payload: {} })
//   }),

//   toolResult: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // Response
//   reply: Annotation({
//     value: (_o, v) => v,
//     default: () => ""
//   }),

//   // Intent self-check state
//   needsIntentClarification: Annotation({
//     value: (_o, v) => v,
//     default: () => false
//   }),

//   clarificationQuestion: Annotation({
//     value: (_o, v) => v,
//     default: () => ""
//   })
// });

// /* =========================
//    UPDATE CONTEXT
// ========================= */
// async function updateContext(state) {
//   console.log(`📝 [AGENT] User: "${state.userInput.substring(0, 50)}..."`);
  
//   return {
//     ...state,
//     messages: [
//       ...state.messages,
//       { 
//         role: "user", 
//         content: state.userInput
//       }
//     ],
//     previousIntent: state.intent
//   };
// }

// /* =========================
//    1️⃣ INTENT SELF-CHECK LOOP (ANTI-MISTAKE GUARD)
// ========================= */
// async function classifyIntentNode(state) {
//   const input = state.userInput.toLowerCase().trim();
//   console.log(`🎯 [INTENT] Input: "${input}", Last shown: ${state.lastShownProducts?.length || 0}`);
  
//   // PHASE 1: DIRECT PATTERN MATCHING (HIGH CONFIDENCE)
//   const directMatch = await directIntentClassification(input, state);
//   if (directMatch.confidence === "high") {
//     console.log(`✅ [INTENT] Direct match: ${directMatch.intent} (${directMatch.confidence})`);
//     return {
//       ...state,
//       intent: directMatch.intent,
//       entities: directMatch.entities,
//       intentConfidence: directMatch.confidence,
//       needsIntentClarification: false
//     };
//   }
  
//   // PHASE 2: LLM CLASSIFICATION WITH SELF-CHECK
//   const llmResult = await llmIntentClassificationWithSelfCheck(input, state);
  
//   // PHASE 3: INTENT VERIFICATION & SELF-CORRECTION
//   const verifiedIntent = await verifyAndSelfCorrectIntent(llmResult, directMatch, state);
  
//   return {
//     ...state,
//     intent: verifiedIntent.intent,
//     entities: verifiedIntent.entities,
//     intentConfidence: verifiedIntent.confidence,
//     needsIntentClarification: verifiedIntent.needsClarification || false,
//     clarificationQuestion: verifiedIntent.clarificationQuestion || ""
//   };
// }

// /* =========================
//    DIRECT INTENT CLASSIFICATION (RULE-BASED)
// ========================= */
// async function directIntentClassification(input, state) {
//   const patterns = {
//     // HIGH CONFIDENCE PATTERNS (Zero mistakes)
//     "follow_up": [
//       { pattern: /^\d+$/, condition: () => state.lastShownProducts?.length > 0 },
//       { pattern: /\b(this|that|it|these|those)\s+(one|product|item)\b/i, condition: () => true },
//       { pattern: /\b(the\s+(first|second|third|1st|2nd|3rd))\b/i, condition: () => true },
//       { pattern: /\b(describe\s+more|tell\s+me\s+more|more\s+details|more\s+about)\b/i, condition: () => state.lastShownProducts?.length > 0 }
//     ],
    
//     "greeting": [
//       { pattern: /^(hi|hello|hey|greetings|good\s+(morning|afternoon))$/i, condition: () => true },
//       { pattern: /^hlo$/i, condition: () => true }
//     ],
    
//     "faq": [
//       { pattern: /\b(faq|frequently asked|questions and answers)\b/i, condition: () => true },
//       { pattern: /\b(return policy|shipping policy|refund policy|privacy policy)\b/i, condition: () => true },
//       { pattern: /\b(help|support|customer service)\b/i, condition: () => true }
//     ],
    
//     "order_status": [
//       { pattern: /\b(track\s+my\s+order|order\s+status|where\s+is\s+my\s+order)\b/i, condition: () => true },
//       { pattern: /#\d+/, condition: () => true },
//       { pattern: /\border\s+#?\d+\b/i, condition: () => true }
//     ],
    
//     "list_products": [
//       { pattern: /\b(list\s+products|show\s+products|display\s+products)\b/i, condition: () => true },
//       { pattern: /\b(show\s+me\s+(all|everything)|all\s+products)\b/i, condition: () => true },
//       { pattern: /\b(what\s+do\s+you\s+have|available\s+items)\b/i, condition: () => true }
//     ],
    
//     "product_count": [
//       { pattern: /\b(how\s+many\s+products|total\s+count|number\s+of\s+items)\b/i, condition: () => true }
//     ],
    
//     "price_check": [
//       { pattern: /\b(how\s+much|price\s+of|cost\s+of)\b/i, condition: () => true },
//       { pattern: /\$\d+/, condition: () => true }
//     ],
    
//     "place_order": [
//       { pattern: /\b(buy\s+now|purchase|checkout|add\s+to\s+cart|place\s+order)\b/i, condition: () => true },
//       { pattern: /\b(i\s+want\s+to\s+buy|i'd\s+like\s+to\s+purchase)\b/i, condition: () => true }
//     ],
    
//     "recommendations": [
//       { pattern: /\b(recommend|suggest|what's\s+good|best\s+product)\b/i, condition: () => true }
//     ]
//   };

//   // Check each pattern in order of priority
//   for (const [intent, patternList] of Object.entries(patterns)) {
//     for (const { pattern, condition } of patternList) {
//       if (pattern.test(input) && condition()) {
//         return {
//           intent,
//           entities: extractEntities(intent, input, state),
//           confidence: "high"
//         };
//       }
//     }
//   }

//   // Check for product keywords (medium confidence)
//   const productKeywords = /\b(jacket|laptop|camera|mouse|keyboard|shoes|shirt|phone)\b/i;
//   if (productKeywords.test(input)) {
//     return {
//       intent: "product_search",
//       entities: extractEntities("product_search", input, state),
//       confidence: "medium"
//     };
//   }

//   return {
//     intent: "unknown",
//     entities: {},
//     confidence: "low"
//   };
// }

// /* =========================
//    LLM CLASSIFICATION WITH SELF-CHECK
// ========================= */
// async function llmIntentClassificationWithSelfCheck(input, state) {
//   const prompt = `
// # INTENT CLASSIFICATION WITH SELF-VERIFICATION
// # Critical: This classification controls tool execution. Be 100% accurate.

// USER QUERY: "${state.userInput}"

// ## CONTEXT:
// - Previously shown products: ${state.lastShownProducts.map((p, i) => `${i+1}. ${p.title}`).join(", ")}
// - Previous intent: ${state.previousIntent || "none"}
// - Is this a follow-up to previous conversation? ${state.previousIntent ? "Yes" : "No"}

// ## SELF-CHECK RULES (VERIFY BEFORE ANSWERING):
// 1. Is the query purely numeric (e.g., "1", "2", "3")? → MUST be "follow_up" if products were shown
// 2. Does it contain pronouns (this, that, it, the one)? → MUST be "follow_up" if context exists
// 3. Does it ask "how many"? → MUST be "product_count"
// 4. Does it contain "show me" + product type? → MUST be "list_products"
// 5. Does it mention order tracking? → MUST be "order_status"
// 6. Does it ask about policies/help? → MUST be "faq"
// 7. Does it mention buying/purchasing? → MUST be "place_order"
// 8. Does it ask for recommendations? → MUST be "recommendations"
// 9. Is it a simple greeting? → MUST be "greeting"

// ## INTENT OPTIONS (CHOOSE ONE):
// - follow_up: References to previous products (numbers, pronouns, "more details")
// - greeting: Simple hello/hii
// - faq: Questions about policies, help, FAQ
// - order_status: Order tracking inquiries
// - list_products: Requests to show/browse products
// - product_count: Asking how many products exist
// - price_check: Price inquiries
// - place_order: Purchase/buy intent
// - recommendations: Asking for suggestions
// - product_search: Looking for specific products
// - product_details: Asking about specific product details
// - other: Everything else

// ## CONFIDENCE ASSESSMENT:
// Rate your confidence:
// - HIGH: Clear match with rules above
// - MEDIUM: Reasonable inference but not 100% certain
// - LOW: Unclear, needs clarification

// ## OUTPUT FORMAT:
// {
//   "intent": "selected_intent",
//   "entities": {},
//   "confidence": "high|medium|low",
//   "reasoning": "Brief explanation of why this intent was chosen",
//   "needs_clarification": true|false,
//   "clarification_question": "Question to ask if clarification needed"
// }

// ## EXAMPLES:
// 1. Input: "1" → {"intent": "follow_up", "confidence": "high", "reasoning": "Pure number after products shown"}
// 2. Input: "this one" → {"intent": "follow_up", "confidence": "high", "reasoning": "Pronoun reference"}
// 3. Input: "show me jackets" → {"intent": "list_products", "confidence": "high", "reasoning": "Explicit list request"}
// 4. Input: "track order #123" → {"intent": "order_status", "confidence": "high", "reasoning": "Order tracking mention"}
// `;

//   try {
//     const raw = await CallChat(prompt);
//     const match = raw.match(/\{[\s\S]*\}/);
//     if (match) {
//       const parsed = JSON.parse(match[0]);
//       console.log(`🤖 [INTENT-LLM] Result: ${parsed.intent} (${parsed.confidence}) - ${parsed.reasoning}`);
//       return parsed;
//     }
//   } catch (err) {
//     console.error("❌ [INTENT-LLM] Error:", err.message);
//   }

//   return {
//     intent: "unknown",
//     entities: {},
//     confidence: "low",
//     reasoning: "LLM classification failed",
//     needs_clarification: true,
//     clarification_question: "I'm not sure what you're asking. Could you please clarify?"
//   };
// }

// /* =========================
//    INTENT VERIFICATION & SELF-CORRECTION
// ========================= */
// async function verifyAndSelfCorrectIntent(llmResult, directResult, state) {
//   const { intent: llmIntent, confidence: llmConfidence } = llmResult;
//   const { intent: directIntent, confidence: directConfidence } = directResult;

//   // RULE 1: Direct patterns ALWAYS override LLM when high confidence
//   if (directConfidence === "high") {
//     console.log(`✅ [VERIFY] Using direct pattern: ${directIntent} over LLM: ${llmIntent}`);
//     return {
//       intent: directIntent,
//       entities: directResult.entities,
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 2: Critical intent mismatch detection
//   const criticalMismatches = detectCriticalMismatch(llmIntent, directIntent, state);
//   if (criticalMismatches.needsCorrection) {
//     console.log(`⚠️ [VERIFY] Critical mismatch detected! Correcting to: ${criticalMismatches.correctIntent}`);
//     return {
//       intent: criticalMismatches.correctIntent,
//       entities: {},
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 3: Special handling for greetings - trust LLM
//   if (llmIntent === "greeting" && llmConfidence === "high") {
//     console.log(`✅ [VERIFY] Trusting LLM for greeting with high confidence`);
//     return {
//       intent: "greeting",
//       entities: {},
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 4: Only require clarification if BOTH are low confidence
//   // Or if LLM has low confidence (regardless of direct confidence)
//   if (llmConfidence === "low") {
//     const clarification = generateClarificationQuestion(llmIntent, state);
//     console.log(`❓ [VERIFY] LLM low confidence, asking: ${clarification}`);
//     return {
//       intent: "unknown",
//       entities: {},
//       confidence: "low",
//       needsClarification: true,
//       clarificationQuestion: clarification
//     };
//   }

//   // RULE 5: If direct is low but LLM is medium/high, trust LLM
//   if (directConfidence === "low" && (llmConfidence === "medium" || llmConfidence === "high")) {
//     console.log(`✅ [VERIFY] Using LLM result (${llmIntent}) despite low direct confidence`);
//     return {
//       intent: llmIntent,
//       entities: llmResult.entities,
//       confidence: llmConfidence,
//       needsClarification: llmResult.needs_clarification || false,
//       clarificationQuestion: llmResult.clarification_question || ""
//     };
//   }

//   // RULE 6: Use LLM result if medium/high confidence
//   return {
//     intent: llmIntent,
//     entities: llmResult.entities,
//     confidence: llmConfidence,
//     needsClarification: llmResult.needs_clarification || false,
//     clarificationQuestion: llmResult.clarification_question || ""
//   };
// }

// /* =========================
//    CRITICAL MISMATCH DETECTION
// ========================= */
// function detectCriticalMismatch(llmIntent, directIntent, state) {
//   const input = state.userInput.toLowerCase();
  
//   // Mismatch 1: Number should be follow_up but LLM says other
//   if (/^\d+$/.test(input) && state.lastShownProducts?.length > 0) {
//     if (llmIntent !== "follow_up") {
//       return {
//         needsCorrection: true,
//         correctIntent: "follow_up",
//         reason: "Pure number after products shown must be follow_up"
//       };
//     }
//   }

//   // Mismatch 2: Contains "track order" but not order_status
//   if (/\btrack.*order|order.*status\b/i.test(input) && llmIntent !== "order_status") {
//     return {
//       needsCorrection: true,
//       correctIntent: "order_status",
//       reason: "Order tracking keywords must be order_status"
//     };
//   }

//   // Mismatch 3: Contains "FAQ" but not faq
//   if (/\bfaq\b/i.test(input) && llmIntent !== "faq") {
//     return {
//       needsCorrection: true,
//       correctIntent: "faq",
//       reason: "FAQ keyword must be faq intent"
//     };
//   }

//   // Mismatch 4: Contains "show me" + product but not list_products
//   if (/\bshow me\b.*\b(jacket|laptop|camera|product)\b/i.test(input) && llmIntent !== "list_products") {
//     return {
//       needsCorrection: true,
//       correctIntent: "list_products",
//       reason: "'Show me [product]' must be list_products"
//     };
//   }

//   return { needsCorrection: false };
// }

// /* =========================
//    CLARIFICATION QUESTION GENERATOR
// ========================= */
// function generateClarificationQuestion(intent, state) {
//   const questions = {
//     "product_search": "What specific product are you looking for?",
//     "list_products": "Would you like me to show you all products or a specific category?",
//     "product_details": "Which product would you like details about?",
//     "price_check": "Which product's price would you like to know?",
//     "order_status": "What's your order number?",
//     "faq": "What would you like help with? (returns, shipping, policies, etc.)",
//     "place_order": "Which product would you like to purchase?",
//     "recommendations": "What type of product are you interested in?",
//     "unknown": "I'm not sure what you're asking. Could you please clarify?"
//   };

//   return questions[intent] || "Could you please clarify what you're looking for?";
// }

// /* =========================
//    ENTITY EXTRACTION
// ========================= */
// function extractEntities(intent, input, state) {
//   const entities = {};
  
//   switch (intent) {
//     case "follow_up":
//       const numMatch = input.match(/^\d+$/);
//       if (numMatch) {
//         entities.selected_index = parseInt(numMatch[0]);
//       }
//       break;
      
//     case "order_status":
//       const orderMatch = input.match(/#?(\d+)/);
//       if (orderMatch) {
//         entities.order_number = orderMatch[1];
//       }
//       break;
      
//     case "product_search":
//     case "product_details":
//       // Extract product name from input
//       const productKeywords = ["jacket", "laptop", "camera", "mouse", "keyboard"];
//       for (const keyword of productKeywords) {
//         if (input.toLowerCase().includes(keyword)) {
//           entities.product_name = keyword;
//           break;
//         }
//       }
//       break;
//   }
  
//   return entities;
// }

// /* =========================
//    2️⃣ APPLY SELF-CHECK AFTER CLASSIFICATION
// ========================= */
// async function intentSelfCheckNode(state) {
//   console.log(`🔍 [SELF-CHECK] Verifying intent: ${state.intent} (confidence: ${state.intentConfidence})`);
  
//   // If already needs clarification, skip to clarification
//   if (state.needsIntentClarification) {
//     console.log(`❓ [SELF-CHECK] Needs clarification, asking: ${state.clarificationQuestion}`);
//     return {
//       ...state,
//       toolCall: { name: "askForClarification", payload: { question: state.clarificationQuestion } }
//     };
//   }
  
//   // Validate intent against user input
//   const validation = validateIntentAgainstInput(state.intent, state.userInput, state);
  
//   if (!validation.valid) {
//     console.log(`⚠️ [SELF-CHECK] Intent validation failed: ${validation.reason}`);
    
//     // Auto-correct if possible
//     const correctedIntent = autoCorrectIntent(validation.reason, state);
//     if (correctedIntent) {
//       console.log(`✅ [SELF-CHECK] Auto-corrected to: ${correctedIntent}`);
//       return {
//         ...state,
//         intent: correctedIntent,
//         intentConfidence: "high",
//         toolCall: routeToolBasedOnIntent(correctedIntent, state)
//       };
//     }
    
//     // Ask for clarification
//     const clarification = generateClarificationQuestion(state.intent, state);
//     return {
//       ...state,
//       needsIntentClarification: true,
//       clarificationQuestion: clarification,
//       toolCall: { name: "askForClarification", payload: { question: clarification } }
//     };
//   }
  
//   // Intent is valid, proceed to routing
//   console.log(`✅ [SELF-CHECK] Intent validated: ${state.intent}`);
//   return {
//     ...state,
//     toolCall: routeToolBasedOnIntent(state.intent, state)
//   };
// }

// /* =========================
//    INTENT VALIDATION
// ========================= */
// function validateIntentAgainstInput(intent, input, state) {
//   const lowerInput = input.toLowerCase();
  
//   const validationRules = {
//     "follow_up": {
//       condition: () => state.lastShownProducts?.length > 0,
//       failReason: "No products shown previously for follow-up"
//     },
//     "order_status": {
//       condition: () => /\btrack|order|#\d+/.test(lowerInput),
//       failReason: "Input doesn't mention order tracking"
//     },
//     "faq": {
//       condition: () => /\bfaq|policy|help|support/.test(lowerInput),
//       failReason: "Input doesn't mention FAQ or policies"
//     },
//     "list_products": {
//       condition: () => /\bshow|list|display|view/.test(lowerInput) && /\bproduct|item/.test(lowerInput),
//       failReason: "Input doesn't request to show/list products"
//     },
//     "greeting": {
//       condition: () => /^(hi|hello|hey|greetings)/i.test(lowerInput.trim()),
//       failReason: "Input doesn't appear to be a greeting"
//     }
//   };
  
//   if (validationRules[intent]) {
//     const { condition, failReason } = validationRules[intent];
//     return {
//       valid: condition(),
//       reason: condition() ? "" : failReason
//     };
//   }
  
//   // Default validation for other intents
//   return { valid: true, reason: "" };
// }

// /* =========================
//    INTENT AUTO-CORRECTION
// ========================= */
// function autoCorrectIntent(failReason, state) {
//   const input = state.userInput.toLowerCase();
  
//   if (failReason.includes("No products shown")) {
//     if (/\bjacket|laptop|camera\b/.test(input)) {
//       return "product_search";
//     }
//     if (/\bshow|list\b/.test(input)) {
//       return "list_products";
//     }
//   }
  
//   if (failReason.includes("doesn't mention order tracking")) {
//     if (/^\d+$/.test(input)) {
//       return state.lastShownProducts?.length > 0 ? "follow_up" : "unknown";
//     }
//   }
  
//   if (failReason.includes("doesn't request to show/list")) {
//     if (/\bjacket|laptop|camera\b/.test(input)) {
//       return "product_search";
//     }
//   }
  
//   return null;
// }

// /* =========================
//    3️⃣ ZERO-MISTAKE CHECKOUT ROUTING
// ========================= */
// function routeToolBasedOnIntent(intent, state) {
//   console.log(`🔄 [ROUTING] Intent: ${intent}`);
  
//   const { entities, lastShownProducts, userInput } = state;
  
//   // ZERO-MISTAKE ROUTING TABLE
//   const routingTable = {
//     "follow_up": () => {
//       if (entities.selected_index && lastShownProducts?.length >= entities.selected_index) {
//         const product = lastShownProducts[entities.selected_index - 1];
//         return {
//           name: "getProductDetails",
//           payload: { productHandle: product.handle || product.id }
//         };
//       }
      
//       if (/\b(this|that|it)\b/i.test(userInput) && lastShownProducts?.length > 0) {
//         const product = lastShownProducts[0];
//         return {
//           name: "getProductDetails",
//           payload: { productHandle: product.handle || product.id }
//         };
//       }
      
//       return {
//         name: "searchShopifyProducts",
//         payload: { query: "" }
//       };
//     },
    
//     "faq": () => ({
//       name: "getShopifyFAQs",
//       payload: { topic: "general" }
//     }),
    
//     "order_status": () => {
//       if (entities.order_number) {
//         return {
//           name: "trackShopifyOrder",
//           payload: { orderNumber: entities.order_number }
//         };
//       }
//       return {
//         name: "askForOrderNumber",
//         payload: {}
//       };
//     },
    
//     "list_products": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 20 }
//     }),
    
//     "product_count": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 100 }
//     }),
    
//     "product_search": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "product_details": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "price_check": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "recommendations": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 10 }
//     }),
    
//     "place_order": () => {
//       // Special handling for checkout clarification
//       if (lastShownProducts?.length > 0) {
//         return {
//           name: "checkoutClarification",
//           payload: { products: lastShownProducts.slice(0, 3) }
//         };
//       }
//       return {
//         name: "searchShopifyProducts",
//         payload: { query: "" }
//       };
//     },
    
//     // FIX: Changed from null to a proper greeting tool
//     "greeting": () => ({
//       name: "greetUser",
//       payload: { 
//         message: "Hello! Welcome to our store. How can I help you today?",
//         userName: state.shopContext.name || "customer"
//       }
//     }),
    
//     "unknown": () => ({
//       name: "askForClarification",
//       payload: { question: "I'm not sure what you're looking for. Could you please clarify?" }
//     })
//   };
  
//   const routeFunction = routingTable[intent] || routingTable["unknown"];
//   return routeFunction();
// }

// /* =========================
//    ROUTE TOOL NODE (UPDATED)
// ========================= */
// async function routeToolNode(state) {
//   // Already routed in intentSelfCheckNode
//   return state;
// }

// /* =========================
//    EXECUTE TOOL WITH FALLBACKS
// ========================= */
// async function executeToolNode(state) {
//   const { toolCall, shopContext } = state;
  
//   if (!toolCall.name) {
//     console.log("🛠️ [EXECUTE] No tool to execute");
//     return state;
//   }
  
//   console.log(`🛠️ [EXECUTE] Tool: ${toolCall.name}`);
  
//   try {
//     const session = {
//       shop: shopContext.domain,
//       accessToken: shopContext.apiToken,
//       apiVersion: shopContext.apiVersion
//     };
    
//     // Handle special tools first
//     if (toolCall.name === "askForClarification") {
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsClarification: true,
//           message: toolCall.payload.question
//         }
//       };
//     }
    
//     if (toolCall.name === "askForOrderNumber") {
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsOrderNumber: true,
//           message: "Please provide your order number (e.g., #1001 or 1001)"
//         }
//       };
//     }
    
//     if (toolCall.name === "checkoutClarification") {
//       const products = toolCall.payload.products || [];
//       const productList = products.map((p, i) => `${i+1}. ${p.title}`).join("\n");
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsCheckoutClarification: true,
//           message: `Which product would you like to purchase?\n${productList}\n\nPlease select by number or specify the product name.`
//         }
//       };
//     }
    
//     // Execute regular tools
//     switch (toolCall.name) {
//       case "getShopifyFAQs":
//         const faqs = await getShopifyFAQs(toolCall.payload.topic, shopContext);
//         return { ...state, toolResult: faqs };
        
//       case "searchShopifyProducts":
//         const searchResult = await searchShopifyProducts(
//           toolCall.payload.query || "",
//           shopContext,
//           session
//         );
        
//         if (searchResult.success && searchResult.products?.length > 0) {
//           return {
//             ...state,
//             toolResult: searchResult,
//             lastShownProducts: searchResult.products.slice(0, 10)
//           };
//         }
//         return {
//           ...state,
//           toolResult: {
//             success: false,
//             error: "No products found",
//             products: []
//           }
//         };
        
//       case "resolveProduct":
//         const resolved = await resolveProduct(state.userInput, {
//           lastShownProducts: state.lastShownProducts,
//           selectedProductId: state.selectedProductId,
//           shopContext,
//           session
//         });
        
//         if (resolved.type === "single") {
//           const details = await getProductDetails(
//             resolved.product.handle || resolved.product.id,
//             shopContext,
//             session
//           );
//           return {
//             ...state,
//             toolResult: details,
//             selectedProductId: resolved.product.id,
//             lastShownProducts: [resolved.product]
//           };
//         } else if (resolved.type === "multiple") {
//           return {
//             ...state,
//             toolResult: resolved,
//             lastShownProducts: resolved.products.map(p => p.product).slice(0, 6)
//           };
//         } else {
//           const fallback = await searchShopifyProducts("", shopContext, session);
//           return {
//             ...state,
//             toolResult: fallback,
//             lastShownProducts: fallback.products || []
//           };
//         }
        
//       case "getProductDetails":
//         const details = await getProductDetails(
//           toolCall.payload.productHandle,
//           shopContext,
//           session
//         );
//         return {
//           ...state,
//           toolResult: details,
//           selectedProductId: toolCall.payload.productHandle
//         };
        
//       case "trackShopifyOrder":
//         const orderResult = await trackShopifyOrder(
//           toolCall.payload.orderNumber,
//           null,
//           shopContext,
//           session
//         );
//         return { ...state, toolResult: orderResult };
        
//       default:
//         console.warn(`⚠️ Unknown tool: ${toolCall.name}`);
//         return state;
//     }
//   } catch (error) {
//     console.error(`❌ [EXECUTE] Error: ${error.message}`);
//     return {
//       ...state,
//       toolResult: {
//         success: false,
//         error: error.message,
//         friendlyError: "Sorry, I encountered an error. Please try again."
//       }
//     };
//   }
// }

// /* =========================
//    4️⃣ RESPONSE HANDLING FOR CHECKOUT CLARIFICATION
// ========================= */
// async function generateResponseNode(state) {
//   const { messages, toolResult, intent, needsIntentClarification } = state;
  
//   console.log(`💬 [RESPONSE] Intent: ${intent}, Tool success: ${toolResult?.success}`);
  
//   // Handle clarification needs
//   if (needsIntentClarification || toolResult?.needsClarification) {
//     const reply = toolResult?.message || "Could you please clarify what you're looking for?";
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle order number request
//   if (toolResult?.needsOrderNumber) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle checkout clarification
//   if (toolResult?.needsCheckoutClarification) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle tool errors
//   if (toolResult?.error || (toolResult && !toolResult.success)) {
//     const errorMsg = toolResult.friendlyError || toolResult.error || "Operation failed";
//     let reply = "";
    
//     if (errorMsg.includes("Product not found") || errorMsg.includes("No products found")) {
//       reply = `I couldn't find any products. Could you try:\n1. Being more specific\n2. Ask me to show all products\n3. Browse by category`;
//     } else if (errorMsg.includes("Order not found")) {
//       reply = `Order not found. Please check your order number and try again.`;
//     } else {
//       reply = `I encountered an issue: ${errorMsg}\n\nPlease try again.`;
//     }
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle FAQ response
//   if (toolResult?.faqs) {
//     const faqText = toolResult.faqs.map((faq, i) => 
//       `**${faq.question}**\n${faq.answer}\n`
//     ).join("\n");
    
//     const reply = `Here are some frequently asked questions:\n\n${faqText}\n\nNeed help with anything specific?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle product list
//   if (toolResult?.products && toolResult.products.length > 0) {
//     if (toolResult.products.length === 1) {
//       const p = toolResult.products[0];
//       const reply = `**${p.title}**\n${p.description ? `${p.description.substring(0, 150)}...\n` : ''}${p.price ? `Price: $${p.price}\n` : ''}${p.inventory ? `Stock: ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nNeed more details?`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     } else {
//       const productList = toolResult.products.slice(0, 6).map((p, i) => 
//         `${i + 1}. **${p.title}**${p.price ? ` - $${p.price}` : ''}`
//       ).join("\n");
      
//       const reply = `I found ${toolResult.count || toolResult.products.length} products:\n\n${productList}\n\nSelect a number (1, 2, 3, etc.) for details.`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     }
//   }
  
//   // Handle product details
//   if (toolResult?.product) {
//     const p = toolResult.product;
//     const reply = `**${p.title}**\n\n${p.description || 'No description'}\n\n${p.price ? `**Price:** $${p.price}\n` : ''}${p.vendor ? `**Brand:** ${p.vendor}\n` : ''}${p.type ? `**Type:** ${p.type}\n` : ''}${p.inventory !== undefined ? `**Stock:** ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nWant to purchase this or see other options?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle order status
//   if (toolResult?.order) {
//     const o = toolResult.order;
//     const items = o.items?.map(item => 
//       `${item.quantity}x ${item.title} - $${item.price}`
//     ).join("\n") || "No items";
    
//     const reply = `**Order ${o.name}**\nStatus: ${o.status}\nDate: ${o.date ? new Date(o.date).toLocaleDateString() : 'N/A'}\nTotal: $${o.total}\n\n**Items:**\n${items}`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Default fallback
//   const defaultReply = "How else can I help you today?";
//   return {
//     ...state,
//     reply: defaultReply,
//     messages: [...messages, { role: "assistant", content: defaultReply }]
//   };
// }

// /* =========================
//    BUILD GRAPH WITH SELF-CHECK LOOP
// ========================= */
// export function buildShopifyAgent() {
//   const graph = new StateGraph(ShopifyAgentState);

//   // Add nodes
//   graph.addNode("update_context", updateContext);
//   graph.addNode("classify_intent", classifyIntentNode);
//   graph.addNode("intent_self_check", intentSelfCheckNode);
//   graph.addNode("route_tool", routeToolNode);
//   graph.addNode("execute_tool", executeToolNode);
//   graph.addNode("generate_response", generateResponseNode);

//   // Add edges with self-check loop
//   graph.addEdge("update_context", "classify_intent");
//   graph.addEdge("classify_intent", "intent_self_check");
//   graph.addEdge("intent_self_check", "route_tool");
//   graph.addEdge("route_tool", "execute_tool");
//   graph.addEdge("execute_tool", "generate_response");
//   graph.addEdge("generate_response", END);

//   graph.setEntryPoint("update_context");

//   return graph.compile();
// }

// /* =========================
//    AGENT FACTORY
// ========================= */
// let agentInstance = null;

// export function createShopifyAgent(shopConfig) {
//   if (!agentInstance) {
//     agentInstance = buildShopifyAgent();
//   }
  
//   return {
//     async invoke(input, threadId) {
//       const state = {
//         userInput: input.message || input.userInput || "",
//         shopContext: {
//           domain: shopConfig.domain,
//           name: shopConfig.name || shopConfig.domain.replace('.myshopify.com', ''),
//           apiToken: shopConfig.accessToken,
//           apiVersion: shopConfig.apiVersion || "2024-01"
//         },
//         messages: input.messages || [],
//         lastShownProducts: input.lastShownProducts || []
//       };
      
//       const config = {
//         configurable: {
//           thread_id: threadId || `thread_${Date.now()}`,
//           shop_id: shopConfig.domain
//         }
//       };
      
//       console.log(`🤖 [AGENT] Starting with ${state.messages.length} previous messages`);
//       return await agentInstance.invoke(state, { config });
//     }
//   };
// }

// export default {
//   buildShopifyAgent,
//   createShopifyAgent
// };



// import { StateGraph, END, Annotation } from "@langchain/langgraph";
// import { MemorySaver } from "@langchain/langgraph";

// import {
//   searchShopifyProducts,
//   getProductDetails,
//   trackShopifyOrder,
//   createDraftOrderAndInvoice,
//   getShopifyFAQs
// } from "../services/shopify-tools.server.js";

// import { resolveProduct } from "./shopify-product-resolver.js";
// import { CallChat } from "../services/llm.server.js";

// /* =========================
//    ENHANCED STATE MODEL WITH INTENT TRACKING
// ========================= */
// const ShopifyAgentState = Annotation.Root({
//   messages: Annotation({
//     value: (oldV, newV) => [...(oldV || []), ...(newV || [])],
//     default: () => []
//   }),

//   userInput: Annotation({ value: (_o, v) => v, default: () => "" }),
  
//   shopContext: Annotation({
//     value: (_o, v) => v,
//     default: () => ({
//       domain: "",
//       name: "",
//       apiToken: "",
//       apiVersion: "2024-01"
//     })
//   }),

//   // Memory fields
//   lastShownProducts: Annotation({
//     value: (_o, v) => v,
//     default: () => []
//   }),

//   selectedProductId: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // NEW: Purchase context tracking
//   purchaseContext: Annotation({
//     value: (_o, v) => v,
//     default: () => ({
//       isCheckoutFlow: false,
//       selectedProductForCheckout: null,
//       checkoutStep: "select_product" // select_product → confirm → process
//     })
//   }),

//   // Intent classification with history
//   intent: Annotation({ 
//     value: (_o, v) => v, 
//     default: () => "unknown"
//   }),
  
//   previousIntent: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),
  
//   intentConfidence: Annotation({
//     value: (_o, v) => v,
//     default: () => "low"
//   }),
  
//   entities: Annotation({
//     value: (_o, v) => v,
//     default: () => ({})
//   }),

//   // Tool execution chain
//   toolCall: Annotation({
//     value: (_o, v) => v,
//     default: () => ({ name: null, payload: {} })
//   }),

//   toolResult: Annotation({
//     value: (_o, v) => v,
//     default: () => null
//   }),

//   // Response
//   reply: Annotation({
//     value: (_o, v) => v,
//     default: () => ""
//   }),

//   // Intent self-check state
//   needsIntentClarification: Annotation({
//     value: (_o, v) => v,
//     default: () => false
//   }),

//   clarificationQuestion: Annotation({
//     value: (_o, v) => v,
//     default: () => ""
//   })
// });

// /* =========================
//    UPDATE CONTEXT
// ========================= */
// async function updateContext(state) {
//   console.log(`📝 [AGENT] User: "${state.userInput.substring(0, 50)}..."`);
  
//   return {
//     ...state,
//     messages: [
//       ...state.messages,
//       { 
//         role: "user", 
//         content: state.userInput
//       }
//     ],
//     previousIntent: state.intent
//   };
// }

// /* =========================
//    1️⃣ INTENT SELF-CHECK LOOP (ANTI-MISTAKE GUARD)
// ========================= */
// async function classifyIntentNode(state) {
//   const input = state.userInput.toLowerCase().trim();
//   console.log(`🎯 [INTENT] Input: "${input}", Last shown: ${state.lastShownProducts?.length || 0}`);
  
//   // PHASE 1: DIRECT PATTERN MATCHING (HIGH CONFIDENCE)
//   const directMatch = await directIntentClassification(input, state);
//   if (directMatch.confidence === "high") {
//     console.log(`✅ [INTENT] Direct match: ${directMatch.intent} (${directMatch.confidence})`);
//     return {
//       ...state,
//       intent: directMatch.intent,
//       entities: directMatch.entities,
//       intentConfidence: directMatch.confidence,
//       needsIntentClarification: false
//     };
//   }
  
//   // PHASE 2: LLM CLASSIFICATION WITH SELF-CHECK
//   const llmResult = await llmIntentClassificationWithSelfCheck(input, state);
  
//   // PHASE 3: INTENT VERIFICATION & SELF-CORRECTION
//   const verifiedIntent = await verifyAndSelfCorrectIntent(llmResult, directMatch, state);
  
//   return {
//     ...state,
//     intent: verifiedIntent.intent,
//     entities: verifiedIntent.entities,
//     intentConfidence: verifiedIntent.confidence,
//     needsIntentClarification: verifiedIntent.needsClarification || false,
//     clarificationQuestion: verifiedIntent.clarificationQuestion || ""
//   };
// }

// /* =========================
//    DIRECT INTENT CLASSIFICATION (RULE-BASED)
// ========================= */
// async function directIntentClassification(input, state) {
//   const patterns = {
//     // HIGH CONFIDENCE PATTERNS (Zero mistakes)
//     "follow_up": [
//       { pattern: /^\d+$/, condition: () => state.lastShownProducts?.length > 0 },
//       { pattern: /\b(this|that|it|these|those)\s+(one|product|item)\b/i, condition: () => true },
//       { pattern: /\b(the\s+(first|second|third|1st|2nd|3rd))\b/i, condition: () => true },
//       { pattern: /\b(describe\s+more|tell\s+me\s+more|more\s+details|more\s+about)\b/i, condition: () => state.lastShownProducts?.length > 0 }
//     ],
    
//     "greeting": [
//       { pattern: /^(hi+|hello+|hey+|greetings|good\s+(morning|afternoon))$/i, condition: () => true },
//       { pattern: /^hlo+$/i, condition: () => true },
//       { pattern: /^h[iy]+$/i, condition: () => true }, // Matches hi, hii, hiii, hiiii, etc.
//       { pattern: /^he+llo+$/i, condition: () => true } // Matches hello, heello, helloo, etc.
//     ],
    
//     "faq": [
//       { pattern: /\b(faq|frequently asked|questions and answers)\b/i, condition: () => true },
//       { pattern: /\b(return policy|shipping policy|refund policy|privacy policy)\b/i, condition: () => true },
//       { pattern: /\b(help|support|customer service)\b/i, condition: () => true }
//     ],
    
//     "order_status": [
//       { pattern: /\b(track\s+my\s+order|order\s+status|where\s+is\s+my\s+order)\b/i, condition: () => true },
//       { pattern: /#\d+/, condition: () => true },
//       { pattern: /\border\s+#?\d+\b/i, condition: () => true }
//     ],
    
//     "list_products": [
//       { pattern: /\b(list\s+products|show\s+products|display\s+products)\b/i, condition: () => true },
//       { pattern: /\b(show\s+me\s+(all|everything)|all\s+products)\b/i, condition: () => true },
//       { pattern: /\b(what\s+do\s+you\s+have|available\s+items)\b/i, condition: () => true }
//     ],
    
//     "product_count": [
//       { pattern: /\b(how\s+many\s+products|total\s+count|number\s+of\s+items)\b/i, condition: () => true }
//     ],
    
//     "price_check": [
//       { pattern: /\b(how\s+much|price\s+of|cost\s+of)\b/i, condition: () => true },
//       { pattern: /\$\d+/, condition: () => true }
//     ],
    
//     "place_order": [
//       { pattern: /\b(buy\s+now|purchase|checkout|add\s+to\s+cart|place\s+order)\b/i, condition: () => true },
//       { pattern: /\b(i\s+want\s+to\s+buy|i'd\s+like\s+to\s+purchase)\b/i, condition: () => true }
//     ],
    
//     "recommendations": [
//       { pattern: /\b(recommend|suggest|what's\s+good|best\s+product)\b/i, condition: () => true }
//     ]
//   };

//   // Check each pattern in order of priority
//   for (const [intent, patternList] of Object.entries(patterns)) {
//     for (const { pattern, condition } of patternList) {
//       if (pattern.test(input) && condition()) {
//         return {
//           intent,
//           entities: extractEntities(intent, input, state),
//           confidence: "high"
//         };
//       }
//     }
//   }

//   // Check for product keywords (medium confidence)
//   const productKeywords = /\b(jacket|laptop|camera|mouse|keyboard|shoes|shirt|phone)\b/i;
//   if (productKeywords.test(input)) {
//     return {
//       intent: "product_search",
//       entities: extractEntities("product_search", input, state),
//       confidence: "medium"
//     };
//   }

//   return {
//     intent: "unknown",
//     entities: {},
//     confidence: "low"
//   };
// }

// /* =========================
//    LLM CLASSIFICATION WITH SELF-CHECK
// ========================= */
// async function llmIntentClassificationWithSelfCheck(input, state) {
//   const prompt = `
// # INTENT CLASSIFICATION WITH SELF-VERIFICATION
// # Critical: This classification controls tool execution. Be 100% accurate.

// USER QUERY: "${state.userInput}"

// ## CONTEXT:
// - Previously shown products: ${state.lastShownProducts.map((p, i) => `${i+1}. ${p.title}`).join(", ")}
// - Previous intent: ${state.previousIntent || "none"}
// - Is this a follow-up to previous conversation? ${state.previousIntent ? "Yes" : "No"}
// - In checkout flow: ${state.purchaseContext?.isCheckoutFlow ? "Yes" : "No"}

// ## SELF-CHECK RULES (VERIFY BEFORE ANSWERING):
// 1. Is the query purely numeric (e.g., "1", "2", "3")? → MUST be "follow_up" if products were shown
// 2. Does it contain pronouns (this, that, it, the one)? → MUST be "follow_up" if context exists
// 3. Does it ask "how many"? → MUST be "product_count"
// 4. Does it contain "show me" + product type? → MUST be "list_products"
// 5. Does it mention order tracking? → MUST be "order_status"
// 6. Does it ask about policies/help? → MUST be "faq"
// 7. Does it mention buying/purchasing? → MUST be "place_order"
// 8. Does it ask for recommendations? → MUST be "recommendations"
// 9. Is it a simple greeting? → MUST be "greeting"
// 10. If in checkout flow and user says "yes" → MUST be "place_order" (confirmation)
// 11. If in checkout flow and user says "no" → MUST be "follow_up" (cancel/back)

// ## INTENT OPTIONS (CHOOSE ONE):
// - follow_up: References to previous products (numbers, pronouns, "more details")
// - greeting: Simple hello/hii
// - faq: Questions about policies, help, FAQ
// - order_status: Order tracking inquiries
// - list_products: Requests to show/browse products
// - product_count: Asking how many products exist
// - price_check: Price inquiries
// - place_order: Purchase/buy intent
// - recommendations: Asking for suggestions
// - product_search: Looking for specific products
// - product_details: Asking about specific product details
// - other: Everything else

// ## CONFIDENCE ASSESSMENT:
// Rate your confidence:
// - HIGH: Clear match with rules above
// - MEDIUM: Reasonable inference but not 100% certain
// - LOW: Unclear, needs clarification

// ## OUTPUT FORMAT:
// {
//   "intent": "selected_intent",
//   "entities": {},
//   "confidence": "high|medium|low",
//   "reasoning": "Brief explanation of why this intent was chosen",
//   "needs_clarification": true|false,
//   "clarification_question": "Question to ask if clarification needed"
// }

// ## EXAMPLES:
// 1. Input: "1" → {"intent": "follow_up", "confidence": "high", "reasoning": "Pure number after products shown"}
// 2. Input: "this one" → {"intent": "follow_up", "confidence": "high", "reasoning": "Pronoun reference"}
// 3. Input: "show me jackets" → {"intent": "list_products", "confidence": "high", "reasoning": "Explicit list request"}
// 4. Input: "track order #123" → {"intent": "order_status", "confidence": "high", "reasoning": "Order tracking mention"}
// `;

//   try {
//     const raw = await CallChat(prompt);
//     const match = raw.match(/\{[\s\S]*\}/);
//     if (match) {
//       const parsed = JSON.parse(match[0]);
//       console.log(`🤖 [INTENT-LLM] Result: ${parsed.intent} (${parsed.confidence}) - ${parsed.reasoning}`);
//       return parsed;
//     }
//   } catch (err) {
//     console.error("❌ [INTENT-LLM] Error:", err.message);
//   }

//   return {
//     intent: "unknown",
//     entities: {},
//     confidence: "low",
//     reasoning: "LLM classification failed",
//     needs_clarification: true,
//     clarification_question: "I'm not sure what you're asking. Could you please clarify?"
//   };
// }

// /* =========================
//    INTENT VERIFICATION & SELF-CORRECTION
// ========================= */
// async function verifyAndSelfCorrectIntent(llmResult, directResult, state) {
//   const { intent: llmIntent, confidence: llmConfidence } = llmResult;
//   const { intent: directIntent, confidence: directConfidence } = directResult;

//   // RULE 1: Direct patterns ALWAYS override LLM when high confidence
//   if (directConfidence === "high") {
//     console.log(`✅ [VERIFY] Using direct pattern: ${directIntent} over LLM: ${llmIntent}`);
//     return {
//       intent: directIntent,
//       entities: directResult.entities,
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 2: Critical intent mismatch detection
//   const criticalMismatches = detectCriticalMismatch(llmIntent, directIntent, state);
//   if (criticalMismatches.needsCorrection) {
//     console.log(`⚠️ [VERIFY] Critical mismatch detected! Correcting to: ${criticalMismatches.correctIntent}`);
//     return {
//       intent: criticalMismatches.correctIntent,
//       entities: {},
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 3: Special handling for greetings - trust LLM
//   if (llmIntent === "greeting" && llmConfidence === "high") {
//     console.log(`✅ [VERIFY] Trusting LLM for greeting with high confidence`);
//     return {
//       intent: "greeting",
//       entities: {},
//       confidence: "high",
//       needsClarification: false
//     };
//   }

//   // RULE 4: Only require clarification if LLM has low confidence
//   if (llmConfidence === "low") {
//     const clarification = generateClarificationQuestion(llmIntent, state);
//     console.log(`❓ [VERIFY] LLM low confidence, asking: ${clarification}`);
//     return {
//       intent: "unknown",
//       entities: {},
//       confidence: "low",
//       needsClarification: true,
//       clarificationQuestion: clarification
//     };
//   }

//   // RULE 5: If direct is low but LLM is medium/high, trust LLM
//   if (directConfidence === "low" && (llmConfidence === "medium" || llmConfidence === "high")) {
//     console.log(`✅ [VERIFY] Using LLM result (${llmIntent}) despite low direct confidence`);
//     return {
//       intent: llmIntent,
//       entities: llmResult.entities,
//       confidence: llmConfidence,
//       needsClarification: llmResult.needs_clarification || false,
//       clarificationQuestion: llmResult.clarification_question || ""
//     };
//   }

//   // RULE 6: Use LLM result if medium/high confidence
//   return {
//     intent: llmIntent,
//     entities: llmResult.entities,
//     confidence: llmConfidence,
//     needsClarification: llmResult.needs_clarification || false,
//     clarificationQuestion: llmResult.clarification_question || ""
//   };
// }

// /* =========================
//    CRITICAL MISMATCH DETECTION
// ========================= */
// function detectCriticalMismatch(llmIntent, directIntent, state) {
//   const input = state.userInput.toLowerCase();
  
//   // Mismatch 1: Number should be follow_up but LLM says other
//   if (/^\d+$/.test(input) && state.lastShownProducts?.length > 0) {
//     if (llmIntent !== "follow_up") {
//       return {
//         needsCorrection: true,
//         correctIntent: "follow_up",
//         reason: "Pure number after products shown must be follow_up"
//       };
//     }
//   }

//   // Mismatch 2: Contains "track order" but not order_status
//   if (/\btrack.*order|order.*status\b/i.test(input) && llmIntent !== "order_status") {
//     return {
//       needsCorrection: true,
//       correctIntent: "order_status",
//       reason: "Order tracking keywords must be order_status"
//     };
//   }

//   // Mismatch 3: Contains "FAQ" but not faq
//   if (/\bfaq\b/i.test(input) && llmIntent !== "faq") {
//     return {
//       needsCorrection: true,
//       correctIntent: "faq",
//       reason: "FAQ keyword must be faq intent"
//     };
//   }

//   // Mismatch 4: Contains "show me" + product but not list_products
//   if (/\bshow me\b.*\b(jacket|laptop|camera|product)\b/i.test(input) && llmIntent !== "list_products") {
//     return {
//       needsCorrection: true,
//       correctIntent: "list_products",
//       reason: "'Show me [product]' must be list_products"
//     };
//   }

//   return { needsCorrection: false };
// }

// /* =========================
//    CLARIFICATION QUESTION GENERATOR
// ========================= */
// function generateClarificationQuestion(intent, state) {
//   const questions = {
//     "product_search": "What specific product are you looking for?",
//     "list_products": "Would you like me to show you all products or a specific category?",
//     "product_details": "Which product would you like details about?",
//     "price_check": "Which product's price would you like to know?",
//     "order_status": "What's your order number?",
//     "faq": "What would you like help with? (returns, shipping, policies, etc.)",
//     "place_order": "Which product would you like to purchase?",
//     "recommendations": "What type of product are you interested in?",
//     "unknown": "I'm not sure what you're asking. Could you please clarify?"
//   };

//   return questions[intent] || "Could you please clarify what you're looking for?";
// }

// /* =========================
//    ENTITY EXTRACTION
// ========================= */
// function extractEntities(intent, input, state) {
//   const entities = {};
  
//   switch (intent) {
//     case "follow_up":
//       const numMatch = input.match(/^\d+$/);
//       if (numMatch) {
//         entities.selected_index = parseInt(numMatch[0]);
//       }
//       break;
      
//     case "order_status":
//       const orderMatch = input.match(/#?(\d+)/);
//       if (orderMatch) {
//         entities.order_number = orderMatch[1];
//       }
//       break;
      
//     case "product_search":
//     case "product_details":
//       // Extract product name from input
//       const productKeywords = ["jacket", "laptop", "camera", "mouse", "keyboard"];
//       for (const keyword of productKeywords) {
//         if (input.toLowerCase().includes(keyword)) {
//           entities.product_name = keyword;
//           break;
//         }
//       }
//       break;
//   }
  
//   return entities;
// }

// /* =========================
//    2️⃣ APPLY SELF-CHECK AFTER CLASSIFICATION
// ========================= */
// async function intentSelfCheckNode(state) {
//   console.log(`🔍 [SELF-CHECK] Verifying intent: ${state.intent} (confidence: ${state.intentConfidence})`);
  
//   // If already needs clarification, skip to clarification
//   if (state.needsIntentClarification) {
//     console.log(`❓ [SELF-CHECK] Needs clarification, asking: ${state.clarificationQuestion}`);
//     return {
//       ...state,
//       toolCall: { name: "askForClarification", payload: { question: state.clarificationQuestion } }
//     };
//   }
  
//   // Validate intent against user input
//   const validation = validateIntentAgainstInput(state.intent, state.userInput, state);
  
//   if (!validation.valid) {
//     console.log(`⚠️ [SELF-CHECK] Intent validation failed: ${validation.reason}`);
    
//     // Auto-correct if possible
//     const correctedIntent = autoCorrectIntent(validation.reason, state);
//     if (correctedIntent) {
//       console.log(`✅ [SELF-CHECK] Auto-corrected to: ${correctedIntent}`);
//       return {
//         ...state,
//         intent: correctedIntent,
//         intentConfidence: "high",
//         toolCall: routeToolBasedOnIntent(correctedIntent, state)
//       };
//     }
    
//     // Ask for clarification
//     const clarification = generateClarificationQuestion(state.intent, state);
//     return {
//       ...state,
//       needsIntentClarification: true,
//       clarificationQuestion: clarification,
//       toolCall: { name: "askForClarification", payload: { question: clarification } }
//     };
//   }
  
//   // Intent is valid, proceed to routing
//   console.log(`✅ [SELF-CHECK] Intent validated: ${state.intent}`);
//   return {
//     ...state,
//     toolCall: routeToolBasedOnIntent(state.intent, state)
//   };
// }

// /* =========================
//    INTENT VALIDATION
// ========================= */
// function validateIntentAgainstInput(intent, input, state) {
//   const lowerInput = input.toLowerCase();
  
//   const validationRules = {
//     "follow_up": {
//       condition: () => state.lastShownProducts?.length > 0 || state.purchaseContext?.isCheckoutFlow,
//       failReason: "No products shown previously for follow-up"
//     },
//     "order_status": {
//       condition: () => /\btrack|order|#\d+/.test(lowerInput),
//       failReason: "Input doesn't mention order tracking"
//     },
//     "faq": {
//       condition: () => /\bfaq|policy|help|support/.test(lowerInput),
//       failReason: "Input doesn't mention FAQ or policies"
//     },
//     "list_products": {
//       condition: () => /\bshow|list|display|view/.test(lowerInput) && /\bproduct|item/.test(lowerInput),
//       failReason: "Input doesn't request to show/list products"
//     },
//     "greeting": {
//       condition: () => /^(hi|hello|hey|greetings)/i.test(lowerInput.trim()),
//       failReason: "Input doesn't appear to be a greeting"
//     }
//   };
  
//   if (validationRules[intent]) {
//     const { condition, failReason } = validationRules[intent];
//     return {
//       valid: condition(),
//       reason: condition() ? "" : failReason
//     };
//   }
  
//   // Default validation for other intents
//   return { valid: true, reason: "" };
// }

// /* =========================
//    INTENT AUTO-CORRECTION
// ========================= */
// function autoCorrectIntent(failReason, state) {
//   const input = state.userInput.toLowerCase();
  
//   if (failReason.includes("No products shown")) {
//     if (/\bjacket|laptop|camera\b/.test(input)) {
//       return "product_search";
//     }
//     if (/\bshow|list\b/.test(input)) {
//       return "list_products";
//     }
//   }
  
//   if (failReason.includes("doesn't mention order tracking")) {
//     if (/^\d+$/.test(input)) {
//       return state.lastShownProducts?.length > 0 ? "follow_up" : "unknown";
//     }
//   }
  
//   if (failReason.includes("doesn't request to show/list")) {
//     if (/\bjacket|laptop|camera\b/.test(input)) {
//       return "product_search";
//     }
//   }
  
//   return null;
// }

// /* =========================
//    3️⃣ ZERO-MISTAKE CHECKOUT ROUTING
// ========================= */
// function routeToolBasedOnIntent(intent, state) {
//   console.log(`🔄 [ROUTING] Intent: ${intent}`);
  
//   const { entities, lastShownProducts, userInput, purchaseContext } = state;
  
//   // Check if we're in checkout flow
//   if (purchaseContext.isCheckoutFlow) {
//     return handleCheckoutFlowRouting(intent, state);
//   }
  
//   // ZERO-MISTAKE ROUTING TABLE
//   const routingTable = {
//     "follow_up": () => {
//       if (entities.selected_index && lastShownProducts?.length >= entities.selected_index) {
//         const product = lastShownProducts[entities.selected_index - 1];
//         return {
//           name: "getProductDetails",
//           payload: { productHandle: product.handle || product.id }
//         };
//       }
      
//       if (/\b(this|that|it)\b/i.test(userInput) && lastShownProducts?.length > 0) {
//         const product = lastShownProducts[0];
//         return {
//           name: "getProductDetails",
//           payload: { productHandle: product.handle || product.id }
//         };
//       }
      
//       return {
//         name: "searchShopifyProducts",
//         payload: { query: "" }
//       };
//     },
    
//     "faq": () => ({
//       name: "getShopifyFAQs",
//       payload: { topic: "general" }
//     }),
    
//     "order_status": () => {
//       if (entities.order_number) {
//         return {
//           name: "trackShopifyOrder",
//           payload: { orderNumber: entities.order_number }
//         };
//       }
//       return {
//         name: "askForOrderNumber",
//         payload: {}
//       };
//     },
    
//     "list_products": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 20 }
//     }),
    
//     "product_count": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 100 }
//     }),
    
//     "product_search": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "product_details": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "price_check": () => ({
//       name: "resolveProduct",
//       payload: { query: userInput }
//     }),
    
//     "recommendations": () => ({
//       name: "searchShopifyProducts",
//       payload: { query: "", limit: 10 }
//     }),
    
//     "place_order": () => {
//       // Check if we have a specific product in the query
//       const productMatch = userInput.match(/\b(jacket|laptop|camera|mouse|keyboard|phone|shoes|shirt)\b/i);
//       if (productMatch && lastShownProducts?.length > 0) {
//         // Try to find the mentioned product
//         const productName = productMatch[0].toLowerCase();
//         const matchingProduct = lastShownProducts.find(p => 
//           p.title.toLowerCase().includes(productName)
//         );
        
//         if (matchingProduct) {
//           return {
//             name: "selectProductForCheckout",
//             payload: { 
//               productId: matchingProduct.id,
//               productHandle: matchingProduct.handle || matchingProduct.id
//             }
//           };
//         }
//       }
      
//       // If we have products shown, ask which one
//       if (lastShownProducts?.length > 0) {
//         return {
//           name: "initiateCheckout",
//           payload: { products: lastShownProducts.slice(0, 3) }
//         };
//       }
      
//       // No products shown, search first
//       return {
//         name: "searchShopifyProducts",
//         payload: { query: "" }
//       };
//     },
    
//     "greeting": () => ({
//       name: "greetUser",
//       payload: { 
//         message: "Hello! Welcome to our store. How can I help you today?",
//         userName: state.shopContext.name || "customer"
//       }
//     }),
    
//     "unknown": () => ({
//       name: "askForClarification",
//       payload: { question: "I'm not sure what you're looking for. Could you please clarify?" }
//     })
//   };
  
//   const routeFunction = routingTable[intent] || routingTable["unknown"];
//   return routeFunction();
// }

// /* =========================
//    CHECKOUT FLOW ROUTING
// ========================= */
// function handleCheckoutFlowRouting(intent, state) {
//   const { purchaseContext, entities, lastShownProducts, userInput } = state;
  
//   console.log(`🛒 [CHECKOUT-FLOW] Step: ${purchaseContext.checkoutStep}, Intent: ${intent}`);
  
//   switch (purchaseContext.checkoutStep) {
//     case "select_product":
//       // User selects a product number
//       if (intent === "follow_up" && entities.selected_index) {
//         const product = lastShownProducts[entities.selected_index - 1];
//         return {
//           name: "selectProductForCheckout",
//           payload: { 
//             productIndex: entities.selected_index - 1,
//             productId: product.id,
//             productHandle: product.handle || product.id
//           }
//         };
//       }
      
//       // User confirms with "yes" or similar
//       if (intent === "place_order" || /^\s*(yes|yeah|yep|please|ok|go ahead)\s*$/i.test(userInput)) {
//         if (purchaseContext.selectedProductForCheckout) {
//           return {
//             name: "confirmCheckout",
//             payload: { productId: purchaseContext.selectedProductForCheckout }
//           };
//         }
//       }
      
//       // Still need product selection
//       return {
//         name: "checkoutClarification",
//         payload: { 
//           products: lastShownProducts.slice(0, 3),
//           message: "Which product would you like to purchase? Please select by number."
//         }
//       };
      
//     case "confirm":
//       // User confirms purchase
//       if (intent === "place_order" || /^\s*(yes|yeah|yep|please|proceed|checkout|add to cart)\s*$/i.test(userInput)) {
//         return {
//           name: "processCheckout",
//           payload: { productId: purchaseContext.selectedProductForCheckout }
//         };
//       }
      
//       // User changes mind
//       if (/^\s*(no|cancel|stop|nevermind)\s*$/i.test(userInput)) {
//         return {
//           name: "cancelCheckout",
//           payload: {}
//         };
//       }
      
//       // Ask for confirmation
//       return {
//         name: "askForCheckoutConfirmation",
//         payload: { productId: purchaseContext.selectedProductForCheckout }
//       };
      
//     default:
//       return {
//         name: "askForClarification",
//         payload: { question: "What would you like to do?" }
//       };
//   }
// }

// /* =========================
//    ROUTE TOOL NODE (UPDATED)
// ========================= */
// async function routeToolNode(state) {
//   // Already routed in intentSelfCheckNode
//   return state;
// }

// /* =========================
//    EXECUTE TOOL WITH FALLBACKS
// ========================= */
// async function executeToolNode(state) {
//   const { toolCall, shopContext, lastShownProducts, purchaseContext } = state;
  
//   if (!toolCall || !toolCall.name) {
//     console.log("🛠️ [EXECUTE] No tool to execute");
//     return state;
//   }
  
//   console.log(`🛠️ [EXECUTE] Tool: ${toolCall.name}`);
  
//   try {
//     const session = {
//       shop: shopContext.domain,
//       accessToken: shopContext.apiToken,
//       apiVersion: shopContext.apiVersion
//     };
    
//     // Handle special tools first
//     if (toolCall.name === "askForClarification") {
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsClarification: true,
//           message: toolCall.payload.question
//         }
//       };
//     }
    
//     if (toolCall.name === "askForOrderNumber") {
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsOrderNumber: true,
//           message: "Please provide your order number (e.g., #1001 or 1001)"
//         }
//       };
//     }
    
//     if (toolCall.name === "initiateCheckout") {
//       const products = toolCall.payload.products || lastShownProducts.slice(0, 3);
//       const productList = products.map((p, i) => `${i+1}. ${p.title}`).join("\n");
//       return {
//         ...state,
//         purchaseContext: {
//           ...purchaseContext,
//           isCheckoutFlow: true,
//           checkoutStep: "select_product"
//         },
//         toolResult: {
//           success: false,
//           needsCheckoutClarification: true,
//           message: `I'd be happy to help you purchase! Which product would you like?\n${productList}\n\nPlease select by number (1, 2, 3, etc.).`
//         }
//       };
//     }
    
//     if (toolCall.name === "checkoutClarification") {
//       const products = toolCall.payload.products || lastShownProducts.slice(0, 3);
//       const productList = products.map((p, i) => `${i+1}. ${p.title}`).join("\n");
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsCheckoutClarification: true,
//           message: toolCall.payload.message || `Which product would you like to purchase?\n${productList}\n\nPlease select by number.`
//         }
//       };
//     }
    
//     if (toolCall.name === "selectProductForCheckout") {
//       const productIndex = toolCall.payload.productIndex;
//       const productId = toolCall.payload.productId;
//       const productHandle = toolCall.payload.productHandle;
      
//       // Get product details
//       let product;
//       if (productIndex !== undefined && lastShownProducts[productIndex]) {
//         product = lastShownProducts[productIndex];
//       } else {
//         // Fetch product details
//         const details = await getProductDetails(productHandle, shopContext, session);
//         if (details.success && details.product) {
//           product = details.product;
//         }
//       }
      
//       if (product) {
//         return {
//           ...state,
//           purchaseContext: {
//             ...purchaseContext,
//             isCheckoutFlow: true,
//             checkoutStep: "confirm",
//             selectedProductForCheckout: product.id
//           },
//           toolResult: {
//             success: true,
//             isCheckoutSelection: true,
//             product: product,
//             message: `Great choice! You've selected:\n\n**${product.title}**\nPrice: $${product.price || "N/A"}\n\nWould you like to proceed with checkout? (Yes/No)`
//           }
//         };
//       }
      
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           error: "Product not found",
//           message: "I couldn't find that product. Please select from the list above."
//         }
//       };
//     }
    
//     if (toolCall.name === "confirmCheckout") {
//       // In a real implementation, this would create a draft order
//       const productId = toolCall.payload.productId;
      
//       // For now, simulate successful checkout
//       return {
//         ...state,
//         purchaseContext: {
//           isCheckoutFlow: false,
//           selectedProductForCheckout: null,
//           checkoutStep: "select_product"
//         },
//         toolResult: {
//           success: true,
//           isCheckoutComplete: true,
//           message: `✅ Checkout successful! Your order has been placed.\n\nYou'll receive a confirmation email shortly.\n\nThank you for shopping with us!`
//         }
//       };
//     }
    
//     if (toolCall.name === "askForCheckoutConfirmation") {
//       return {
//         ...state,
//         toolResult: {
//           success: false,
//           needsCheckoutConfirmation: true,
//           message: "Would you like to proceed with checkout for this product? (Yes/No)"
//         }
//       };
//     }
    
//     if (toolCall.name === "cancelCheckout") {
//       return {
//         ...state,
//         purchaseContext: {
//           isCheckoutFlow: false,
//           selectedProductForCheckout: null,
//           checkoutStep: "select_product"
//         },
//         toolResult: {
//           success: true,
//           isCheckoutCancelled: true,
//           message: "Checkout cancelled. Is there anything else I can help you with?"
//         }
//       };
//     }
    
//     if (toolCall.name === "processCheckout") {
//       // Actual checkout implementation
//       try {
//         // Create draft order
//         const checkoutResult = await createDraftOrderAndInvoice(
//           toolCall.payload.productId,
//           shopContext,
//           session
//         );
        
//         return {
//           ...state,
//           purchaseContext: {
//             isCheckoutFlow: false,
//             selectedProductForCheckout: null,
//             checkoutStep: "select_product"
//           },
//           toolResult: {
//             success: true,
//             isCheckoutComplete: true,
//             orderDetails: checkoutResult,
//             message: `✅ Checkout successful!\n\nOrder Number: ${checkoutResult.orderNumber || "N/A"}\nTotal: $${checkoutResult.total || "N/A"}\n\nYou'll receive a confirmation email shortly. Thank you!`
//           }
//         };
//       } catch (error) {
//         return {
//           ...state,
//           toolResult: {
//             success: false,
//             error: error.message,
//             message: "Sorry, there was an error processing your checkout. Please try again."
//           }
//         };
//       }
//     }
    
//     // NEW: Handle greeting tool
//     if (toolCall.name === "greetUser") {
//       return {
//         ...state,
//         toolResult: {
//           success: true,
//           isGreeting: true,
//           message: toolCall.payload.message,
//           shopName: toolCall.payload.userName || shopContext.name
//         }
//       };
//     }
    
//     // Execute regular tools
//     switch (toolCall.name) {
//       case "getShopifyFAQs":
//         const faqs = await getShopifyFAQs(toolCall.payload.topic, shopContext);
//         return { ...state, toolResult: faqs };
        
//       case "searchShopifyProducts":
//         const searchResult = await searchShopifyProducts(
//           toolCall.payload.query || "",
//           shopContext,
//           session
//         );
        
//         if (searchResult.success && searchResult.products?.length > 0) {
//           return {
//             ...state,
//             toolResult: searchResult,
//             lastShownProducts: searchResult.products.slice(0, 10)
//           };
//         }
//         return {
//           ...state,
//           toolResult: {
//             success: false,
//             error: "No products found",
//             products: []
//           }
//         };
        
//       case "resolveProduct":
//         const resolved = await resolveProduct(state.userInput, {
//           lastShownProducts: state.lastShownProducts,
//           selectedProductId: state.selectedProductId,
//           shopContext,
//           session
//         });
        
//         if (resolved.type === "single") {
//           const details = await getProductDetails(
//             resolved.product.handle || resolved.product.id,
//             shopContext,
//             session
//           );
//           return {
//             ...state,
//             toolResult: details,
//             selectedProductId: resolved.product.id,
//             lastShownProducts: [resolved.product]
//           };
//         } else if (resolved.type === "multiple") {
//           return {
//             ...state,
//             toolResult: resolved,
//             lastShownProducts: resolved.products.map(p => p.product).slice(0, 6)
//           };
//         } else {
//           const fallback = await searchShopifyProducts("", shopContext, session);
//           return {
//             ...state,
//             toolResult: fallback,
//             lastShownProducts: fallback.products || []
//           };
//         }
        
//       case "getProductDetails":
//         const details = await getProductDetails(
//           toolCall.payload.productHandle,
//           shopContext,
//           session
//         );
//         return {
//           ...state,
//           toolResult: details,
//           selectedProductId: toolCall.payload.productHandle
//         };
        
//       case "trackShopifyOrder":
//         const orderResult = await trackShopifyOrder(
//           toolCall.payload.orderNumber,
//           null,
//           shopContext,
//           session
//         );
//         return { ...state, toolResult: orderResult };
        
//       default:
//         console.warn(`⚠️ Unknown tool: ${toolCall.name}`);
//         return state;
//     }
//   } catch (error) {
//     console.error(`❌ [EXECUTE] Error: ${error.message}`);
//     return {
//       ...state,
//       toolResult: {
//         success: false,
//         error: error.message,
//         friendlyError: "Sorry, I encountered an error. Please try again."
//       }
//     };
//   }
// }

// /* =========================
//    4️⃣ RESPONSE HANDLING FOR CHECKOUT CLARIFICATION
// ========================= */
// async function generateResponseNode(state) {
//   const { messages, toolResult, intent, needsIntentClarification } = state;
  
//   console.log(`💬 [RESPONSE] Intent: ${intent}, Tool success: ${toolResult?.success}`);
  
//   // Handle checkout flow responses
//   if (toolResult?.needsCheckoutClarification) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   if (toolResult?.needsCheckoutConfirmation) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   if (toolResult?.isCheckoutSelection) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   if (toolResult?.isCheckoutComplete) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   if (toolResult?.isCheckoutCancelled) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle greeting response
//   if (toolResult?.isGreeting) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle clarification needs
//   if (needsIntentClarification || toolResult?.needsClarification) {
//     const reply = toolResult?.message || "Could you please clarify what you're looking for?";
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle order number request
//   if (toolResult?.needsOrderNumber) {
//     return {
//       ...state,
//       reply: toolResult.message,
//       messages: [...messages, { role: "assistant", content: toolResult.message }]
//     };
//   }
  
//   // Handle tool errors
//   if (toolResult?.error || (toolResult && !toolResult.success)) {
//     const errorMsg = toolResult.friendlyError || toolResult.error || "Operation failed";
//     let reply = "";
    
//     if (errorMsg.includes("Product not found") || errorMsg.includes("No products found")) {
//       reply = `I couldn't find any products. Could you try:\n1. Being more specific\n2. Ask me to show all products\n3. Browse by category`;
//     } else if (errorMsg.includes("Order not found")) {
//       reply = `Order not found. Please check your order number and try again.`;
//     } else {
//       reply = `I encountered an issue: ${errorMsg}\n\nPlease try again.`;
//     }
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle FAQ response
//   if (toolResult?.faqs) {
//     const faqText = toolResult.faqs.map((faq, i) => 
//       `**${faq.question}**\n${faq.answer}\n`
//     ).join("\n");
    
//     const reply = `Here are some frequently asked questions:\n\n${faqText}\n\nNeed help with anything specific?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle product list
//   if (toolResult?.products && toolResult.products.length > 0) {
//     if (toolResult.products.length === 1) {
//       const p = toolResult.products[0];
//       const reply = `**${p.title}**\n${p.description ? `${p.description.substring(0, 150)}...\n` : ''}${p.price ? `Price: $${p.price}\n` : ''}${p.inventory ? `Stock: ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nNeed more details?`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     } else {
//       const productList = toolResult.products.slice(0, 6).map((p, i) => 
//         `${i + 1}. **${p.title}**${p.price ? ` - $${p.price}` : ''}`
//       ).join("\n");
      
//       const reply = `I found ${toolResult.count || toolResult.products.length} products:\n\n${productList}\n\nSelect a number (1, 2, 3, etc.) for details.`;
      
//       return {
//         ...state,
//         reply,
//         messages: [...messages, { role: "assistant", content: reply }]
//       };
//     }
//   }
  
//   // Handle product details
//   if (toolResult?.product) {
//     const p = toolResult.product;
//     const reply = `**${p.title}**\n\n${p.description || 'No description'}\n\n${p.price ? `**Price:** $${p.price}\n` : ''}${p.vendor ? `**Brand:** ${p.vendor}\n` : ''}${p.type ? `**Type:** ${p.type}\n` : ''}${p.inventory !== undefined ? `**Stock:** ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nWant to purchase this or see other options?`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Handle order status
//   if (toolResult?.order) {
//     const o = toolResult.order;
//     const items = o.items?.map(item => 
//       `${item.quantity}x ${item.title} - $${item.price}`
//     ).join("\n") || "No items";
    
//     const reply = `**Order ${o.name}**\nStatus: ${o.status}\nDate: ${o.date ? new Date(o.date).toLocaleDateString() : 'N/A'}\nTotal: $${o.total}\n\n**Items:**\n${items}`;
    
//     return {
//       ...state,
//       reply,
//       messages: [...messages, { role: "assistant", content: reply }]
//     };
//   }
  
//   // Default fallback
//   const defaultReply = "How else can I help you today?";
//   return {
//     ...state,
//     reply: defaultReply,
//     messages: [...messages, { role: "assistant", content: defaultReply }]
//   };
// }

// /* =========================
//    BUILD GRAPH WITH SELF-CHECK LOOP
// ========================= */
// export function buildShopifyAgent() {
//   const graph = new StateGraph(ShopifyAgentState);

//   // Add nodes
//   graph.addNode("update_context", updateContext);
//   graph.addNode("classify_intent", classifyIntentNode);
//   graph.addNode("intent_self_check", intentSelfCheckNode);
//   graph.addNode("route_tool", routeToolNode);
//   graph.addNode("execute_tool", executeToolNode);
//   graph.addNode("generate_response", generateResponseNode);

//   // Add edges with self-check loop
//   graph.addEdge("update_context", "classify_intent");
//   graph.addEdge("classify_intent", "intent_self_check");
//   graph.addEdge("intent_self_check", "route_tool");
//   graph.addEdge("route_tool", "execute_tool");
//   graph.addEdge("execute_tool", "generate_response");
//   graph.addEdge("generate_response", END);

//   graph.setEntryPoint("update_context");

//   return graph.compile();
// }

// /* =========================
//    AGENT FACTORY
// ========================= */
// let agentInstance = null;

// export function createShopifyAgent(shopConfig) {
//   if (!agentInstance) {
//     agentInstance = buildShopifyAgent();
//   }
  
//   return {
//     async invoke(input, threadId) {
//       const state = {
//         userInput: input.message || input.userInput || "",
//         shopContext: {
//           domain: shopConfig.domain,
//           name: shopConfig.name || shopConfig.domain.replace('.myshopify.com', ''),
//           apiToken: shopConfig.accessToken,
//           apiVersion: shopConfig.apiVersion || "2024-01"
//         },
//         messages: input.messages || [],
//         lastShownProducts: input.lastShownProducts || [],
//         purchaseContext: input.purchaseContext || {
//           isCheckoutFlow: false,
//           selectedProductForCheckout: null,
//           checkoutStep: "select_product"
//         }
//       };
      
//       const config = {
//         configurable: {
//           thread_id: threadId || `thread_${Date.now()}`,
//           shop_id: shopConfig.domain
//         }
//       };
      
//       console.log(`🤖 [AGENT] Starting with ${state.messages.length} previous messages`);
//       return await agentInstance.invoke(state, { config });
//     }
//   };
// }

// export default {
//   buildShopifyAgent,
//   createShopifyAgent
// };



import { StateGraph, END, Annotation } from "@langchain/langgraph";
import { MemorySaver } from "@langchain/langgraph";

import {
  searchShopifyProducts,
  getProductDetails,
  trackShopifyOrder,
  createDraftOrderAndInvoice,
  getShopifyFAQs
} from "../services/shopify-tools.server.js";

import { resolveProduct } from "./shopify-product-resolver.js";
import { CallChat } from "../services/llm.server.js";

/* =========================
   ENHANCED STATE MODEL WITH INTENT TRACKING
========================= */
const ShopifyAgentState = Annotation.Root({
  messages: Annotation({
    value: (oldV, newV) => [...(oldV || []), ...(newV || [])],
    default: () => []
  }),

  userInput: Annotation({ value: (_o, v) => v, default: () => "" }),
  
  shopContext: Annotation({
    value: (_o, v) => v,
    default: () => ({
      domain: "",
      name: "",
      apiToken: "",
      apiVersion: "2024-01"
    })
  }),

  // Memory fields
  lastShownProducts: Annotation({
    value: (_o, v) => v,
    default: () => []
  }),

  selectedProductId: Annotation({
    value: (_o, v) => v,
    default: () => null
  }),

  // Purchase context tracking
  purchaseContext: Annotation({
    value: (_o, v) => v,
    default: () => ({
      isCheckoutFlow: false,
      selectedProductForCheckout: null,
      checkoutStep: "select_product"
    })
  }),

  // NEW: Conversation context tracking
  conversationContext: Annotation({
    value: (_o, v) => v,
    default: () => ({
      lastQuestion: null,
      pendingAction: null,
      awaitingConfirmation: false,
      checkoutProduct: null,
      step: "initial"
    })
  }),

  // Intent classification with history
  intent: Annotation({ 
    value: (_o, v) => v, 
    default: () => "unknown"
  }),
  
  previousIntent: Annotation({
    value: (_o, v) => v,
    default: () => null
  }),
  
  intentConfidence: Annotation({
    value: (_o, v) => v,
    default: () => "low"
  }),
  
  entities: Annotation({
    value: (_o, v) => v,
    default: () => ({})
  }),

  // Tool execution chain
  toolCall: Annotation({
    value: (_o, v) => v,
    default: () => ({ name: null, payload: {} })
  }),

  toolResult: Annotation({
    value: (_o, v) => v,
    default: () => null
  }),

  // Response
  reply: Annotation({
    value: (_o, v) => v,
    default: () => ""
  }),

  // Intent self-check state
  needsIntentClarification: Annotation({
    value: (_o, v) => v,
    default: () => false
  }),

  clarificationQuestion: Annotation({
    value: (_o, v) => v,
    default: () => ""
  })
});

/* =========================
   UPDATE CONTEXT WITH CONVERSATION TRACKING
========================= */
async function updateContext(state) {
  console.log(`📝 [AGENT] User: "${state.userInput.substring(0, 50)}..."`);
  
  // Track if this is a response to a specific question
  const isResponseToQuestion = state.conversationContext?.awaitingConfirmation;
  const pendingAction = state.conversationContext?.pendingAction;
  
  console.log(`💭 [CONTEXT] Last question: ${state.conversationContext?.lastQuestion?.substring(0, 50) || 'none'}`);
  console.log(`💭 [CONTEXT] Pending action: ${pendingAction || 'none'}`);
  console.log(`💭 [CONTEXT] Awaiting confirmation: ${isResponseToQuestion}`);
  
  return {
    ...state,
    messages: [
      ...state.messages,
      { 
        role: "user", 
        content: state.userInput
      }
    ],
    previousIntent: state.intent
  };
}

/* =========================
   1️⃣ INTENT SELF-CHECK LOOP (ANTI-MISTAKE GUARD)
========================= */
async function classifyIntentNode(state) {
  const input = state.userInput.toLowerCase().trim();
  console.log(`🎯 [INTENT] Input: "${input}", Last shown: ${state.lastShownProducts?.length || 0}`);
  
  // Check if we're in a confirmation flow first
  if (state.conversationContext?.awaitingConfirmation) {
    console.log(`🔍 [INTENT] In confirmation flow, checking for yes/no response`);
    const confirmationIntent = analyzeConfirmationResponse(input, state);
    if (confirmationIntent) {
      console.log(`✅ [INTENT] Confirmation response detected: ${confirmationIntent}`);
      return {
        ...state,
        intent: confirmationIntent,
        entities: {},
        intentConfidence: "high",
        needsIntentClarification: false
      };
    }
  }
  
  // PHASE 1: DIRECT PATTERN MATCHING (HIGH CONFIDENCE)
  const directMatch = await directIntentClassification(input, state);
  if (directMatch.confidence === "high") {
    console.log(`✅ [INTENT] Direct match: ${directMatch.intent} (${directMatch.confidence})`);
    return {
      ...state,
      intent: directMatch.intent,
      entities: directMatch.entities,
      intentConfidence: directMatch.confidence,
      needsIntentClarification: false
    };
  }
  
  // PHASE 2: LLM CLASSIFICATION WITH SELF-CHECK
  const llmResult = await llmIntentClassificationWithSelfCheck(input, state);
  
  // PHASE 3: INTENT VERIFICATION & SELF-CORRECTION
  const verifiedIntent = await verifyAndSelfCorrectIntent(llmResult, directMatch, state);
  
  return {
    ...state,
    intent: verifiedIntent.intent,
    entities: verifiedIntent.entities,
    intentConfidence: verifiedIntent.confidence,
    needsIntentClarification: verifiedIntent.needsClarification || false,
    clarificationQuestion: verifiedIntent.clarificationQuestion || ""
  };
}

/* =========================
   ANALYZE CONFIRMATION RESPONSE
========================= */
function analyzeConfirmationResponse(input, state) {
  const pendingAction = state.conversationContext?.pendingAction;
  
  if (/^(yes|yeah|yep|sure|ok|go ahead|proceed|do it|confirm|accept)$/i.test(input)) {
    // Yes response to checkout confirmation
    if (pendingAction === "checkout_confirmation") {
      return "place_order";
    }
    // Yes response to purchase inquiry
    if (pendingAction === "purchase_inquiry") {
      return "place_order";
    }
    // Yes response to general question
    return "follow_up";
  }
  
  if (/^(no|nope|nah|cancel|stop|nevermind|decline)$/i.test(input)) {
    // No response - cancel current action
    return "follow_up";
  }
  
  return null;
}

/* =========================
   DIRECT INTENT CLASSIFICATION (RULE-BASED)
========================= */
async function directIntentClassification(input, state) {
  const patterns = {
    "follow_up": [
      { pattern: /^\d+$/, condition: () => state.lastShownProducts?.length > 0 },
      { pattern: /\b(this|that|it|these|those)\s+(one|product|item)\b/i, condition: () => true },
      { pattern: /\b(the\s+(first|second|third|1st|2nd|3rd))\b/i, condition: () => true },
      { pattern: /\b(describe\s+more|tell\s+me\s+more|more\s+details|more\s+about)\b/i, condition: () => state.lastShownProducts?.length > 0 }
    ],
    
    "greeting": [
      { pattern: /^(hi+|hello+|hey+|greetings|good\s+(morning|afternoon))$/i, condition: () => true },
      { pattern: /^hlo+$/i, condition: () => true },
      { pattern: /^h[iy]+$/i, condition: () => true },
      { pattern: /^he+llo+$/i, condition: () => true }
    ],
    
    "faq": [
      { pattern: /\b(faq|frequently asked|questions and answers)\b/i, condition: () => true },
      { pattern: /\b(return policy|shipping policy|refund policy|privacy policy)\b/i, condition: () => true },
      { pattern: /\b(help|support|customer service)\b/i, condition: () => true }
    ],
    
    "order_status": [
      { pattern: /\b(track\s+my\s+order|order\s+status|where\s+is\s+my\s+order)\b/i, condition: () => true },
      { pattern: /#\d+/, condition: () => true },
      { pattern: /\border\s+#?\d+\b/i, condition: () => true }
    ],
    
    "list_products": [
      { pattern: /\b(list\s+products|show\s+products|display\s+products)\b/i, condition: () => true },
      { pattern: /\b(show\s+me\s+(all|everything)|all\s+products)\b/i, condition: () => true },
      { pattern: /\b(what\s+do\s+you\s+have|available\s+items)\b/i, condition: () => true }
    ],
    
    "product_count": [
      { pattern: /\b(how\s+many\s+products|total\s+count|number\s+of\s+items)\b/i, condition: () => true }
    ],
    
    "price_check": [
      { pattern: /\b(how\s+much|price\s+of|cost\s+of)\b/i, condition: () => true },
      { pattern: /\$\d+/, condition: () => true }
    ],
    
    "place_order": [
      { pattern: /\b(buy\s+now|purchase|checkout|add\s+to\s+cart|place\s+order)\b/i, condition: () => true },
      { pattern: /\b(i\s+want\s+to\s+buy|i'd\s+like\s+to\s+purchase)\b/i, condition: () => true }
    ],
    
    "recommendations": [
      { pattern: /\b(recommend|suggest|what's\s+good|best\s+product)\b/i, condition: () => true }
    ]
  };

  for (const [intent, patternList] of Object.entries(patterns)) {
    for (const { pattern, condition } of patternList) {
      if (pattern.test(input) && condition()) {
        return {
          intent,
          entities: extractEntities(intent, input, state),
          confidence: "high"
        };
      }
    }
  }

  const productKeywords = /\b(jacket|laptop|camera|mouse|keyboard|shoes|shirt|phone)\b/i;
  if (productKeywords.test(input)) {
    return {
      intent: "product_search",
      entities: extractEntities("product_search", input, state),
      confidence: "medium"
    };
  }

  return {
    intent: "unknown",
    entities: {},
    confidence: "low"
  };
}

/* =========================
   LLM CLASSIFICATION WITH SELF-CHECK
========================= */
async function llmIntentClassificationWithSelfCheck(input, state) {
  const prompt = `
# INTENT CLASSIFICATION WITH SELF-VERIFICATION
# Critical: This classification controls tool execution. Be 100% accurate.

USER QUERY: "${state.userInput}"

## CONTEXT:
- Previously shown products: ${state.lastShownProducts.map((p, i) => `${i+1}. ${p.title}`).join(", ")}
- Previous intent: ${state.previousIntent || "none"}
- In checkout flow: ${state.purchaseContext?.isCheckoutFlow ? "Yes" : "No"}
- Conversation context: ${state.conversationContext?.awaitingConfirmation ? `Awaiting confirmation for: ${state.conversationContext.pendingAction}` : "No pending confirmation"}

## IMPORTANT: Check for confirmation responses first!
If the user is responding to a yes/no question, classify accordingly:
1. "yes", "yeah", "yep", "sure" → place_order (if checkout question) or follow_up
2. "no", "nope", "nah" → follow_up (cancel/decline)

## SELF-CHECK RULES (VERIFY BEFORE ANSWERING):
1. Is this a response to "Would you like to proceed with checkout?" → MUST be place_order for "yes"
2. Is this a response to "Want to purchase this?" → MUST be place_order for "yes"
3. Is the query purely numeric? → MUST be follow_up if products were shown
4. Does it contain pronouns? → MUST be follow_up if context exists
5. Does it ask "how many"? → MUST be product_count
6. Does it contain "show me" + product? → MUST be list_products
7. Does it mention order tracking? → MUST be order_status
8. Does it ask about policies/help? → MUST be faq
9. Does it mention buying? → MUST be place_order
10. Does it ask for recommendations? → MUST be recommendations
11. Is it a simple greeting? → MUST be greeting

## INTENT OPTIONS:
- follow_up: References, numbers, yes/no responses to non-checkout questions
- greeting: Simple hello/hii
- faq: Questions about policies, help
- order_status: Order tracking
- list_products: Requests to show/browse products
- product_count: Asking how many
- price_check: Price inquiries
- place_order: Purchase intent (including "yes" to checkout questions)
- recommendations: Asking for suggestions
- product_search: Looking for specific products
- product_details: Asking about product details
- other: Everything else

## OUTPUT FORMAT:
{
  "intent": "selected_intent",
  "entities": {},
  "confidence": "high|medium|low",
  "reasoning": "Brief explanation",
  "needs_clarification": true|false,
  "clarification_question": "Question if clarification needed"
}
`;

  try {
    const raw = await CallChat(prompt);
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      console.log(`🤖 [INTENT-LLM] Result: ${parsed.intent} (${parsed.confidence}) - ${parsed.reasoning}`);
      return parsed;
    }
  } catch (err) {
    console.error("❌ [INTENT-LLM] Error:", err.message);
  }

  return {
    intent: "unknown",
    entities: {},
    confidence: "low",
    reasoning: "LLM classification failed",
    needs_clarification: true,
    clarification_question: "I'm not sure what you're asking. Could you please clarify?"
  };
}

/* =========================
   INTENT VERIFICATION & SELF-CORRECTION
========================= */
async function verifyAndSelfCorrectIntent(llmResult, directResult, state) {
  const { intent: llmIntent, confidence: llmConfidence } = llmResult;
  const { intent: directIntent, confidence: directConfidence } = directResult;

  // Special handling for confirmation responses
  if (state.conversationContext?.awaitingConfirmation) {
    const input = state.userInput.toLowerCase();
    if (/^(yes|yeah|yep)/i.test(input) && state.conversationContext.pendingAction === "checkout_confirmation") {
      console.log(`✅ [VERIFY] Confirming checkout with "yes" response`);
      return {
        intent: "place_order",
        entities: {},
        confidence: "high",
        needsClarification: false
      };
    }
  }

  if (directConfidence === "high") {
    console.log(`✅ [VERIFY] Using direct pattern: ${directIntent} over LLM: ${llmIntent}`);
    return {
      intent: directIntent,
      entities: directResult.entities,
      confidence: "high",
      needsClarification: false
    };
  }

  const criticalMismatches = detectCriticalMismatch(llmIntent, directIntent, state);
  if (criticalMismatches.needsCorrection) {
    console.log(`⚠️ [VERIFY] Critical mismatch detected! Correcting to: ${criticalMismatches.correctIntent}`);
    return {
      intent: criticalMismatches.correctIntent,
      entities: {},
      confidence: "high",
      needsClarification: false
    };
  }

  if (llmIntent === "greeting" && llmConfidence === "high") {
    console.log(`✅ [VERIFY] Trusting LLM for greeting with high confidence`);
    return {
      intent: "greeting",
      entities: {},
      confidence: "high",
      needsClarification: false
    };
  }

  if (llmConfidence === "low") {
    const clarification = generateClarificationQuestion(llmIntent, state);
    console.log(`❓ [VERIFY] LLM low confidence, asking: ${clarification}`);
    return {
      intent: "unknown",
      entities: {},
      confidence: "low",
      needsClarification: true,
      clarificationQuestion: clarification
    };
  }

  if (directConfidence === "low" && (llmConfidence === "medium" || llmConfidence === "high")) {
    console.log(`✅ [VERIFY] Using LLM result (${llmIntent}) despite low direct confidence`);
    return {
      intent: llmIntent,
      entities: llmResult.entities,
      confidence: llmConfidence,
      needsClarification: llmResult.needs_clarification || false,
      clarificationQuestion: llmResult.clarification_question || ""
    };
  }

  return {
    intent: llmIntent,
    entities: llmResult.entities,
    confidence: llmConfidence,
    needsClarification: llmResult.needs_clarification || false,
    clarificationQuestion: llmResult.clarification_question || ""
  };
}

/* =========================
   CRITICAL MISMATCH DETECTION
========================= */
function detectCriticalMismatch(llmIntent, directIntent, state) {
  const input = state.userInput.toLowerCase();
  
  if (/^\d+$/.test(input) && state.lastShownProducts?.length > 0) {
    if (llmIntent !== "follow_up") {
      return {
        needsCorrection: true,
        correctIntent: "follow_up",
        reason: "Pure number after products shown must be follow_up"
      };
    }
  }

  if (/\btrack.*order|order.*status\b/i.test(input) && llmIntent !== "order_status") {
    return {
      needsCorrection: true,
      correctIntent: "order_status",
      reason: "Order tracking keywords must be order_status"
    };
  }

  if (/\bfaq\b/i.test(input) && llmIntent !== "faq") {
    return {
      needsCorrection: true,
      correctIntent: "faq",
      reason: "FAQ keyword must be faq intent"
    };
  }

  if (/\bshow me\b.*\b(jacket|laptop|camera|product)\b/i.test(input) && llmIntent !== "list_products") {
    return {
      needsCorrection: true,
      correctIntent: "list_products",
      reason: "'Show me [product]' must be list_products"
    };
  }

  return { needsCorrection: false };
}

/* =========================
   CLARIFICATION QUESTION GENERATOR
========================= */
function generateClarificationQuestion(intent, state) {
  const questions = {
    "product_search": "What specific product are you looking for?",
    "list_products": "Would you like me to show you all products or a specific category?",
    "product_details": "Which product would you like details about?",
    "price_check": "Which product's price would you like to know?",
    "order_status": "What's your order number?",
    "faq": "What would you like help with? (returns, shipping, policies, etc.)",
    "place_order": "Which product would you like to purchase?",
    "recommendations": "What type of product are you interested in?",
    "unknown": "I'm not sure what you're asking. Could you please clarify?"
  };

  return questions[intent] || "Could you please clarify what you're looking for?";
}

/* =========================
   ENTITY EXTRACTION
========================= */
function extractEntities(intent, input, state) {
  const entities = {};
  
  switch (intent) {
    case "follow_up":
      const numMatch = input.match(/^\d+$/);
      if (numMatch) {
        entities.selected_index = parseInt(numMatch[0]);
      }
      break;
      
    case "order_status":
      const orderMatch = input.match(/#?(\d+)/);
      if (orderMatch) {
        entities.order_number = orderMatch[1];
      }
      break;
      
    case "product_search":
    case "product_details":
      const productKeywords = ["jacket", "laptop", "camera", "mouse", "keyboard"];
      for (const keyword of productKeywords) {
        if (input.toLowerCase().includes(keyword)) {
          entities.product_name = keyword;
          break;
        }
      }
      break;
  }
  
  return entities;
}

/* =========================
   2️⃣ APPLY SELF-CHECK AFTER CLASSIFICATION
========================= */
async function intentSelfCheckNode(state) {
  console.log(`🔍 [SELF-CHECK] Verifying intent: ${state.intent} (confidence: ${state.intentConfidence})`);
  
  // Check if we're in a confirmation flow
  if (state.conversationContext?.awaitingConfirmation) {
    const confirmationResponse = handleConfirmationResponse(state);
    if (confirmationResponse) {
      return confirmationResponse;
    }
  }
  
  if (state.needsIntentClarification) {
    console.log(`❓ [SELF-CHECK] Needs clarification, asking: ${state.clarificationQuestion}`);
    return {
      ...state,
      toolCall: { name: "askForClarification", payload: { question: state.clarificationQuestion } }
    };
  }
  
  const validation = validateIntentAgainstInput(state.intent, state.userInput, state);
  
  if (!validation.valid) {
    console.log(`⚠️ [SELF-CHECK] Intent validation failed: ${validation.reason}`);
    
    const correctedIntent = autoCorrectIntent(validation.reason, state);
    if (correctedIntent) {
      console.log(`✅ [SELF-CHECK] Auto-corrected to: ${correctedIntent}`);
      return {
        ...state,
        intent: correctedIntent,
        intentConfidence: "high",
        toolCall: routeToolBasedOnIntent(correctedIntent, state)
      };
    }
    
    const clarification = generateClarificationQuestion(state.intent, state);
    return {
      ...state,
      needsIntentClarification: true,
      clarificationQuestion: clarification,
      toolCall: { name: "askForClarification", payload: { question: clarification } }
    };
  }
  
  console.log(`✅ [SELF-CHECK] Intent validated: ${state.intent}`);
  return {
    ...state,
    toolCall: routeToolBasedOnIntent(state.intent, state)
  };
}

/* =========================
   HANDLE CONFIRMATION RESPONSES
========================= */
function handleConfirmationResponse(state) {
  const input = state.userInput.toLowerCase().trim();
  const pendingAction = state.conversationContext?.pendingAction;
  const checkoutProduct = state.conversationContext?.checkoutProduct;
  
  console.log(`✅ [CONFIRMATION] Handling response: "${input}" to action: ${pendingAction}`);
  
  // Handle "yes" responses
  if (/^(yes|yeah|yep|sure|ok|go ahead|proceed|do it)$/i.test(input)) {
    switch (pendingAction) {
      case "checkout_confirmation":
        if (checkoutProduct) {
          console.log(`🛒 [CONFIRMATION] Proceeding with checkout for: ${checkoutProduct.title || checkoutProduct.id}`);
          return {
            ...state,
            conversationContext: {
              ...state.conversationContext,
              awaitingConfirmation: false,
              pendingAction: null
            },
            toolCall: {
              name: "processCheckout",
              payload: { productId: checkoutProduct.id || checkoutProduct }
            }
          };
        }
        break;
        
      case "purchase_inquiry":
        console.log(`🛒 [CONFIRMATION] Starting purchase flow`);
        return {
          ...state,
          conversationContext: {
            ...state.conversationContext,
            awaitingConfirmation: false,
            pendingAction: null
          },
          toolCall: {
            name: "initiateCheckout",
            payload: { products: state.lastShownProducts?.slice(0, 3) || [] }
          }
        };
    }
  }
  
  // Handle "no" responses
  if (/^(no|nope|nah|cancel|stop|nevermind)$/i.test(input)) {
    console.log(`❌ [CONFIRMATION] Cancelling action: ${pendingAction}`);
    return {
      ...state,
      conversationContext: {
        ...state.conversationContext,
        awaitingConfirmation: false,
        pendingAction: null,
        checkoutProduct: null
      },
      toolCall: {
        name: "cancelCheckout",
        payload: {}
      }
    };
  }
  
  return null;
}

/* =========================
   INTENT VALIDATION
========================= */
function validateIntentAgainstInput(intent, input, state) {
  const lowerInput = input.toLowerCase();
  
  const validationRules = {
    "follow_up": {
      condition: () => state.lastShownProducts?.length > 0 || state.purchaseContext?.isCheckoutFlow,
      failReason: "No products shown previously for follow-up"
    },
    "order_status": {
      condition: () => /\btrack|order|#\d+/.test(lowerInput),
      failReason: "Input doesn't mention order tracking"
    },
    "faq": {
      condition: () => /\bfaq|policy|help|support/.test(lowerInput),
      failReason: "Input doesn't mention FAQ or policies"
    },
    "list_products": {
      condition: () => /\bshow|list|display|view/.test(lowerInput) && /\bproduct|item/.test(lowerInput),
      failReason: "Input doesn't request to show/list products"
    },
    "greeting": {
      condition: () => /^(hi|hello|hey|greetings)/i.test(lowerInput.trim()),
      failReason: "Input doesn't appear to be a greeting"
    }
  };
  
  if (validationRules[intent]) {
    const { condition, failReason } = validationRules[intent];
    return {
      valid: condition(),
      reason: condition() ? "" : failReason
    };
  }
  
  return { valid: true, reason: "" };
}

/* =========================
   INTENT AUTO-CORRECTION
========================= */
function autoCorrectIntent(failReason, state) {
  const input = state.userInput.toLowerCase();
  
  if (failReason.includes("No products shown")) {
    if (/\bjacket|laptop|camera\b/.test(input)) {
      return "product_search";
    }
    if (/\bshow|list\b/.test(input)) {
      return "list_products";
    }
  }
  
  if (failReason.includes("doesn't mention order tracking")) {
    if (/^\d+$/.test(input)) {
      return state.lastShownProducts?.length > 0 ? "follow_up" : "unknown";
    }
  }
  
  if (failReason.includes("doesn't request to show/list")) {
    if (/\bjacket|laptop|camera\b/.test(input)) {
      return "product_search";
    }
  }
  
  return null;
}

/* =========================
   3️⃣ ZERO-MISTAKE CHECKOUT ROUTING
========================= */
function routeToolBasedOnIntent(intent, state) {
  console.log(`🔄 [ROUTING] Intent: ${intent}`);
  
  const { entities, lastShownProducts, userInput, purchaseContext } = state;
  
  if (purchaseContext.isCheckoutFlow) {
    return handleCheckoutFlowRouting(intent, state);
  }
  
  const routingTable = {
    "follow_up": () => {
      if (entities.selected_index && lastShownProducts?.length >= entities.selected_index) {
        const product = lastShownProducts[entities.selected_index - 1];
        return {
          name: "getProductDetails",
          payload: { productHandle: product.handle || product.id }
        };
      }
      
      if (/\b(this|that|it)\b/i.test(userInput) && lastShownProducts?.length > 0) {
        const product = lastShownProducts[0];
        return {
          name: "getProductDetails",
          payload: { productHandle: product.handle || product.id }
        };
      }
      
      return {
        name: "searchShopifyProducts",
        payload: { query: "" }
      };
    },
    
    "faq": () => ({
      name: "getShopifyFAQs",
      payload: { topic: "general" }
    }),
    
    "order_status": () => {
      if (entities.order_number) {
        return {
          name: "trackShopifyOrder",
          payload: { orderNumber: entities.order_number }
        };
      }
      return {
        name: "askForOrderNumber",
        payload: {}
      };
    },
    
    "list_products": () => ({
      name: "searchShopifyProducts",
      payload: { query: "", limit: 20 }
    }),
    
    "product_count": () => ({
      name: "searchShopifyProducts",
      payload: { query: "", limit: 100 }
    }),
    
    "product_search": () => ({
      name: "resolveProduct",
      payload: { query: userInput }
    }),
    
    "product_details": () => ({
      name: "resolveProduct",
      payload: { query: userInput }
    }),
    
    "price_check": () => ({
      name: "resolveProduct",
      payload: { query: userInput }
    }),
    
    "recommendations": () => ({
      name: "searchShopifyProducts",
      payload: { query: "", limit: 10 }
    }),
    
    "place_order": () => {
      const productMatch = userInput.match(/\b(jacket|laptop|camera|mouse|keyboard|phone|shoes|shirt)\b/i);
      if (productMatch && lastShownProducts?.length > 0) {
        const productName = productMatch[0].toLowerCase();
        const matchingProduct = lastShownProducts.find(p => 
          p.title.toLowerCase().includes(productName)
        );
        
        if (matchingProduct) {
          return {
            name: "selectProductForCheckout",
            payload: { 
              productId: matchingProduct.id,
              productHandle: matchingProduct.handle || matchingProduct.id
            }
          };
        }
      }
      
      if (lastShownProducts?.length > 0) {
        return {
          name: "initiateCheckout",
          payload: { products: lastShownProducts.slice(0, 3) }
        };
      }
      
      return {
        name: "searchShopifyProducts",
        payload: { query: "" }
      };
    },
    
    "greeting": () => ({
      name: "greetUser",
      payload: { 
        message: "Hello! Welcome to our store. How can I help you today?",
        userName: state.shopContext.name || "customer"
      }
    }),
    
    "unknown": () => ({
      name: "askForClarification",
      payload: { question: "I'm not sure what you're looking for. Could you please clarify?" }
    })
  };
  
  const routeFunction = routingTable[intent] || routingTable["unknown"];
  return routeFunction();
}

/* =========================
   CHECKOUT FLOW ROUTING
========================= */
function handleCheckoutFlowRouting(intent, state) {
  const { purchaseContext, entities, lastShownProducts, userInput } = state;
  
  console.log(`🛒 [CHECKOUT-FLOW] Step: ${purchaseContext.checkoutStep}, Intent: ${intent}`);
  
  switch (purchaseContext.checkoutStep) {
    case "select_product":
      if (intent === "follow_up" && entities.selected_index) {
        const product = lastShownProducts[entities.selected_index - 1];
        return {
          name: "selectProductForCheckout",
          payload: { 
            productIndex: entities.selected_index - 1,
            productId: product.id,
            productHandle: product.handle || product.id
          }
        };
      }
      
      if (intent === "place_order" || /^\s*(yes|yeah|yep|please|ok|go ahead)\s*$/i.test(userInput)) {
        if (purchaseContext.selectedProductForCheckout) {
          return {
            name: "confirmCheckout",
            payload: { productId: purchaseContext.selectedProductForCheckout }
          };
        }
      }
      
      return {
        name: "checkoutClarification",
        payload: { 
          products: lastShownProducts.slice(0, 3),
          message: "Which product would you like to purchase? Please select by number."
        }
      };
      
    case "confirm":
      if (intent === "place_order" || /^\s*(yes|yeah|yep|please|proceed|checkout|add to cart)\s*$/i.test(userInput)) {
        return {
          name: "processCheckout",
          payload: { productId: purchaseContext.selectedProductForCheckout }
        };
      }
      
      if (/^\s*(no|cancel|stop|nevermind)\s*$/i.test(userInput)) {
        return {
          name: "cancelCheckout",
          payload: {}
        };
      }
      
      return {
        name: "askForCheckoutConfirmation",
        payload: { productId: purchaseContext.selectedProductForCheckout }
      };
      
    default:
      return {
        name: "askForClarification",
        payload: { question: "What would you like to do?" }
      };
  }
}

/* =========================
   ROUTE TOOL NODE
========================= */
async function routeToolNode(state) {
  return state;
}

/* =========================
   EXECUTE TOOL WITH FALLBACKS
========================= */
async function executeToolNode(state) {
  const { toolCall, shopContext, lastShownProducts, purchaseContext } = state;
  
  if (!toolCall || !toolCall.name) {
    console.log("🛠️ [EXECUTE] No tool to execute");
    return state;
  }
  
  console.log(`🛠️ [EXECUTE] Tool: ${toolCall.name}`);
  
  try {
    const session = {
      shop: shopContext.domain,
      accessToken: shopContext.apiToken,
      apiVersion: shopContext.apiVersion
    };
    
    // Handle special tools first
    if (toolCall.name === "askForClarification") {
      return {
        ...state,
        toolResult: {
          success: false,
          needsClarification: true,
          message: toolCall.payload.question
        }
      };
    }
    
    if (toolCall.name === "askForOrderNumber") {
      return {
        ...state,
        toolResult: {
          success: false,
          needsOrderNumber: true,
          message: "Please provide your order number (e.g., #1001 or 1001)"
        }
      };
    }
    
    if (toolCall.name === "initiateCheckout") {
      const products = toolCall.payload.products || lastShownProducts.slice(0, 3);
      const productList = products.map((p, i) => `${i+1}. ${p.title}`).join("\n");
      return {
        ...state,
        purchaseContext: {
          ...purchaseContext,
          isCheckoutFlow: true,
          checkoutStep: "select_product"
        },
        toolResult: {
          success: false,
          needsCheckoutClarification: true,
          message: `I'd be happy to help you purchase! Which product would you like?\n${productList}\n\nPlease select by number (1, 2, 3, etc.).`
        }
      };
    }
    
    if (toolCall.name === "checkoutClarification") {
      const products = toolCall.payload.products || lastShownProducts.slice(0, 3);
      const productList = products.map((p, i) => `${i+1}. ${p.title}`).join("\n");
      return {
        ...state,
        toolResult: {
          success: false,
          needsCheckoutClarification: true,
          message: toolCall.payload.message || `Which product would you like to purchase?\n${productList}\n\nPlease select by number.`
        }
      };
    }
    
    if (toolCall.name === "selectProductForCheckout") {
      const productIndex = toolCall.payload.productIndex;
      const productId = toolCall.payload.productId;
      const productHandle = toolCall.payload.productHandle;
      
      let product;
      if (productIndex !== undefined && lastShownProducts[productIndex]) {
        product = lastShownProducts[productIndex];
      } else {
        const details = await getProductDetails(productHandle, shopContext, session);
        if (details.success && details.product) {
          product = details.product;
        }
      }
      
      if (product) {
        return {
          ...state,
          purchaseContext: {
            ...purchaseContext,
            isCheckoutFlow: true,
            checkoutStep: "confirm",
            selectedProductForCheckout: product.id
          },
          toolResult: {
            success: true,
            isCheckoutSelection: true,
            product: product,
            message: `Great choice! You've selected:\n\n**${product.title}**\nPrice: $${product.price || "N/A"}\n\nWould you like to proceed with checkout? (Yes/No)`
          }
        };
      }
      
      return {
        ...state,
        toolResult: {
          success: false,
          error: "Product not found",
          message: "I couldn't find that product. Please select from the list above."
        }
      };
    }
    
    if (toolCall.name === "confirmCheckout") {
      const productId = toolCall.payload.productId;
      
      return {
        ...state,
        purchaseContext: {
          isCheckoutFlow: false,
          selectedProductForCheckout: null,
          checkoutStep: "select_product"
        },
        toolResult: {
          success: true,
          isCheckoutComplete: true,
          message: `✅ Checkout successful! Your order has been placed.\n\nYou'll receive a confirmation email shortly.\n\nThank you for shopping with us!`
        }
      };
    }
    
    if (toolCall.name === "askForCheckoutConfirmation") {
      return {
        ...state,
        toolResult: {
          success: false,
          needsCheckoutConfirmation: true,
          message: "Would you like to proceed with checkout for this product? (Yes/No)"
        }
      };
    }
    
    if (toolCall.name === "cancelCheckout") {
      return {
        ...state,
        purchaseContext: {
          isCheckoutFlow: false,
          selectedProductForCheckout: null,
          checkoutStep: "select_product"
        },
        toolResult: {
          success: true,
          isCheckoutCancelled: true,
          message: "Checkout cancelled. Is there anything else I can help you with?"
        }
      };
    }
    
    if (toolCall.name === "processCheckout") {
      try {
        const checkoutResult = await createDraftOrderAndInvoice(
          toolCall.payload.productId,
          shopContext,
          session
        );
        
        return {
          ...state,
          purchaseContext: {
            isCheckoutFlow: false,
            selectedProductForCheckout: null,
            checkoutStep: "select_product"
          },
          toolResult: {
            success: true,
            isCheckoutComplete: true,
            orderDetails: checkoutResult,
            message: `✅ Checkout successful!\n\nOrder Number: ${checkoutResult.orderNumber || "N/A"}\nTotal: $${checkoutResult.total || "N/A"}\n\nYou'll receive a confirmation email shortly. Thank you!`
          }
        };
      } catch (error) {
        return {
          ...state,
          toolResult: {
            success: false,
            error: error.message,
            message: "Sorry, there was an error processing your checkout. Please try again."
          }
        };
      }
    }
    
    if (toolCall.name === "greetUser") {
      return {
        ...state,
        toolResult: {
          success: true,
          isGreeting: true,
          message: toolCall.payload.message,
          shopName: toolCall.payload.userName || shopContext.name
        }
      };
    }
    
    // Execute regular tools
    switch (toolCall.name) {
      case "getShopifyFAQs":
        const faqs = await getShopifyFAQs(toolCall.payload.topic, shopContext);
        return { ...state, toolResult: faqs };
        
      case "searchShopifyProducts":
        const searchResult = await searchShopifyProducts(
          toolCall.payload.query || "",
          shopContext,
          session
        );
        
        if (searchResult.success && searchResult.products?.length > 0) {
          return {
            ...state,
            toolResult: searchResult,
            lastShownProducts: searchResult.products.slice(0, 10)
          };
        }
        return {
          ...state,
          toolResult: {
            success: false,
            error: "No products found",
            products: []
          }
        };
        
      case "resolveProduct":
        const resolved = await resolveProduct(state.userInput, {
          lastShownProducts: state.lastShownProducts,
          selectedProductId: state.selectedProductId,
          shopContext,
          session
        });
        
        if (resolved.type === "single") {
          const details = await getProductDetails(
            resolved.product.handle || resolved.product.id,
            shopContext,
            session
          );
          return {
            ...state,
            toolResult: details,
            selectedProductId: resolved.product.id,
            lastShownProducts: [resolved.product]
          };
        } else if (resolved.type === "multiple") {
          return {
            ...state,
            toolResult: resolved,
            lastShownProducts: resolved.products.map(p => p.product).slice(0, 6)
          };
        } else {
          const fallback = await searchShopifyProducts("", shopContext, session);
          return {
            ...state,
            toolResult: fallback,
            lastShownProducts: fallback.products || []
          };
        }
        
      case "getProductDetails":
        const details = await getProductDetails(
          toolCall.payload.productHandle,
          shopContext,
          session
        );
        return {
          ...state,
          toolResult: details,
          selectedProductId: toolCall.payload.productHandle
        };
        
      case "trackShopifyOrder":
        const orderResult = await trackShopifyOrder(
          toolCall.payload.orderNumber,
          null,
          shopContext,
          session
        );
        return { ...state, toolResult: orderResult };
        
      default:
        console.warn(`⚠️ Unknown tool: ${toolCall.name}`);
        return state;
    }
  } catch (error) {
    console.error(`❌ [EXECUTE] Error: ${error.message}`);
    return {
      ...state,
      toolResult: {
        success: false,
        error: error.message,
        friendlyError: "Sorry, I encountered an error. Please try again."
      }
    };
  }
}

/* =========================
   4️⃣ RESPONSE HANDLING WITH CONTEXT SETTING
========================= */
async function generateResponseNode(state) {
  const { messages, toolResult, intent, needsIntentClarification } = state;
  
  console.log(`💬 [RESPONSE] Intent: ${intent}, Tool success: ${toolResult?.success}`);
  
  // Handle checkout selection (sets awaiting confirmation)
  if (toolResult?.isCheckoutSelection) {
    const reply = toolResult.message;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        ...state.conversationContext,
        lastQuestion: "Would you like to proceed with checkout?",
        pendingAction: "checkout_confirmation",
        awaitingConfirmation: true,
        checkoutProduct: toolResult.product
      }
    };
  }
  
  // Handle checkout confirmation request
  if (toolResult?.needsCheckoutConfirmation) {
    const reply = toolResult.message;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        ...state.conversationContext,
        lastQuestion: "Would you like to proceed with checkout for this product?",
        pendingAction: "checkout_confirmation",
        awaitingConfirmation: true,
        checkoutProduct: { id: toolResult.productId }
      }
    };
  }
  
  // Handle purchase initiation
  if (toolResult?.needsCheckoutClarification) {
    const reply = toolResult.message;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        ...state.conversationContext,
        lastQuestion: "Which product would you like to purchase?",
        pendingAction: "product_selection",
        awaitingConfirmation: false
      }
    };
  }
  
  // Handle product details with purchase option
  if (toolResult?.product && !toolResult?.isCheckoutSelection) {
    const p = toolResult.product;
    const reply = `**${p.title}**\n\n${p.description || 'No description'}\n\n${p.price ? `**Price:** $${p.price}\n` : ''}${p.vendor ? `**Brand:** ${p.vendor}\n` : ''}${p.type ? `**Type:** ${p.type}\n` : ''}${p.inventory !== undefined ? `**Stock:** ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nWant to purchase this or see other options?`;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        ...state.conversationContext,
        lastQuestion: "Want to purchase this or see other options?",
        pendingAction: "purchase_inquiry",
        awaitingConfirmation: false
      }
    };
  }
  
  // Handle checkout completion (clear context)
  if (toolResult?.isCheckoutComplete) {
    const reply = toolResult.message;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        lastQuestion: null,
        pendingAction: null,
        awaitingConfirmation: false,
        checkoutProduct: null,
        step: "initial"
      }
    };
  }
  
  // Handle checkout cancellation (clear context)
  if (toolResult?.isCheckoutCancelled) {
    const reply = toolResult.message;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        lastQuestion: null,
        pendingAction: null,
        awaitingConfirmation: false,
        checkoutProduct: null,
        step: "initial"
      }
    };
  }
  
  // Handle checkout flow responses
  if (toolResult?.needsCheckoutClarification) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  if (toolResult?.needsCheckoutConfirmation) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  if (toolResult?.isCheckoutComplete) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  if (toolResult?.isCheckoutCancelled) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  // Handle greeting response
  if (toolResult?.isGreeting) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  // Handle clarification needs
  if (needsIntentClarification || toolResult?.needsClarification) {
    const reply = toolResult?.message || "Could you please clarify what you're looking for?";
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }]
    };
  }
  
  // Handle order number request
  if (toolResult?.needsOrderNumber) {
    return {
      ...state,
      reply: toolResult.message,
      messages: [...messages, { role: "assistant", content: toolResult.message }]
    };
  }
  
  // Handle tool errors
  if (toolResult?.error || (toolResult && !toolResult.success)) {
    const errorMsg = toolResult.friendlyError || toolResult.error || "Operation failed";
    let reply = "";
    
    if (errorMsg.includes("Product not found") || errorMsg.includes("No products found")) {
      reply = `I couldn't find any products. Could you try:\n1. Being more specific\n2. Ask me to show all products\n3. Browse by category`;
    } else if (errorMsg.includes("Order not found")) {
      reply = `Order not found. Please check your order number and try again.`;
    } else {
      reply = `I encountered an issue: ${errorMsg}\n\nPlease try again.`;
    }
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }]
    };
  }
  
  // Handle FAQ response
  if (toolResult?.faqs) {
    const faqText = toolResult.faqs.map((faq, i) => 
      `**${faq.question}**\n${faq.answer}\n`
    ).join("\n");
    
    const reply = `Here are some frequently asked questions:\n\n${faqText}\n\nNeed help with anything specific?`;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }]
    };
  }
  
  // Handle product list
  if (toolResult?.products && toolResult.products.length > 0) {
    if (toolResult.products.length === 1) {
      const p = toolResult.products[0];
      const reply = `**${p.title}**\n${p.description ? `${p.description.substring(0, 150)}...\n` : ''}${p.price ? `Price: $${p.price}\n` : ''}${p.inventory ? `Stock: ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nNeed more details?`;
      
      return {
        ...state,
        reply,
        messages: [...messages, { role: "assistant", content: reply }]
      };
    } else {
      const productList = toolResult.products.slice(0, 6).map((p, i) => 
        `${i + 1}. **${p.title}**${p.price ? ` - $${p.price}` : ''}`
      ).join("\n");
      
      const reply = `I found ${toolResult.count || toolResult.products.length} products:\n\n${productList}\n\nSelect a number (1, 2, 3, etc.) for details.`;
      
      return {
        ...state,
        reply,
        messages: [...messages, { role: "assistant", content: reply }]
      };
    }
  }
  
  // Handle product details (without purchase option - already handled above)
  if (toolResult?.product && !toolResult?.isCheckoutSelection) {
    const p = toolResult.product;
    const reply = `**${p.title}**\n\n${p.description || 'No description'}\n\n${p.price ? `**Price:** $${p.price}\n` : ''}${p.vendor ? `**Brand:** ${p.vendor}\n` : ''}${p.type ? `**Type:** ${p.type}\n` : ''}${p.inventory !== undefined ? `**Stock:** ${p.inventory > 0 ? 'Available' : 'Out of stock'}\n` : ''}\nWant to purchase this or see other options?`;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }],
      conversationContext: {
        ...state.conversationContext,
        lastQuestion: "Want to purchase this or see other options?",
        pendingAction: "purchase_inquiry",
        awaitingConfirmation: false
      }
    };
  }
  
  // Handle order status
  if (toolResult?.order) {
    const o = toolResult.order;
    const items = o.items?.map(item => 
      `${item.quantity}x ${item.title} - $${item.price}`
    ).join("\n") || "No items";
    
    const reply = `**Order ${o.name}**\nStatus: ${o.status}\nDate: ${o.date ? new Date(o.date).toLocaleDateString() : 'N/A'}\nTotal: $${o.total}\n\n**Items:**\n${items}`;
    
    return {
      ...state,
      reply,
      messages: [...messages, { role: "assistant", content: reply }]
    };
  }
  
  // Default fallback
  const defaultReply = "How else can I help you today?";
  return {
    ...state,
    reply: defaultReply,
    messages: [...messages, { role: "assistant", content: defaultReply }]
  };
}

/* =========================
   BUILD GRAPH WITH SELF-CHECK LOOP
========================= */
export function buildShopifyAgent() {
  const graph = new StateGraph(ShopifyAgentState);

  // Add nodes
  graph.addNode("update_context", updateContext);
  graph.addNode("classify_intent", classifyIntentNode);
  graph.addNode("intent_self_check", intentSelfCheckNode);
  graph.addNode("route_tool", routeToolNode);
  graph.addNode("execute_tool", executeToolNode);
  graph.addNode("generate_response", generateResponseNode);

  // Add edges with self-check loop
  graph.addEdge("update_context", "classify_intent");
  graph.addEdge("classify_intent", "intent_self_check");
  graph.addEdge("intent_self_check", "route_tool");
  graph.addEdge("route_tool", "execute_tool");
  graph.addEdge("execute_tool", "generate_response");
  graph.addEdge("generate_response", END);

  graph.setEntryPoint("update_context");

  return graph.compile();
}

/* =========================
   AGENT FACTORY WITH CONTEXT
========================= */
let agentInstance = null;

export function createShopifyAgent(shopConfig) {
  if (!agentInstance) {
    agentInstance = buildShopifyAgent();
  }
  
  return {
    async invoke(input, threadId) {
      const state = {
        userInput: input.message || input.userInput || "",
        shopContext: {
          domain: shopConfig.domain,
          name: shopConfig.name || shopConfig.domain.replace('.myshopify.com', ''),
          apiToken: shopConfig.accessToken,
          apiVersion: shopConfig.apiVersion || "2024-01"
        },
        messages: input.messages || [],
        lastShownProducts: input.lastShownProducts || [],
        purchaseContext: input.purchaseContext || {
          isCheckoutFlow: false,
          selectedProductForCheckout: null,
          checkoutStep: "select_product"
        },
        conversationContext: input.conversationContext || { // ADD THIS
          lastQuestion: null,
          pendingAction: null,
          awaitingConfirmation: false,
          checkoutProduct: null,
          step: "initial"
        }
      };
      
      const config = {
        configurable: {
          thread_id: threadId || `thread_${Date.now()}`,
          shop_id: shopConfig.domain
        }
      };
      
      console.log(`🤖 [AGENT] Starting with ${state.messages.length} previous messages`);
      if (state.conversationContext.pendingAction) {
        console.log(`💭 [AGENT] Pending action: ${state.conversationContext.pendingAction}`);
      }
      
      return await agentInstance.invoke(state, { config });
    }
  };
}

export default {
  buildShopifyAgent,
  createShopifyAgent
};