import OpenAI from "openai";
import { IntentAnalysis, SearchPrediction, UserPattern } from "@shared/intent-schema";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || "default_key" 
});

export class IntentService {
  private userPatterns: Map<string, UserPattern> = new Map();

  async analyzeIntent(query: string, userId?: number, sessionId?: string): Promise<IntentAnalysis> {
    try {
      const userPattern = sessionId ? this.userPatterns.get(sessionId) : undefined;
      const context = userPattern ? `User history: ${userPattern.searchHistory.slice(-5).join(', ')}` : '';
      
      const prompt = `Analyze the search intent for this query: "${query}"
      ${context}
      
      Respond with JSON matching this structure:
      {
        "primaryIntent": "research|factual_lookup|comparison|explanation|tutorial|news|analysis|creative|troubleshooting|enterprise_data",
        "confidence": 0.0-1.0,
        "secondaryIntents": ["intent1", "intent2"],
        "suggestedMode": "research|summary|eli5",
        "suggestedSources": ["source_type1", "source_type2"],
        "contextualKeywords": ["keyword1", "keyword2"],
        "complexity": "simple|intermediate|advanced|expert",
        "timeRelevance": "realtime|recent|historical|timeless",
        "language": "en",
        "searchPatterns": ["pattern1", "pattern2"]
      }`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return result as IntentAnalysis;
    } catch (error) {
      console.error("Intent analysis failed:", error);
      // Return default intent analysis
      return {
        primaryIntent: "research",
        confidence: 0.5,
        secondaryIntents: [],
        suggestedMode: "research",
        suggestedSources: ["web"],
        contextualKeywords: query.split(' ').slice(0, 5),
        complexity: "intermediate",
        timeRelevance: "recent",
        language: "en",
        searchPatterns: []
      };
    }
  }

  async predictNextSearches(currentQuery: string, userId?: number, sessionId?: string): Promise<SearchPrediction> {
    try {
      const userPattern = sessionId ? this.userPatterns.get(sessionId) : undefined;
      const context = userPattern ? `Previous queries: ${userPattern.searchHistory.join(', ')}` : '';
      
      const prompt = `Based on the current search "${currentQuery}" predict what the user might search for next.
      ${context}
      
      Respond with JSON:
      {
        "nextLikelyQueries": ["query1", "query2", "query3"],
        "relatedTopics": ["topic1", "topic2"],
        "followUpQuestions": ["question1", "question2"],
        "domainSpecificQueries": ["domain_query1", "domain_query2"],
        "userJourney": "beginning|exploring|deep_diving|concluding"
      }`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return result as SearchPrediction;
    } catch (error) {
      console.error("Search prediction failed:", error);
      return {
        nextLikelyQueries: [],
        relatedTopics: [],
        followUpQuestions: [],
        domainSpecificQueries: [],
        userJourney: "exploring"
      };
    }
  }

  updateUserPattern(sessionId: string, query: string, mode: string, userId?: number) {
    let pattern = this.userPatterns.get(sessionId) || {
      sessionId,
      userId,
      searchHistory: [],
      preferredModes: [],
      commonTopics: [],
      averageSessionLength: 0,
      searchFrequency: "regular",
      expertiseLevel: "intermediate",
      preferredComplexity: "intermediate",
      interactionPatterns: {}
    };

    pattern.searchHistory.push(query);
    pattern.preferredModes.push(mode);
    
    // Keep only last 50 searches
    if (pattern.searchHistory.length > 50) {
      pattern.searchHistory = pattern.searchHistory.slice(-50);
    }
    
    this.userPatterns.set(sessionId, pattern);
  }

  getUserPattern(sessionId: string): UserPattern | undefined {
    return this.userPatterns.get(sessionId);
  }

  // Advanced learning algorithm that adapts to user patterns
  async adaptSearchAlgorithm(query: string, sessionId: string): Promise<{
    enhancedQuery: string;
    searchWeight: Record<string, number>;
    prioritySources: string[];
  }> {
    const pattern = this.getUserPattern(sessionId);
    if (!pattern) {
      return {
        enhancedQuery: query,
        searchWeight: {},
        prioritySources: []
      };
    }

    // Analyze user's search patterns and preferences
    const commonTopics = this.extractCommonTopics(pattern.searchHistory);
    const preferredComplexity = this.determinePreferredComplexity(pattern);
    
    // Enhance query based on user patterns
    const enhancedQuery = await this.enhanceQueryWithContext(query, commonTopics, preferredComplexity);
    
    return {
      enhancedQuery,
      searchWeight: this.calculateSearchWeights(pattern),
      prioritySources: this.determinePrioritySources(pattern)
    };
  }

  private extractCommonTopics(searchHistory: string[]): string[] {
    // Simple keyword frequency analysis
    const wordCount = new Map<string, number>();
    
    searchHistory.forEach(query => {
      const words = query.toLowerCase().split(/\W+/).filter(word => word.length > 3);
      words.forEach(word => {
        wordCount.set(word, (wordCount.get(word) || 0) + 1);
      });
    });
    
    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  private determinePreferredComplexity(pattern: UserPattern): string {
    // Analyze query complexity over time
    const complexityIndicators = pattern.searchHistory.map(query => {
      if (query.length > 100 || query.includes("analysis") || query.includes("compare")) return "expert";
      if (query.length > 50 || query.includes("how") || query.includes("why")) return "advanced";
      if (query.includes("what") || query.includes("explain")) return "intermediate";
      return "simple";
    });
    
    const complexityCount = complexityIndicators.reduce((acc, complexity) => {
      acc[complexity] = (acc[complexity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(complexityCount)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || "intermediate";
  }

  private async enhanceQueryWithContext(query: string, commonTopics: string[], complexity: string): Promise<string> {
    if (commonTopics.length === 0) return query;
    
    const contextualTerms = commonTopics.slice(0, 3).join(", ");
    return `${query} (context: ${contextualTerms}, level: ${complexity})`;
  }

  private calculateSearchWeights(pattern: UserPattern): Record<string, number> {
    const weights: Record<string, number> = {
      recency: 1.0,
      authority: 1.0,
      relevance: 1.0,
      depth: 1.0
    };
    
    // Adjust weights based on user preferences
    if (pattern.expertiseLevel === "expert") {
      weights.depth = 1.5;
      weights.authority = 1.3;
    } else if (pattern.expertiseLevel === "novice") {
      weights.relevance = 1.5;
      weights.recency = 1.2;
    }
    
    return weights;
  }

  private determinePrioritySources(pattern: UserPattern): string[] {
    const baseSources = ["academic", "news", "official", "community"];
    
    if (pattern.expertiseLevel === "expert") {
      return ["academic", "research", "technical", "official"];
    } else if (pattern.expertiseLevel === "novice") {
      return ["educational", "community", "tutorial", "official"];
    }
    
    return baseSources;
  }
}

export const intentService = new IntentService();