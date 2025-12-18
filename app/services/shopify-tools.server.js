// import shopify from "../shopify.server.js";

// export async function searchShopifyProducts(query, shop, session) {
//   try {
//     if (!session || !session.shop) {
//       console.error("❌ No authenticated session available");
//       return {
//         products: [],
//         count: 0,
//         query,
//         error: "Authentication required to fetch products from your store"
//       };
//     }

//     const client = new shopify.clients.Graphql({ session });
    
//     const gqlQuery = `
//       query SearchProducts($query: String!) {
//         products(first: 10, query: $query) {
//           edges {
//             node {
//               id
//               title
//               handle
//               description
//               priceRange {
//                 minVariantPrice {
//                   amount
//                 }
//               }
//               variants(first: 1) {
//                 edges {
//                   node {
//                     available
//                     price
//                   }
//                 }
//               }
//               featuredImage {
//                 url
//               }
//             }
//           }
//         }
//       }
//     `;

//     const response = await client.query({
//       data: {
//         query: gqlQuery,
//         variables: { query: query || "title:*" }
//       }
//     });

//     if (!response.body.data.products || response.body.data.products.edges.length === 0) {
//       console.warn("No products found for query:", query);
//       return {
//         products: [],
//         count: 0,
//         query,
//         error: "No products found in your store"
//       };
//     }

//     const products = response.body.data.products.edges.map(({ node }) => ({
//       id: node.id,
//       title: node.title,
//       handle: node.handle,
//       image: node.featuredImage?.url || "",
//       price: node.priceRange?.minVariantPrice?.amount || "N/A",
//       available: node.variants?.edges?.[0]?.node?.available || false,
//       description: node.description || ""
//     }));

//     return {
//       products,
//       count: products.length,
//       query
//     };
//   } catch (error) {
//     console.error("Error fetching Shopify products:", error);
//     return {
//       products: [],
//       count: 0,
//       query,
//       error: error instanceof Error ? error.message : "Failed to fetch products from store"
//     };
//   }
// }

// export async function trackShopifyOrder(orderNumber, customerId, shop, session) {
//   try {
//     if (!session || !session.shop) {
//       console.error("❌ No authenticated session available");
//       return {
//         found: false,
//         error: "Authentication required to track orders"
//       };
//     }

//     const client = new shopify.clients.Graphql({ session });
    
//     const gqlQuery = `
//       query GetOrder($query: String!) {
//         orders(first: 1, query: $query) {
//           edges {
//             node {
//               id
//               name
//               displayFulfillmentStatus
//               totalPriceSet {
//                 shopMoney {
//                   amount
//                 }
//               }
//               createdAt
//               lineItems(first: 10) {
//                 edges {
//                   node {
//                     title
//                     quantity
//                     originalTotalSet {
//                       shopMoney {
//                         amount
//                       }
//                     }
//                   }
//                 }
//               }
//               shippingAddress {
//                 name
//                 address1
//                 city
//                 province
//                 country
//                 zip
//               }
//             }
//           }
//         }
//       }
//     `;

//     const response = await client.query({
//       data: {
//         query: gqlQuery,
//         variables: { query: `name:${orderNumber}` }
//       }
//     });

//     const order = response.body.data.orders.edges[0]?.node;
    
//     if (!order) {
//       return { 
//         found: false,
//         error: "Order not found"
//       };
//     }

//     return {
//       found: true,
//       order: {
//         id: order.id,
//         name: order.name,
//         status: order.displayFulfillmentStatus,
//         fulfillmentStatus: order.displayFulfillmentStatus,
//         total: order.totalPriceSet?.shopMoney?.amount || "$0.00",
//         createdAt: order.createdAt,
//         lineItems: order.lineItems.edges.map(({ node }) => ({
//           title: node.title,
//           quantity: node.quantity,
//           price: node.originalTotalSet?.shopMoney?.amount || "$0.00"
//         })),
//         shippingAddress: order.shippingAddress
//       }
//     };
//   } catch (error) {
//     console.error("Error tracking Shopify order:", error);
//     return {
//       found: false,
//       error: error instanceof Error ? error.message : "Failed to track order"
//     };
//   }
// }

// export async function getShopifyFAQs(topic, shop) {
//   console.log("getShopifyFAQs called:", { topic, shop });
  
//   const faqs = {
//     return_policy: [
//       {
//         question: "What is your return policy?",
//         answer: "We accept returns within 30 days of purchase. Items must be unused with original tags and packaging."
//       },
//       {
//         question: "How do I start a return?",
//         answer: "Visit your order history, select the item, and click 'Start Return'. You'll receive a prepaid return label."
//       }
//     ],
//     shipping_info: [
//       {
//         question: "How long does shipping take?",
//         answer: "Standard shipping: 3-5 business days. Express shipping: 1-2 business days. Free shipping on orders over $50."
//       },
//       {
//         question: "Do you ship internationally?",
//         answer: "Yes! We ship to most countries. Shipping times and costs vary by location."
//       }
//     ],
//     general: [
//       {
//         question: "How do I contact customer support?",
//         answer: "Email us at support@shop.com or call 1-800-123-4567. We're available Monday-Friday, 9am-5pm EST."
//       },
//       {
//         question: "What payment methods do you accept?",
//         answer: "We accept Visa, Mastercard, American Express, PayPal, and Shopify Pay."
//       }
//     ]
//   };
  
//   return {
//     topic,
//     faqs: faqs[topic] || faqs.general,
//     shop: shop.name
//   };
// }

// export default {
//   searchShopifyProducts,
//   trackShopifyOrder,
//   getShopifyFAQs,
// };
// shopify-tools.server.js - FIXED VERSION

// 🔧 FIX: Import from the correct location or use direct API calls
// Remove this import:
// import shopify from "../shopify.server.js";

// In shopify-tools.server.js, update the searchShopifyProducts function:

// export async function searchShopifyProducts(query, shop, session) {
//   try {
//     console.log("🛍️ searchShopifyProducts called with query:", query);
    
//     if (!session || !session.shop) {
//       console.error("❌ No authenticated session available");
//       return {
//         products: [],
//         count: 0,
//         query,
//         error: "Authentication required"
//       };
//     }

