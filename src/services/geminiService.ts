/** Gemini AI service class */
class GeminiService {
  /** Enhanced product search using Gemini AI */
  async searchProducts(
    query: string,
    context?: {
      maxPrice?: number;
      categories?: string[];
      location?: { lat: number; lon: number };
      userPreferences?: {
        dietaryRestrictions?: string[];
        preferredBrands?: string[];
      };
    }
  ) {
    // In a real implementation, this would call the Gemini API
    // For now, we return a structured response based on the query
    
    const lowerQuery = query.toLowerCase();
    
    // Determine intent from query
    const intent = this.determineIntent(lowerQuery);
    
    // Build search criteria
    const searchCriteria: any = {
      isActive: true,
    };
    
    // Apply category filter if specified
    if (context?.categories && context.categories.length > 0) {
      searchCriteria.category = { $in: context.categories };
    }
    
    // Apply price filter if specified
    if (context?.maxPrice !== undefined) {
      searchCriteria.price = { $lte: context.maxPrice };
    }
    
    // The actual Gemini API call would return relevance scores and match reasons
    // Here we simulate a realistic response structure
    return {
      query,
      intent,
      results: this.simulateProductSearch(searchCriteria, lowerQuery),
      aiInsights: this.generateAIInsights(intent, lowerQuery),
    };
  }

  /** Get product recommendations based on user history and preferences */
  async getRecommendations(
    userId: string,
    context?: {
      recentOrders?: string[];
      favoriteCategories?: string[];
      excludedProductIds?: string[];
      occasion?: string;
      budgetRange?: [number, number];
    }
  ) {
    // In real implementation, would query user's order history
    // For now, return simulated recommendations
    
    return {
      recommendations: this.simulateRecommendations(context),
      generatedAt: new Date().toISOString(),
    };
  }

  /** Parse natural language order request */
  async parseNaturalLanguageOrder(
    text: string,
    userId: string,
    preferredDeliveryTime?: string
  ) {
    // Extract items, stores, constraints from natural language
    const parsed = this.parseOrderText(text, preferredDeliveryTime);
    
    return {
      parsedIntent: parsed,
      generatedAt: new Date().toISOString(),
    };
  }

  /** Determine the intent of the user's query */
  private determineIntent(query: string): string {
    if (query.includes("organic") || query.includes("natural")) return "organic_search";
    if (query.includes("cheap") || query.includes("affordable") || query.includes("budget")) return "budget_search";
    if (query.includes("delivery") || query.includes("arrive")) return "delivery_planning";
    if (query.includes("best") || query.includes("top") || query.includes("recommend")) return "recommendations";
    if (query.includes("allergic") || query.includes("allergy")) return "dietary_restrictions";
    return "general_search";
  }

  /** Simulate product search based on criteria */
  private simulateProductSearch(criteria: any, query: string) {
    // In real implementation, this would query MongoDB with the criteria
    // For now, return mock products
    
    const mockProducts = [
      {
        id: "prod_001",
        name: "Organic Whole Milk",
        store: "Fresh Mart",
        price: 120,
        rating: 4.8,
        matchReason: "Matches organic criteria within 5km radius",
      },
      {
        id: "prod_002",
        name: "Fresh Whole Wheat Bread",
        store: "Bakery House",
        price: 45,
        rating: 4.5,
        matchReason: "Wheat-based, suitable for regular diet",
      },
      {
        id: "prod_003",
        name: "Free Range Eggs",
        store: "Eco Farm",
        price: 85,
        rating: 4.9,
        matchReason: "Free range, high protein content",
      },
    ];
    
    // Filter based on query keywords
    return mockProducts.filter((product) => {
      const matches = [
        query.includes("organic") && product.name.toLowerCase().includes("organic"),
        query.includes("fresh") && product.name.toLowerCase().includes("fresh"),
        query.includes("bread") && product.name.toLowerCase().includes("bread"),
        query.includes("egg") && product.name.toLowerCase().includes("egg"),
        true, // Always include at least one result
      ];
      return matches.some((m) => m);
    });
  }

