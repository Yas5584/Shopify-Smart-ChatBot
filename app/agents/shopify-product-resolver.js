// shopify-product-resolver.js - CORRECTED VERSION
import { searchShopifyProducts } from "../services/shopify-tools.server.js";
import { CallChat } from "../services/llm.server.js";

// =========================
// UTILITIES
// =========================
function tokenize(text = "") {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function tokenOverlapScore(a = "", b = "") {
  const ta = new Set(tokenize(a));
  const tb = new Set(tokenize(b));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = new Set([...ta, ...tb]).size;
  return inter / (union || 1);
}

function parseOrdinalIndex(message = "") {
  const ordMap = {
    first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
    sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
    "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, "5th": 5,
    "6th": 6, "7th": 7, "8th": 8, "9th": 9, "10th": 10
  };
  
  // Exact number
  const numMatch = message.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (numMatch) return parseInt(numMatch[1], 10);
  
  // Ordinal word
  for (const [word, value] of Object.entries(ordMap)) {
    const re = new RegExp(`\\b${word}\\b`, "i");
    if (re.test(message)) return value;
  }
  
  return null;
}

function containsPronounRef(message = "") {
  const pronouns = ["this", "that", "these", "those", "it", "the one", "that one", "this one"];
  const low = message.toLowerCase();
  return pronouns.some(p => {
    const regex = new RegExp(`\\b${p}\\b`, "i");
    return regex.test(low);
  });
}

async function extractSearchQueryWithLLM(message = "") {
  try {
    const prompt = `Extract ONLY the product search keywords from this message. Return keywords only.

Message: "${message}"

Examples:
"show me red shoes" → "red shoes"
"what's the price of wireless headphones?" → "wireless headphones"
"i want to see laptops" → "laptops"
"tell me about product #3" → "" (empty for ordinal references)

Keywords:`;
    
    const out = await CallChat(prompt);
    return out.trim();
  } catch {
    return message.replace(/\b\d+\b|\b(this|that|it|one)\b/gi, '').trim();
  }
}

function scoreProduct(product = {}, query = "", state = {}, ordinalIndex = null) {
  let score = 0;
  
  // Title match (highest weight)
  score += 5 * tokenOverlapScore(product.title || "", query);
  
  // Handle matches
  if (product.handle?.toLowerCase().includes(query.toLowerCase())) score += 4;
  
  // Description match
  score += 2 * tokenOverlapScore(product.description || "", query);
  
  // Type/Vendor match
  if (product.type && query.toLowerCase().includes(product.type.toLowerCase())) score += 2;
  if (product.vendor && query.toLowerCase().includes(product.vendor.toLowerCase())) score += 1.5;
  
  // Context bonuses
  if (state.lastShownProducts?.some(p => p.id === product.id)) score += 3;
  
  // Ordinal selection bonus
  if (ordinalIndex && state.lastShownProducts) {
    const idx = ordinalIndex - 1;
    if (state.lastShownProducts[idx]?.id === product.id) score += 10; // Strong bonus
  }
  
  // Recently selected bonus
  if (state.selectedProductId === product.id) score += 4;
  
  // Availability bonus
  if (product.available !== false && product.inventory > 0) score += 1;
  
  return Math.max(0, score);
}

// =========================
// MAIN RESOLVER
// =========================
export async function resolveProduct(message, state = {}) {
  console.log(`🔍 [RESOLVER] Resolving: "${message}"`);
  
  const trimmed = (message || "").trim();
  if (!trimmed) {
    return { type: "none", reason: "empty_message" };
  }
  
  const { lastShownProducts = [], selectedProductId } = state;
  const ordinalIndex = parseOrdinalIndex(message);
  
  // =========================
  // 1. ORDINAL SELECTION
  // =========================
  if (ordinalIndex && lastShownProducts.length >= ordinalIndex) {
    const product = lastShownProducts[ordinalIndex - 1];
    if (product) {
      console.log(`✅ [RESOLVER] Ordinal selection #${ordinalIndex}: ${product.title}`);
      return { type: "single", product, reason: "ordinal_selection" };
    }
  }
  
  // =========================
  // 2. PRONOUN REFERENCE
  // =========================
  if (containsPronounRef(message) && selectedProductId) {
    const product = lastShownProducts.find(p => p.id === selectedProductId);
    if (product) {
      console.log(`✅ [RESOLVER] Pronoun reference: ${product.title}`);
      return { type: "single", product, reason: "pronoun_reference" };
    }
  }
  
  // =========================
  // 3. EXPLICIT LIST REQUEST
  // =========================
  const listRegex = /\b(all products?|list products?|show products?|show all|everything)\b/i;
  if (listRegex.test(message)) {
    console.log(`📋 [RESOLVER] List request detected`);
    
    if (!state.shopContext || !state.session) {
      return { type: "none", reason: "missing_shop_context" };
    }
    
    try {
      const result = await searchShopifyProducts(
        "",
        state.shopContext,
        state.session
      );
      
      if (!result.success || !result.products?.length) {
        return { type: "none", reason: "no_products_found" };
      }
      
      // Score all products
      const ranked = result.products
        .map(p => ({ 
          product: p, 
          score: scoreProduct(p, "", state),
          index: result.products.indexOf(p)
        }))
        .sort((a, b) => b.score - a.score);
      
      console.log(`📊 [RESOLVER] Found ${ranked.length} products`);
      return { type: "multiple", products: ranked.slice(0, 10) };
      
    } catch (error) {
      console.error(`❌ [RESOLVER] Search error:`, error.message);
      return { type: "none", reason: "search_failed", error: error.message };
    }
  }
  
  // =========================
  // 4. EXTRACT SEARCH QUERY
  // =========================
  const searchQuery = await extractSearchQueryWithLLM(message);
  console.log(`🔎 [RESOLVER] Search query: "${searchQuery}"`);
  
  if (!searchQuery && !ordinalIndex) {
    return { type: "none", reason: "no_search_terms" };
  }
  
  // =========================
  // 5. SEARCH SHOPIFY
  // =========================
  if (!state.shopContext || !state.session) {
    return { type: "none", reason: "missing_shop_context" };
  }
  
  let searchResult;
  try {
    searchResult = await searchShopifyProducts(
      searchQuery,
      state.shopContext,
      state.session
    );
    
    if (!searchResult.success) {
      throw new Error(searchResult.error || "Search failed");
    }
    
    const candidates = searchResult.products || [];
    console.log(`📦 [RESOLVER] Found ${candidates.length} candidates`);
    
    if (candidates.length === 0) {
      return { type: "none", reason: "no_candidates" };
    }
    
    // =========================
    // 6. SCORE AND RANK
    // =========================
    const ranked = candidates
      .map(p => ({
        product: p,
        score: scoreProduct(p, searchQuery, state, ordinalIndex)
      }))
      .sort((a, b) => b.score - a.score);
    
    const top = ranked[0];
    const second = ranked[1];
    const threshold = 3.0;
    
    // Check for clear winner
    if (top && top.score >= threshold && 
        (!second || top.score - second.score >= 1.5)) {
      console.log(`🏆 [RESOLVER] Clear match: ${top.product.title} (score: ${top.score.toFixed(2)})`);
      return { type: "single", product: top.product, reason: "clear_match" };
    }
    
    // Check ordinal index in ranked results
    if (ordinalIndex && ranked.length >= ordinalIndex) {
      const ordinalProduct = ranked[ordinalIndex - 1];
      if (ordinalProduct.score > 0) {
        return { type: "single", product: ordinalProduct.product, reason: "ordinal_in_results" };
      }
    }
    
    // Return multiple possibilities
    const topN = ranked
      .filter(r => r.score > 0.5)
      .slice(0, 6);
    
    if (topN.length === 1) {
      return { type: "single", product: topN[0].product, reason: "single_viable" };
    }
    
    console.log(`🤔 [RESOLVER] Multiple matches: ${topN.length} products`);
    return { type: "multiple", products: topN, reason: "multiple_matches" };
    
  } catch (error) {
    console.error(`❌ [RESOLVER] Shopify API error:`, error.message);
    
    // Fallback to last shown products
    if (lastShownProducts.length > 0 && searchQuery) {
      const fallbackRanked = lastShownProducts
        .map(p => ({
          product: p,
          score: scoreProduct(p, searchQuery, state)
        }))
        .filter(r => r.score > 1)
        .sort((a, b) => b.score - a.score);
      
      if (fallbackRanked.length === 1) {
        return { type: "single", product: fallbackRanked[0].product, reason: "fallback_match" };
      } else if (fallbackRanked.length > 1) {
        return { type: "multiple", products: fallbackRanked, reason: "fallback_multiple" };
      }
    }
    
    return { type: "none", reason: "api_error", error: error.message };
  }
}

export default { resolveProduct };