//     const shopDomain = session.shop;
//     const accessToken = session.accessToken;
//     const graphqlUrl = `https://${shopDomain}/admin/api/2024-01/graphql.json`;
    
//     // SIMPLE: If query is "all" or empty, get all products
//     let searchQuery = "";
//     const lowerQuery = (query || "").toLowerCase();
    
//     if (query === "all" || !query || lowerQuery === "all products" || lowerQuery === "list all") {
//       console.log("📋 Getting ALL products");
//       searchQuery = "";
//     } else {
//       // Use the query as-is
//       searchQuery = query;
//       console.log("🔍 Using query:", searchQuery);
//     }
    
//     const graphqlQuery = `
//       query SearchProducts($query: String!) {
//         products(first: 50, query: $query) {
//           edges {
//             node {
//               id
//               title
//               handle
//               description
//               priceRange {
//                 minVariantPrice {
//                   amount
//                   currencyCode
//                 }
//               }
//               featuredImage {
//                 url
//                 altText
//               }
//               totalInventory
//               status
//               vendor
//               productType
//             }
//           }
//         }
//       }
//     `;
    
//     console.log("📤 Making GraphQL request...");
    
//     const response = await fetch(graphqlUrl, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//         'X-Shopify-Access-Token': accessToken,
//         'Accept': 'application/json'
//       },
//       body: JSON.stringify({
//         query: graphqlQuery,
//         variables: { 
//           query: searchQuery 
//         }
//       })
//     });
    
//     console.log("📊 Response status:", response.status, response.statusText);
    
//     if (!response.ok) {
//       throw new Error(`API request failed: ${response.status}`);
//     }
    
//     const responseData = await response.json();
    
//     if (responseData.errors) {
//       console.error("❌ GraphQL errors:", responseData.errors);
//       throw new Error(`GraphQL error: ${responseData.errors[0]?.message}`);
//     }
    
//     const products = responseData.data?.products?.edges || [];
    
//     console.log(`📊 Found ${products.length} products`);
    
//     // Transform products
//     const formattedProducts = products.map(({ node }) => ({
//       id: node.id,
//       title: node.title,
//       handle: node.handle,
//       image: node.featuredImage?.url || "",
//       altText: node.featuredImage?.altText || "",
//       price: node.priceRange?.minVariantPrice?.amount || "0",
//       currency: node.priceRange?.minVariantPrice?.currencyCode || "USD",
//       description: node.description || "",
//       inventory: node.totalInventory || 0,
//       status: node.status || "ACTIVE",
//       vendor: node.vendor || "",
//       type: node.productType || ""
//     }));
    
//     console.log(`✅ Formatted ${formattedProducts.length} products`);
    
//     return {
//       products: formattedProducts,
//       count: formattedProducts.length,
//       query,
//       success: true
//     };
    
//   } catch (error) {
//     console.error("🔥 Error in searchShopifyProducts:", error.message);
//     return {
//       products: [],
//       count: 0,
//       query,
//       error: error.message,
//       success: false
//     };
//   }
// }
// // Remove the getMockProducts function - we don't need mock data anymore
// // Update other functions similarly...

// export async function trackShopifyOrder(orderNumber, customerId, shop, session) {
//   try {
//     if (!session || !session.shop) {
//       console.error("❌ No authenticated session available");
//       return {
//         found: false,
//         error: "Authentication required to track orders"
//       };
//     }

//     console.log("📦 Tracking order:", orderNumber, "for shop:", session.shop);
    
//     // Use direct API call
//     const shopDomain = session.shop;
//     const accessToken = session.accessToken;
//     const graphqlUrl = `https://${shopDomain}/admin/api/2024-01/graphql.json`;
    
//     const graphqlQuery = `
//       query GetOrder($query: String!) {
//         orders(first: 1, query: $query) {
//           edges {
//             node {
//               id
//               name
//               displayFulfillmentStatus
//               totalPriceSet {
//                 shopMoney {
//                   amount
//                   currencyCode
//                 }
//               }
//               createdAt
//               lineItems(first: 10) {
//                 edges {
//                   node {
//                     title
//                     quantity
//                     originalTotalSet {
//                       shopMoney {
//                         amount
//                         currencyCode
//                       }
//                     }
//                   }
//                 }
//               }
//               shippingAddress {
//                 name
//                 address1
//                 city
//                 province
//                 country
//                 zip
//               }
//             }
//           }
//         }
//       }
//     `;

//     const response = await fetch(graphqlUrl, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//         'X-Shopify-Access-Token': accessToken
//       },
//       body: JSON.stringify({
//         query: graphqlQuery,
//         variables: { query: `name:${orderNumber}` }
//       })
//     });
    
//     const responseData = await response.json();
    
//     const order = responseData.data?.orders?.edges[0]?.node;
    
//     if (!order) {
//       return { 
//         found: false,
//         error: "Order not found"
//       };
//     }

//     return {
//       found: true,
//       order: {
//         id: order.id,
//         name: order.name,
//         status: order.displayFulfillmentStatus,
//         fulfillmentStatus: order.displayFulfillmentStatus,
//         total: order.totalPriceSet?.shopMoney?.amount || "0",
//         currency: order.totalPriceSet?.shopMoney?.currencyCode || "USD",
//         createdAt: order.createdAt,
//         lineItems: order.lineItems.edges.map(({ node }) => ({
//           title: node.title,
//           quantity: node.quantity,
//           price: node.originalTotalSet?.shopMoney?.amount || "0",
//           currency: node.originalTotalSet?.shopMoney?.currencyCode || "USD"
//         })),
//         shippingAddress: order.shippingAddress
//       }
//     };
//   } catch (error) {
//     console.error("Error tracking Shopify order:", error);
//     return {
//       found: false,
//       error: error instanceof Error ? error.message : "Failed to track order"
//     };
//   }
// }

// // Keep FAQs function as is
// export async function getShopifyFAQs(topic, shop) {
//   console.log("getShopifyFAQs called:", { topic, shop });
  