  /** Simulate recommendations based on context */
  private simulateRecommendations(context?: any) {
    const products = [
      { id: "prod_003", name: "Free Range Eggs", price: 85, reason: "Protein-rich for breakfast" },
      { id: "prod_004", name: "Organic Milk", price: 120, reason: "Daily essentials match" },
      { id: "prod_005", name: "Whole Wheat Bread", price: 45, reason: "Pairs well with eggs" },
    ];
    
    return context
      ? products.filter((p) => {
          if (context?.excludedProductIds?.includes(p.id)) return false;
          if (context?.budgetRange && p.price < context.budgetRange[0]) return false;
          if (context?.budgetRange && p.price > context.budgetRange[1]) return false;
          return true;
        })
      : products;
  }

  /** Parse natural language order text */
  private parseOrderText(text: string, preferredDeliveryTime?: string) {
    const items: Array<{ productName: string; quantity: number; store: string }> = [];
    const lowerText = text.toLowerCase();
    
    // Common grocery items and their typical quantities
    const itemPatterns: RegExp[] = [
      /(\d+)\s?(?:dozen|pack|kg|liters?|bottles?)\s+(\w+)/gi,
      /(\w+)(?:\s+(?:by|per|each))/gi,
    ];
    
    // Simple item extraction
    const commonItems = ["milk", "bread", "eggs", "rice", "vegetables", "fruits", "chicken", "meat"];
    
    commonItems.forEach((item) => {
      const itemRegex = new RegExp(`\\b${item}\\b`, "i");
      if (itemRegex.test(lowerText)) {
        // Check if quantity is specified
        const qtyMatch = lowerText.match(new RegExp(`(\\d+)\\s*${item}`, "i"));
        const quantity = qtyMatch ? parseInt(qtyMatch[1]) : 1;
        
        // Determine store based on context
        const store = this.determineStoreForItem(item, lowerText);
        
        items.push({
          productName: item,
          quantity,
          store,
        });
      }
    });
    
    // Determine constraints
    const constraints = {
      maxTotal: 0,
      storeFilter: "",
      deliveryTime: preferredDeliveryTime,
    };
    
    // Check for budget constraint
    const budgetMatch = lowerText.match(/under\s?(\d+)/i);
    if (budgetMatch) {
      constraints.maxTotal = parseInt(budgetMatch[1]);
    }
    
    // Check for store mention
    const storeMatch = lowerText.match(/\b(at|from)\s+(\w+)/i);
    if (storeMatch) {
      constraints.storeFilter = storeMatch[2];
    }
    
    return {
      items,
      storeId: "", // Would be resolved based on store filter
      estimatedTotal: this.estimateTotal(items),
      constraints,
    };
  }

  /** Determine which store an item typically comes from */
  private determineStoreForItem(item: string, text: string): string {
    const storeMap: Record<string, string> = {
      milk: "Fresh Mart",
      bread: "Bakery House",
      eggs: "Eco Farm",
      rice: "General Store",
      vegetables: "Fresh Mart",
      fruits: "Fresh Mart",
      chicken: "Fresh Mart",
      meat: "Fresh Mart",
    };
    return storeMap[item] || "Super Market";
  }

  /** Estimate total from items */
  private estimateTotal(items: any[]): number {
    const prices: Record<string, number> = {
      milk: 120,
      bread: 45,
      eggs: 85,
      rice: 200,
      vegetables: 150,
      fruits: 180,
      chicken: 350,
      meat: 400,
    };
    
    return items.reduce((total, item) => {
      const price = prices[item.productName.toLowerCase()] || 50;
      return total + price * item.quantity;
    }, 0);
  }

  /** Generate AI insights based on intent and query */
  private generateAIInsights(intent: string, query: string) {
    const insights: Record<string, any> = {
      organic_search: {
        intent: "Looking for organic products",
        priceRange: "100-300 BDT",
        recommendedFilters: ["organic", "within 5km"],
      },
      budget_search: {
        intent: "Looking for affordable options",
        priceRange: "50-200 BDT",
        recommendedFilters: ["budget-friendly", "on-sale"],
      },
      delivery_planning: {
        intent: "Planning delivery",
        priceRange: " varies by store",
        recommendedFilters: ["delivery-available"],
      },
      recommendations: {
        intent: "Product recommendations based on history",
        priceRange: "varies by product",
        recommendedFilters: ["previously purchased"],
      },
    };
    
    return insights[intent] || insights.general_search;
  }
}

export default new GeminiService();