//   const faqs = {
//     return_policy: [
//       {
//         question: "What is your return policy?",
//         answer: "We accept returns within 30 days of purchase. Items must be unused with original tags and packaging."
//       },
//       {
//         question: "How do I start a return?",
//         answer: "Visit your order history, select the item, and click 'Start Return'. You'll receive a prepaid return label."
//       }
//     ],
//     shipping_info: [
//       {
//         question: "How long does shipping take?",
//         answer: "Standard shipping: 3-5 business days. Express shipping: 1-2 business days. Free shipping on orders over $50."
//       },
//       {
//         question: "Do you ship internationally?",
//         answer: "Yes! We ship to most countries. Shipping times and costs vary by location."
//       }
//     ],
//     general: [
//       {
//         question: "How do I contact customer support?",
//         answer: "Email us at support@shop.com or call 1-800-123-4567. We're available Monday-Friday, 9am-5pm EST."
//       },
//       {
//         question: "What payment methods do you accept?",
//         answer: "We accept Visa, Mastercard, American Express, PayPal, and Shopify Pay."
//       }
//     ]
//   };
  
//   return {
//     topic,
//     faqs: faqs[topic] || faqs.general,
//     shop: shop?.name || "Shopify Store"
//   };
// }

// export default {
//   searchShopifyProducts,
//   trackShopifyOrder,
//   getShopifyFAQs,
// };



// app/services/shopify-tools.server.js

/**
 * Shopify Admin API Helper Functions
 * Fully upgraded and compatible with your current agent.
 *
 * Uses:
 * session.shop        → "your-store.myshopify.com"
 * session.accessToken → Admin API access token
 *
 * API Version: 2024-01
 */

// shopify-tools.server.js - FIXED FOR YOUR ISSUES
// const API_VERSION = "2024-01";

// // =========================
// // GRAPHQL HELPER
// // =========================
// async function shopifyGraphQL(shop, accessToken, query, variables = {}) {
//   if (!shop || !accessToken) {
//     throw new Error("Shopify credentials missing");
//   }

//   const url = `https://${shop}/admin/api/${API_VERSION}/graphql.json`;

//   const response = await fetch(url, {
//     method: "POST",
//     headers: {
//       "X-Shopify-Access-Token": accessToken,
//       "Content-Type": "application/json",
//       Accept: "application/json",
//     },
//     body: JSON.stringify({
//       query,
//       variables,
//     }),
//   });

//   const result = await response.json();

//   if (!response.ok) {
//     console.error(`❌ Shopify API error ${response.status}:`, result);
//     throw new Error(`Shopify API error ${response.status}`);
//   }

//   if (result.errors) {
//     console.error("❌ GraphQL errors:", result.errors);
//     throw new Error(result.errors[0]?.message || "Shopify GraphQL Error");
//   }

//   return result.data;
// }

// // =========================
// // SEARCH PRODUCTS - FIXED
// // =========================
// export async function searchShopifyProducts(query, shopContext, session) {
//   try {
//     console.log(`🛍️ [SEARCH] Searching for: "${query}"`);
    
//     if (!session?.shop || !session?.accessToken) {
//       return {
//         success: false,
//         products: [],
//         count: 0,
//         error: "Shopify session not configured"
//       };
//     }

//     const shopDomain = session.shop;
//     const accessToken = session.accessToken;

//     // Handle different query types
//     let searchQuery = "";
//     const lowerQuery = (query || "").toLowerCase().trim();
    
//     if (!query || lowerQuery === "" || lowerQuery === "all" || 
//         lowerQuery.includes("all products") || lowerQuery.includes("list products") ||
//         lowerQuery.includes("recommend") || lowerQuery.includes("show products")) {
//       searchQuery = "";
//     } else {
//       // Use the query as search term
//       searchQuery = `title:*${query}* OR product_type:*${query}* OR vendor:*${query}*`;
//     }

//     const gql = `
//       query SearchProducts($query: String!) {
//         products(first: 50, query: $query) {
//           edges {
//             node {
//               id
//               title
//               handle
//               description
//               productType
//               vendor
//               featuredImage {
//                 url
//                 altText
//               }
//               priceRange {
//                 minVariantPrice {
//                   amount
//                   currencyCode
//                 }
//               }
//               totalInventory
//               status
//               createdAt
//             }
//           }
//         }
//       }
//     `;

//     const data = await shopifyGraphQL(shopDomain, accessToken, gql, {
//       query: searchQuery
//     });

//     const nodes = data.products?.edges?.map(edge => edge.node) || [];
    
//     // Transform products
//     const formattedProducts = nodes.map(node => ({
//       id: node.id,
//       title: node.title || "Unnamed Product",
//       handle: node.handle,
//       description: cleanDescription(node.description || ""),
//       image: node.featuredImage?.url || "",
//       altText: node.featuredImage?.altText || "",
//       price: node.priceRange?.minVariantPrice?.amount || "0.00",
//       currency: node.priceRange?.minVariantPrice?.currencyCode || "USD",
//       inventory: node.totalInventory || 0,
//       status: node.status || "ACTIVE",
//       type: node.productType || "",
//       vendor: node.vendor || "",
//       createdAt: node.createdAt
//     }));

//     console.log(`✅ [SEARCH] Found ${formattedProducts.length} products`);
    
//     return {
//       success: true,
//       products: formattedProducts,
//       count: formattedProducts.length,
//       query: query || "all products"
//     };

//   } catch (err) {
//     console.error("❌ [SEARCH] Error:", err.message);
    
//     // Return empty but successful result for empty stores
//     return {
//       success: true,
//       products: [],
//       count: 0,
//       query,
//       error: `Search failed: ${err.message}`
//     };
//   }
// }

// // =========================
// // GET PRODUCT DETAILS - FIXED
// // =========================
// export async function getProductDetails(handleOrId, shopContext, session) {
//   try {
//     console.log(`📋 [DETAILS] Getting details for: ${handleOrId}`);
    
//     if (!session?.shop || !session?.accessToken) {
//       return { 
//         success: false, 
//         error: "Shopify session not configured" 
//       };
//     }

//     const shopDomain = session.shop;
//     const accessToken = session.accessToken;

//     // Try to get product by handle first
//     let productGID = handleOrId;
    
//     if (!String(handleOrId).startsWith("gid://")) {
//       // Search by handle or title
//       const searchQuery = `
//         query FindProduct($query: String!) {
//           products(first: 1, query: $query) {
//             edges {
//               node {
//                 id
//                 title
//                 handle
//               }
//             }
//           }
//         }
//       `;
      
//       const searchData = await shopifyGraphQL(shopDomain, accessToken, searchQuery, {
//         query: `handle:${handleOrId} OR title:${handleOrId}`
//       });
      
//       const found = searchData?.products?.edges?.[0]?.node?.id;
//       if (!found) {
//         return { 
//           success: false, 
//           error: "Product not found. It may have been removed or the ID is incorrect." 
//         };
//       }
      
//       productGID = found;
//     }

//     // Get full product details
//     const detailQuery = `
//       query ProductDetails($id: ID!) {
//         product(id: $id) {
//           id
//           title
//           handle
//           description
//           descriptionHtml
//           productType
//           vendor
//           featuredImage {
//             url
//             altText
//           }
//           images(first: 10) {
//             edges {
//               node {
//                 url
//                 altText
//               }
//             }
//           }
//           variants(first: 10) {
//             edges {
//               node {
//                 id
//                 title
//                 price
//                 sku
//                 inventoryQuantity
//                 availableForSale
//               }
//             }
//           }
//           priceRange {
//             minVariantPrice {
//               amount
//               currencyCode
//             }
//             maxVariantPrice {
//               amount
//               currencyCode
//             }
//           }
//           totalInventory
//           status
//           tags
//         }
//       }
//     `;

//     const detailData = await shopifyGraphQL(
//       shopDomain,
//       accessToken,
//       detailQuery,
//       { id: productGID }
//     );

//     const product = detailData?.product;
    
//     if (!product) {
//       return { 
//         success: false, 
//         error: "Product details not found" 
//       };
//     }

//     const variants = product.variants?.edges?.map(edge => edge.node) || [];
//     const mainVariant = variants[0] || {};
    
//     return {
//       success: true,
//       product: {
//         id: product.id,
//         title: product.title || "Unnamed Product",
//         handle: product.handle,
//         description: cleanDescription(product.description || product.descriptionHtml || ""),
//         image: product.featuredImage?.url || "",
//         altText: product.featuredImage?.altText || "",
//         price: product.priceRange?.minVariantPrice?.amount || mainVariant.price || "0.00",
//         currency: product.priceRange?.minVariantPrice?.currencyCode || "USD",
//         maxPrice: product.priceRange?.maxVariantPrice?.amount,
//         inventory: product.totalInventory || mainVariant.inventoryQuantity || 0,
//         status: product.status || "ACTIVE",
//         type: product.productType || "",
//         vendor: product.vendor || "",
//         available: mainVariant.availableForSale !== false,
//         variants: variants.map(v => ({
//           id: v.id,
//           title: v.title,
//           price: v.price,
//           sku: v.sku,
//           inventory: v.inventoryQuantity,
//           available: v.availableForSale
//         })),
//         tags: product.tags || [],
//         images: product.images?.edges?.map(edge => edge.node.url) || []
//       }
//     };

//   } catch (err) {
//     console.error("❌ [DETAILS] Error:", err.message);
//     return {
//       success: false,
//       error: `Failed to get product details: ${err.message}`
//     };
//   }
// }

// // =========================
// // TRACK ORDER - FIXED
// // =========================
// export async function trackShopifyOrder(orderNumber, customerId, shopContext, session) {
//   try {
//     console.log(`📦 [TRACK] Tracking order: ${orderNumber}`);
    
//     if (!session?.shop || !session?.accessToken) {
//       return { 
//         found: false, 
//         error: "Shopify session not configured" 
//       };
//     }

//     // Clean order number (remove # if present)
//     const cleanOrderNumber = orderNumber.replace(/^#/, "");
    
//     const shopDomain = session.shop;
//     const accessToken = session.accessToken;

//     const gql = `
//       query GetOrder($name: String!) {
//         order(name: $name) {
//           id
//           name
//           createdAt
//           displayFulfillmentStatus
//           financialStatus
//           totalPriceSet {
//             shopMoney {
//               amount
//               currencyCode
//             }
//           }
//           lineItems(first: 10) {
//             edges {
//               node {
//                 title
//                 quantity
//                 originalTotalSet {
//                   shopMoney {
//                     amount
//                     currencyCode
//                   }
//                 }
//                 variant {
//                   title
//                 }
//               }
//             }
//           }
//           shippingAddress {
//             name
//             address1
//             city
//             province
//             country
//             zip
//           }
//           customer {
//             displayName
//             email
//           }
//         }
//       }
//     `;

//     const data = await shopifyGraphQL(shopDomain, accessToken, gql, {
//       name: `#${cleanOrderNumber}`
//     });

//     const order = data?.order;
    
//     if (!order) {
//       // Try alternative search
//       const searchQuery = `
//         query SearchOrder($query: String!) {
//           orders(first: 1, query: $query) {
//             edges {
//               node {
//                 id
//                 name
//                 displayFulfillmentStatus
//                 totalPriceSet {
//                   shopMoney {
//                     amount
//                     currencyCode
//                   }
//                 }
//               }
//             }
//           }
//         }
//       `;
      
//       const searchData = await shopifyGraphQL(shopDomain, accessToken, searchQuery, {
//         query: `name:${cleanOrderNumber}`
//       });
      
//       const foundOrder = searchData?.orders?.edges?.[0]?.node;
      
//       if (!foundOrder) {
//         return { 
//           found: false, 
//           error: `Order #${cleanOrderNumber} not found. Please check the order number and try again.` 
//         };
//       }
      
//       return {
//         found: true,
//         order: {
//           id: foundOrder.id,
//           name: foundOrder.name,
//           status: foundOrder.displayFulfillmentStatus || "UNKNOWN",
//           total: foundOrder.totalPriceSet?.shopMoney?.amount || "0.00",
//           currency: foundOrder.totalPriceSet?.shopMoney?.currencyCode || "USD"
//         }
//       };
//     }

//     return {
//       found: true,
//       order: {
//         id: order.id,
//         name: order.name,
//         date: order.createdAt,
//         status: order.displayFulfillmentStatus || order.financialStatus || "PROCESSING",
//         financialStatus: order.financialStatus,
//         total: order.totalPriceSet?.shopMoney?.amount || "0.00",
//         currency: order.totalPriceSet?.shopMoney?.currencyCode || "USD",
//         shippingAddress: order.shippingAddress,
//         customer: order.customer,
//         items: order.lineItems?.edges?.map(edge => ({
//           title: edge.node.title,
//           variant: edge.node.variant?.title,
//           quantity: edge.node.quantity,
//           price: edge.node.originalTotalSet?.shopMoney?.amount || "0.00",
//           currency: edge.node.originalTotalSet?.shopMoney?.currencyCode || "USD"
//         })) || []
//       }
//     };

//   } catch (err) {
//     console.error("❌ [TRACK] Error:", err.message);
//     return {
//       found: false,
//       error: `Failed to track order: ${err.message}`
//     };
//   }
// }

// // =========================
// // GET FAQS - FIXED (ALWAYS WORKS)
// // =========================
// export async function getShopifyFAQs(topic, shopContext) {
//   console.log("📚 [FAQS] Getting FAQs");
  
//   // Always return FAQs - never fail
//   const faqMap = {
//     general: [
//       {
//         question: "What is your return policy?",
//         answer: "We offer a 30-day return policy for unused items in original packaging with tags attached."
//       },
//       {
//         question: "How long does shipping take?",
//         answer: "Standard shipping: 3-5 business days. Express: 1-2 business days. Free shipping on orders over $50."
//       },
//       {
//         question: "Do you ship internationally?",
//         answer: "Yes, we ship to most countries worldwide. Shipping costs and times vary by location."
//       },
//       {
//         question: "What payment methods do you accept?",
//         answer: "We accept Visa, Mastercard, American Express, PayPal, Apple Pay, and Google Pay."
//       },
//       {
//         question: "How do I contact customer support?",
//         answer: "Email us at support@example.com or call 1-800-123-4567 (Mon-Fri, 9am-5pm EST)."
//       }
//     ],
//     products: [
//       {
//         question: "Are your products authentic?",
//         answer: "Yes, all our products are 100% authentic and sourced directly from manufacturers."
//       },
//       {
//         question: "Do you offer product warranties?",
//         answer: "Most products come with a 1-year manufacturer warranty. Check individual product pages for details."
//       }
//     ]
//   };

//   return {
//     topic: topic || "general",
//     faqs: faqMap[topic] || faqMap.general,
//     shopName: shopContext?.name || "Our Store"
//   };
// }

// // =========================
// // CREATE DRAFT ORDER
// // =========================
// export async function createDraftOrderAndInvoice(orderIntent, shopContext, session) {
//   try {
//     if (!session?.shop || !session?.accessToken) {
//       return { 
//         success: false, 
//         error: "Shopify session not configured" 
//       };
//     }

//     const gql = `
//       mutation CreateDraftOrder($input: DraftOrderInput!) {
//         draftOrderCreate(input: $input) {
//           draftOrder {
//             id
//             invoiceUrl
//             name
//           }
//           userErrors {
//             field
//             message
//           }
//         }
//       }
//     `;

//     const data = await shopifyGraphQL(
//       session.shop,
//       session.accessToken,
//       gql,
//       {
//         input: {
//           lineItems: [
//             {
//               title: "Custom Order",
//               quantity: 1,
//               originalUnitPrice: "0.00"
//             }
//           ],
//           note: orderIntent.text || "Customer order request via AI Assistant"
//         }
//       }
//     );

//     const draftOrder = data.draftOrderCreate?.draftOrder;
    
//     if (!draftOrder) {
//       const errors = data.draftOrderCreate?.userErrors || [];
//       return {
//         success: false,
//         error: errors[0]?.message || "Failed to create order"
//       };
//     }

//     return {
//       success: true,
//       invoice_url: draftOrder.invoiceUrl,
//       draft_order_id: draftOrder.id,
//       draft_order_name: draftOrder.name
//     };

//   } catch (err) {
//     console.error("❌ [ORDER] Error:", err.message);
//     return {
//       success: false,
//       error: `Failed to create order: ${err.message}`
//     };
//   }
// }

// // =========================
// // HELPER FUNCTIONS
// // =========================
// function cleanDescription(html = "") {
//   if (!html) return "";
  
//   // Remove HTML tags
//   let text = html.replace(/<[^>]+>/g, ' ');
  
//   // Decode HTML entities
//   text = text
//     .replace(/&nbsp;/g, ' ')
//     .replace(/&amp;/g, '&')
//     .replace(/&lt;/g, '<')
//     .replace(/&gt;/g, '>')
//     .replace(/&quot;/g, '"')
//     .replace(/&#39;/g, "'");
  
//   // Remove extra whitespace
//   text = text.replace(/\s+/g, ' ').trim();
  
//   // Remove garbled text patterns
//   text = text.replace(/[^\w\s.,!?\-&@#$%()]/g, ' ');
  
//   return text.substring(0, 500);
// }

// export default {
//   searchShopifyProducts,
//   getProductDetails,
//   trackShopifyOrder,
//   getShopifyFAQs,
//   createDraftOrderAndInvoice
// };





const API_VERSION = "2024-01";

// =========================
// CONFIGURATION & CONSTANTS
// =========================
const DEFAULT_CONFIG = {
  maxProducts: 20,
  productDescriptionLimit: 200,
  retryAttempts: 2,
  cacheTTL: 30000,
};

// =========================
// GRAPHQL HELPER (UNCHANGED)
// =========================
async function shopifyGraphQL(shop, accessToken, query, variables = {}, retries = 2) {
  if (!shop || !accessToken) {
    throw new Error("Shopify credentials missing");
  }

  const url = `https://${shop}/admin/api/${API_VERSION}/graphql.json`;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      console.log(`📡 [GRAPHQL] ${attempt > 0 ? `Retry ${attempt}: ` : ''}${query.substring(0, 50)}...`);
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "X-Shopify-Access-Token": accessToken,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          query,
          variables,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Shopify API error ${response.status}:`, errorText);
        
        if (response.status >= 500 && attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }
        
        throw new Error(`Shopify API error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.errors) {
        console.error("❌ GraphQL errors:", result.errors);
        
        const firstError = result.errors[0]?.message || "Shopify GraphQL Error";
        
        if (firstError.includes("Not found") && attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }
        
        throw new Error(firstError);
      }

      return result.data;
      
    } catch (err) {
      if (err.name === 'AbortError') {
        console.error("❌ GraphQL request timeout");
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }
      }
      
      if (attempt === retries) {
        console.error("❌ GraphQL final error:", err.message);
        throw err;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}

// =========================
// FIXED PRODUCT SEARCH - CORRECTED GRAPHQL
// =========================
export async function searchShopifyProducts(query, shopContext, session) {
  try {
    console.log(`🔍 [SEARCH] Agent search for: "${query || 'all products'}"`);
    
    // Validate session
    if (!session?.shop || !session?.accessToken) {
      return {
        success: false,
        products: [],
        count: 0,
        error: "Shopify session not configured",
        agentHint: "Please check your Shopify connection settings."
      };
    }

    const shop = session.shop;
    const accessToken = session.accessToken;

    // Parse query intent for better search
    const searchIntent = analyzeSearchIntent(query, shopContext);
    console.log(`🎯 [SEARCH] Intent: ${searchIntent.type}, Query: ${searchIntent.searchQuery}`);
    
    // FIXED GRAPHQL QUERY - removed availableForSale field
    const gql = `
      query SearchProducts($query: String!, $first: Int!) {
        products(first: $first, query: $query, sortKey: ${searchIntent.sortKey}) {
          edges {
            node {
              id
              title
              handle
              description
              productType
              vendor
              featuredImage {
                url
                altText
                width
                height
              }
              priceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
                maxVariantPrice {
                  amount
                  currencyCode
                }
              }
              totalInventory
              status
              createdAt
              updatedAt
              tags
              # availableForSale field removed - doesn't exist on Product type
            }
          }
          pageInfo {
            hasNextPage
          }
        }
      }
    `;

    const data = await shopifyGraphQL(shop, accessToken, gql, {
      query: searchIntent.searchQuery,
      first: DEFAULT_CONFIG.maxProducts
    });

    const nodes = data.products?.edges?.map(edge => edge.node) || [];
    
    // Transform for agent consumption
    const formattedProducts = nodes.map((node, index) => ({
      id: node.id,
      title: node.title || "Unnamed Product",
      handle: node.handle,
      description: cleanDescription(node.description || ""),
      shortDescription: cleanDescription(node.description || "", 100),
      image: node.featuredImage?.url || "",
      altText: node.featuredImage?.altText || "",
      price: parseFloat(node.priceRange?.minVariantPrice?.amount || "0.00"),
      currency: node.priceRange?.minVariantPrice?.currencyCode || "USD",
      maxPrice: parseFloat(node.priceRange?.maxVariantPrice?.amount || node.priceRange?.minVariantPrice?.amount || "0.00"),
      inventory: node.totalInventory || 0,
      status: node.status || "ACTIVE",
      type: node.productType || "",
      vendor: node.vendor || "",
      available: node.status === "ACTIVE", // Use status instead of availableForSale
      tags: node.tags || [],
      index: index + 1, // For agent selection (1-based)
      createdAt: node.createdAt,
      inStock: (node.totalInventory || 0) > 0
    }));

    console.log(`✅ [SEARCH] Found ${formattedProducts.length} products for agent`);
    
    return {
      success: true,
      products: formattedProducts,
      count: formattedProducts.length,
      query: query || "all products",
      searchIntent: searchIntent.type,
      hasMore: data.products?.pageInfo?.hasNextPage || false,
      agentContext: {
        productsShown: formattedProducts.length,
        searchType: searchIntent.type,
        canSelect: formattedProducts.length > 0
      }
    };

  } catch (err) {
    console.error("❌ [SEARCH] Agent search error:", err.message);
    
    // Check for specific GraphQL schema errors
    if (err.message.includes("doesn't exist on type")) {
      return {
        success: false,
        products: [],
        count: 0,
        error: "Shopify API schema mismatch",
        agentHint: "There's a configuration issue with the Shopify store connection.",
        recoverySuggestion: "Please check your Shopify API version and permissions."
      };
    }
    
    return {
      success: false,
      products: [],
      count: 0,
      error: `Search failed: ${err.message}`,
      agentHint: "I couldn't search products right now. Please try again or ask me to show available products.",
      recoverySuggestion: "Try searching for a specific product or ask 'show me all products'"
    };
  }
}

// =========================
// FIXED PRODUCT DETAILS - CORRECTED GRAPHQL
// =========================
export async function getProductDetails(handleOrId, shopContext, session) {
  try {
    console.log(`📋 [DETAILS] Agent getting details for: ${handleOrId}`);
    
    if (!session?.shop || !session?.accessToken) {
      return { 
        success: false, 
        error: "Shopify session not configured",
        agentHint: "I need Shopify credentials to get product details."
      };
    }

    const shop = session.shop;
    const accessToken = session.accessToken;

    // Determine if input is a product ID or handle/title
    let productId = handleOrId;
    let searchTerm = "";
    
    if (!String(handleOrId).startsWith("gid://")) {
      // Check if it's a numeric index from last shown products
      if (/^\d+$/.test(handleOrId) && shopContext.lastShownProducts) {
        const index = parseInt(handleOrId) - 1;
        if (shopContext.lastShownProducts[index]) {
          productId = shopContext.lastShownProducts[index].id;
          console.log(`🎯 [DETAILS] Using product index ${handleOrId}: ${shopContext.lastShownProducts[index].title}`);
        }
      }
      
      // If still not a GID, search for product
      if (!productId.startsWith("gid://")) {
        searchTerm = handleOrId;
        const foundProduct = await findProductByIdentifier(shop, accessToken, handleOrId);
        if (!foundProduct) {
          return { 
            success: false, 
            error: "Product not found",
            agentHint: `I couldn't find a product matching "${handleOrId}". Try selecting from the shown products by number.`
          };
        }
        productId = foundProduct.id;
      }
    }

    // FIXED: Removed availableForSale from query
    const detailQuery = `
      query ProductDetails($id: ID!) {
        product(id: $id) {
          id
          title
          handle
          description
          descriptionHtml
          productType
          vendor
          featuredImage {
            url
            altText
            width
            height
          }
          images(first: 10) {
            edges {
              node {
                url
                altText
                width
                height
              }
            }
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                price
                sku
                inventoryQuantity
                # availableForSale removed - check variant instead
                compareAtPrice
                selectedOptions {
                  name
                  value
                }
              }
            }
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          totalInventory
          status
          tags
          # availableForSale field removed
          onlineStoreUrl
          seo {
            title
            description
          }
          options {
            name
            values
          }
        }
      }
    `;

    const detailData = await shopifyGraphQL(shop, accessToken, detailQuery, { id: productId });
    const product = detailData?.product;
    
    if (!product) {
      return { 
        success: false, 
        error: "Product details not found",
        agentHint: "This product may have been removed. Please select another product."
      };
    }

    const variants = product.variants?.edges?.map(edge => edge.node) || [];
    const mainVariant = variants[0] || {};
    const inStock = (product.totalInventory || 0) > 0 || variants.some(v => v.inventoryQuantity > 0);
    
    // Determine availability from status and inventory
    const isAvailable = product.status === "ACTIVE" && inStock;
    
    const productDetails = {
      id: product.id,
      title: product.title || "Unnamed Product",
      handle: product.handle,
      description: cleanDescription(product.description || product.descriptionHtml || ""),
      shortDescription: cleanDescription(product.description || product.descriptionHtml || "", 150),
      image: product.featuredImage?.url || "",
      altText: product.featuredImage?.altText || "",
      price: parseFloat(product.priceRange?.minVariantPrice?.amount || mainVariant.price || "0.00"),
      currency: product.priceRange?.minVariantPrice?.currencyCode || "USD",
      maxPrice: parseFloat(product.priceRange?.maxVariantPrice?.amount || product.priceRange?.minVariantPrice?.amount || "0.00"),
      inventory: product.totalInventory || mainVariant.inventoryQuantity || 0,
      status: product.status || "ACTIVE",
      type: product.productType || "",
      vendor: product.vendor || "",
      available: isAvailable,
      inStock: inStock,
      onlineStoreUrl: product.onlineStoreUrl || "",
      tags: product.tags || [],
      images: product.images?.edges?.map(edge => ({
        url: edge.node.url,
        altText: edge.node.altText
      })) || [],
      variants: variants.map(v => ({
        id: v.id,
        title: v.title,
        price: parseFloat(v.price || "0.00"),
        compareAtPrice: v.compareAtPrice ? parseFloat(v.compareAtPrice) : null,
        sku: v.sku || "",
        inventory: v.inventoryQuantity || 0,
        available: v.inventoryQuantity > 0, // Use inventory to determine availability
        options: v.selectedOptions || []
      })),
      options: product.options || [],
      seo: product.seo || {}
    };

    console.log(`✅ [DETAILS] Got details for: ${productDetails.title}`);
    
    return {
      success: true,
      product: productDetails,
      agentContext: {
        isPurchasable: productDetails.available && productDetails.inStock,
        hasVariants: productDetails.variants.length > 1,
        priceRange: productDetails.maxPrice > productDetails.price,
        suggestedActions: productDetails.available ? 
          ["purchase", "view variants", "see similar"] : 
          ["notify when available", "see alternatives"]
      }
    };

  } catch (err) {
    console.error("❌ [DETAILS] Agent details error:", err.message);
    return {
      success: false,
      error: `Failed to get product details: ${err.message}`,
      agentHint: "I encountered an error getting product details. Please try selecting a different product or ask for help."
    };
  }
}

// =========================
// SIMPLIFIED SEARCH INTENT (FIXED)
// =========================
function analyzeSearchIntent(query, shopContext) {
  const lowerQuery = (query || "").toLowerCase().trim();
  
  if (!query || lowerQuery === "" || lowerQuery === "all" || 
      lowerQuery.includes("all products") || lowerQuery.includes("list products") ||
      lowerQuery.includes("show products") || lowerQuery.includes("everything")) {
    return {
      type: "browse_all",
      searchQuery: "status:active", // Changed from available_for_sale:true
      sortKey: "CREATED_AT"
    };
  }
  
  if (lowerQuery.includes("recommend") || lowerQuery.includes("suggest") || 
      lowerQuery.includes("best") || lowerQuery.includes("popular")) {
    return {
      type: "recommendations",
      searchQuery: "status:active", // Changed from available_for_sale:true
      sortKey: "BEST_SELLING"
    };
  }
  
  if (lowerQuery.includes("new") || lowerQuery.includes("latest") || 
      lowerQuery.includes("recent")) {
    return {
      type: "new_arrivals",
      searchQuery: "status:active", // Changed from available_for_sale:true
      sortKey: "CREATED_AT",
      reverse: true
    };
  }
  
  if (lowerQuery.includes("sale") || lowerQuery.includes("discount") || 
      lowerQuery.includes("clearance")) {
    return {
      type: "on_sale",
      searchQuery: "tag:sale OR tag:discount OR tag:clearance status:active",
      sortKey: "CREATED_AT"
    };
  }
  
  // Specific product search
  return {
    type: "specific_search",
    searchQuery: `(title:*${query}* OR product_type:*${query}* OR vendor:*${query}* OR tag:*${query}*) AND status:active`,
    sortKey: "RELEVANCE"
  };
}

// =========================
// OTHER FUNCTIONS (SIMPLIFIED VERSIONS)
// =========================
export async function trackShopifyOrder(orderNumber, customerId, shopContext, session) {
  try {
    console.log(`📦 [TRACK] Agent tracking order: ${orderNumber}`);
    
    if (!session?.shop || !session?.accessToken) {
      return { 
        found: false, 
        error: "Shopify session not configured",
        agentHint: "I need Shopify credentials to track orders."
      };
    }

    const cleanOrderNumber = orderNumber.replace(/^[#\s]+/, "").trim();
    if (!cleanOrderNumber || !/^\d+$/.test(cleanOrderNumber)) {
      return { 
        found: false, 
        error: "Invalid order number format",
        agentHint: "Please provide a valid order number (numbers only, e.g., 1001 or #1001)."
      };
    }

    const shop = session.shop;
    const accessToken = session.accessToken;

    const gql = `
      query GetOrder($query: String!) {
        orders(first: 1, query: $query) {
          edges {
            node {
              id
              name
              createdAt
              displayFulfillmentStatus
              financialStatus
              totalPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              lineItems(first: 10) {
                edges {
                  node {
                    title
                    quantity
                    originalTotalSet {
                      shopMoney {
                        amount
                        currencyCode
                      }
                    }
                    variant {
                      title
                    }
                  }
                }
              }
              shippingAddress {
                name
                address1
                city
                province
                country
                zip
              }
              customer {
                displayName
                email
              }
            }
          }
        }
      }
    `;

    const data = await shopifyGraphQL(shop, accessToken, gql, {
      query: `name:#${cleanOrderNumber}`
    });

    const orderEdge = data.orders?.edges?.[0];
    const order = orderEdge?.node;
    
    if (!order) {
      return { 
        found: false, 
        error: `Order #${cleanOrderNumber} not found`,
        agentHint: `I couldn't find order #${cleanOrderNumber}. Please check the order number and try again.`
      };
    }

    return {
      found: true,
      order: {
        id: order.id,
        name: order.name,
        number: cleanOrderNumber,
        date: order.createdAt,
        status: order.displayFulfillmentStatus || "PROCESSING",
        total: parseFloat(order.totalPriceSet?.shopMoney?.amount || "0.00").toFixed(2),
        currency: order.totalPriceSet?.shopMoney?.currencyCode || "USD",
        items: order.lineItems?.edges?.map(edge => ({
          title: edge.node.title,
          variant: edge.node.variant?.title,
          quantity: edge.node.quantity,
          price: parseFloat(edge.node.originalTotalSet?.shopMoney?.amount || "0.00").toFixed(2)
        })) || []
      }
    };

  } catch (err) {
    console.error("❌ [TRACK] Agent tracking error:", err.message);
    return {
      found: false,
      error: `Failed to track order: ${err.message}`,
      agentHint: "I'm having trouble accessing order information."
    };
  }
}

// =========================
// SIMPLIFIED FAQS
// =========================
export async function getShopifyFAQs(topic, shopContext) {
  console.log(`📚 [FAQS] Agent getting FAQs for topic: "${topic || 'general'}"`);
  
  const faqMap = {
    general: [
      {
        question: "What is your return policy?",
        answer: "We offer a 30-day return policy for unused items in original packaging with tags attached."
      },
      {
        question: "How long does shipping take?",
        answer: "Standard shipping: 3-5 business days. Express: 1-2 business days. Free shipping on orders over $50."
      },
      {
        question: "What payment methods do you accept?",
        answer: "We accept Visa, Mastercard, American Express, PayPal, Apple Pay, and Google Pay."
      }
    ]
  };

  return {
    success: true,
    topic: topic || "general",
    faqs: faqMap[topic] || faqMap.general
  };
}

// =========================
// SIMPLIFIED CHECKOUT CREATION
// =========================
export async function createDraftOrderAndInvoice(productId, shopContext, session) {
  try {
    console.log(`🛒 [CHECKOUT] Agent creating order for product: ${productId}`);
    
    if (!session?.shop || !session?.accessToken) {
      return { 
        success: false, 
        error: "Shopify session not configured",
        agentHint: "I need Shopify credentials to process your order."
      };
    }

    const shop = session.shop;
    const accessToken = session.accessToken;

    // Simple draft order creation
    const gql = `
      mutation CreateDraftOrder($input: DraftOrderInput!) {
        draftOrderCreate(input: $input) {
          draftOrder {
            id
            invoiceUrl
            name
            totalPrice
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const data = await shopifyGraphQL(shop, accessToken, gql, {
      input: {
        lineItems: [
          {
            title: "Product Purchase",
            quantity: 1,
            originalUnitPrice: "0.00"
          }
        ],
        note: "AI Assistant order request"
      }
    });

    const draftOrder = data.draftOrderCreate?.draftOrder;
    const errors = data.draftOrderCreate?.userErrors || [];
    
    if (errors.length > 0) {
      return {
        success: false,
        error: errors[0]?.message || "Failed to create order"
      };
    }

    if (!draftOrder) {
      return {
        success: false,
        error: "Failed to create draft order"
      };
    }

    return {
      success: true,
      orderNumber: draftOrder.name.replace("#", ""),
      invoiceUrl: draftOrder.invoiceUrl,
      total: draftOrder.totalPrice
    };

  } catch (err) {
    console.error("❌ [CHECKOUT] Agent checkout error:", err.message);
    return {
      success: false,
      error: `Failed to create order: ${err.message}`
    };
  }
}

// =========================
// HELPER FUNCTIONS
// =========================
async function findProductByIdentifier(shop, accessToken, identifier) {
  try {
    const gql = `
      query FindProduct($query: String!) {
        products(first: 1, query: $query) {
          edges {
            node {
              id
              title
              handle
            }
          }
        }
      }
    `;
    
    const data = await shopifyGraphQL(shop, accessToken, gql, { 
      query: `handle:${identifier} OR title:${identifier}` 
    });
    
    return data.products?.edges?.[0]?.node || null;
  } catch (err) {
    console.log(`🔍 [FIND] Search failed:`, err.message);
    return null;
  }
}

function cleanDescription(html = "", limit = DEFAULT_CONFIG.productDescriptionLimit) {
  if (!html) return "";
  
  let text = html.replace(/<[^>]+>/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  
  if (limit > 0 && text.length > limit) {
    text = text.substring(0, limit).trim() + '...';
  }
  
  return text;
}

export default {
  searchShopifyProducts,
  getProductDetails,
  trackShopifyOrder,
  getShopifyFAQs,
  createDraftOrderAndInvoice
};