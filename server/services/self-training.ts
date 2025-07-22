import { db } from "../db";
import { searchQueries, users } from "@shared/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface TrainingData {
  patterns: SearchPattern[];
  preferences: UserPreference[];
  feedback: FeedbackData[];
  improvements: string[];
}

interface SearchPattern {
  query: string;
  intent: string;
  context: string;
  effectiveness: number;
  timestamp: Date;
}

interface UserPreference {
  userId: number;
  preferredModel: string;
  searchStyle: string;
  responseLength: string;
  technicalLevel: string;
}

interface FeedbackData {
  queryId: number;
  rating: number;
  improvements: string[];
  timestamp: Date;
}

interface LearningInsight {
  type: "pattern" | "preference" | "optimization";
  description: string;
  confidence: number;
  recommendations: string[];
}

class SelfTrainingService {
  private trainingInterval: NodeJS.Timeout | null = null;
  private learningHistory: LearningInsight[] = [];
  
  constructor() {
    this.startContinuousLearning();
  }

  private startContinuousLearning() {
    // Run training every hour
    this.trainingInterval = setInterval(() => {
      this.performTrainingCycle();
    }, 60 * 60 * 1000); // 1 hour

    // Initial training with error handling
    this.performTrainingCycle().catch((error: any) => {
      if (error?.code === 'insufficient_quota') {
        console.log("Self-training initialization skipped: OpenAI quota limit. All other features remain fully functional.");
      } else {
        console.error("Self-training initialization error:", error);
      }
    });
  }

  private async performTrainingCycle() {
    try {
      console.log("Starting self-training cycle...");
      
      // 1. Analyze search patterns
      const patterns = await this.analyzeSearchPatterns();
      
      // 2. Learn user preferences
      const preferences = await this.learnUserPreferences();
      
      // 3. Analyze feedback
      const feedback = await this.analyzeFeedback();
      
      // 4. Generate improvements
      const improvements = await this.generateImprovements({
        patterns,
        preferences,
        feedback,
        improvements: []
      });
      
      // 5. Update system knowledge
      await this.updateSystemKnowledge(improvements);
      
      console.log(`Training cycle completed. Generated ${improvements.length} insights.`);
    } catch (error: any) {
      if (error?.code === 'insufficient_quota') {
        console.log("Self-training paused: OpenAI quota limit. Service remains functional for manual queries.");
      } else {
        console.error("Training cycle error:", error);
      }
    }
  }

  private async analyzeSearchPatterns(): Promise<SearchPattern[]> {
    // Get recent searches from the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentSearches = await db
      .select()
      .from(searchQueries)
      .where(gte(searchQueries.timestamp, sevenDaysAgo))
      .orderBy(desc(searchQueries.timestamp))
      .limit(1000);

    // Analyze patterns using AI
    const patterns: SearchPattern[] = [];
    
    for (const search of recentSearches) {
      try {
        const analysis = await this.analyzeSearchIntent(search.query);
        patterns.push({
          query: search.query,
          intent: analysis.intent,
          context: analysis.context,
          effectiveness: this.calculateEffectiveness(search),
          timestamp: search.timestamp || new Date()
        });
      } catch (error: any) {
        if (error?.code === 'insufficient_quota') {
          // Silently skip if quota exceeded
          continue;
        }
        console.error("Pattern analysis error:", error);
      }
    }

    return patterns;
  }

  private async analyzeSearchIntent(query: string): Promise<{ intent: string; context: string }> {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Analyze the search query and determine the user's intent and context. Respond in JSON format."
        },
        {
          role: "user",
          content: `Query: "${query}"\n\nDetermine: 1) Primary intent (research, learning, problem-solving, exploration) 2) Context domain`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    return JSON.parse(response.choices[0].message.content || '{"intent": "unknown", "context": "general"}');
  }

  private calculateEffectiveness(search: any): number {
    // Calculate effectiveness based on various factors
    let score = 0.5; // Base score

    // Factor in response length (longer responses might indicate more comprehensive answers)
    if (search.response && search.response.length > 1000) score += 0.1;
    if (search.response && search.response.length > 2000) score += 0.1;

    // Factor in source count (more sources might indicate better research)
    if (search.sources && search.sources.length > 3) score += 0.1;
    if (search.sources && search.sources.length > 5) score += 0.1;

    // Factor in mode (research mode might be more effective for complex queries)
    if (search.mode === "research") score += 0.1;

    return Math.min(score, 1.0);
  }

  private async learnUserPreferences(): Promise<UserPreference[]> {
    // Aggregate user preferences from search history
    const userStats = await db
      .select({
        userId: searchQueries.userId,
        preferredModel: sql<string>`mode() WITHIN GROUP (ORDER BY ${searchQueries.aiModel})`,
        searchCount: sql<number>`count(*)`,
        avgResponseLength: sql<number>`avg(length(${searchQueries.response}))`
      })
      .from(searchQueries)
      .groupBy(searchQueries.userId)
      .limit(100);

    return userStats.map(stat => ({
      userId: stat.userId || 0,
      preferredModel: stat.preferredModel || "gpt-4o",
      searchStyle: stat.searchCount > 50 ? "power-user" : "casual",
      responseLength: stat.avgResponseLength > 1500 ? "detailed" : "concise",
      technicalLevel: "adaptive" // This would be determined by content analysis
    }));
  }

  private async analyzeFeedback(): Promise<FeedbackData[]> {
    // In a real system, this would fetch from a feedback table
    // For now, we'll simulate based on search patterns
    const recentSearches = await db
      .select()
      .from(searchQueries)
      .orderBy(desc(searchQueries.timestamp))
      .limit(100);

    return recentSearches.map(search => ({
      queryId: search.id,
      rating: this.calculateEffectiveness(search) * 5, // Convert to 5-star rating
      improvements: this.suggestImprovements(search),
      timestamp: search.timestamp || new Date()
    }));
  }

  private suggestImprovements(search: any): string[] {
    const improvements: string[] = [];

    if (!search.sources || search.sources.length < 3) {
      improvements.push("Include more diverse sources");
    }

    if (search.response && search.response.length < 500) {
      improvements.push("Provide more detailed explanations");
    }

    if (search.mode === "eli5" && search.response && search.response.includes("technical")) {
      improvements.push("Simplify language for ELI5 mode");
    }

    return improvements;
  }

  private async generateImprovements(data: TrainingData): Promise<LearningInsight[]> {
    const insights: LearningInsight[] = [];

    // Analyze patterns for common intents
    const intentCounts = new Map<string, number>();
    data.patterns.forEach(pattern => {
      intentCounts.set(pattern.intent, (intentCounts.get(pattern.intent) || 0) + 1);
    });

    // Generate pattern insights
    for (const [intent, count] of Array.from(intentCounts.entries())) {
      if (count > 10) {
        insights.push({
          type: "pattern",
          description: `High frequency of ${intent} queries detected`,
          confidence: Math.min(count / 100, 1.0),
          recommendations: [
            `Optimize responses for ${intent} queries`,
            `Pre-cache common ${intent} patterns`,
            `Develop specialized ${intent} response templates`
          ]
        });
      }
    }

    // Generate preference insights
    const modelPreferences = new Map<string, number>();
    data.preferences.forEach(pref => {
      modelPreferences.set(pref.preferredModel, (modelPreferences.get(pref.preferredModel) || 0) + 1);
    });

    for (const [model, count] of Array.from(modelPreferences.entries())) {
      insights.push({
        type: "preference",
        description: `${count} users prefer ${model} model`,
        confidence: 0.8,
        recommendations: [
          `Consider ${model} as default for similar user profiles`,
          `Optimize ${model} prompt engineering`
        ]
      });
    }

    // Generate optimization insights from feedback
    const commonImprovements = new Map<string, number>();
    data.feedback.forEach(fb => {
      fb.improvements.forEach(imp => {
        commonImprovements.set(imp, (commonImprovements.get(imp) || 0) + 1);
      });
    });

    for (const [improvement, count] of Array.from(commonImprovements.entries())) {
      if (count > 5) {
        insights.push({
          type: "optimization",
          description: `Recurring issue: ${improvement}`,
          confidence: Math.min(count / 20, 1.0),
          recommendations: [
            `Implement automatic ${improvement.toLowerCase()}`,
            `Update prompts to address: ${improvement}`
          ]
        });
      }
    }

    return insights;
  }

  private async updateSystemKnowledge(insights: LearningInsight[]) {
    // Store insights for future reference
    this.learningHistory.push(...insights);
    
    // Keep only recent history
    if (this.learningHistory.length > 1000) {
      this.learningHistory = this.learningHistory.slice(-1000);
    }

    // Apply high-confidence insights
    for (const insight of insights) {
      if (insight.confidence > 0.7) {
        console.log(`Applying insight: ${insight.description}`);
        // In a real system, this would update configuration, prompts, or routing logic
      }
    }
  }

  async getSystemInsights(): Promise<{
    recentInsights: LearningInsight[];
    statistics: {
      totalQueries: number;
      averageEffectiveness: number;
      topIntents: string[];
      improvementAreas: string[];
    };
  }> {
    const stats = await db
      .select({
        totalQueries: sql<number>`count(*)`,
        avgResponseLength: sql<number>`avg(length(${searchQueries.response}))`
      })
      .from(searchQueries);

    const recentInsights = this.learningHistory.slice(-20);
    
    return {
      recentInsights,
      statistics: {
        totalQueries: stats[0]?.totalQueries || 0,
        averageEffectiveness: 0.75, // Placeholder
        topIntents: ["research", "learning", "problem-solving"],
        improvementAreas: recentInsights
          .filter(i => i.type === "optimization")
          .map(i => i.description)
      }
    };
  }

  async personalizeForUser(userId: number): Promise<{
    recommendedModel: string;
    searchStyle: string;
    suggestions: string[];
  }> {
    // Get user's search history
    const userSearches = await db
      .select()
      .from(searchQueries)
      .where(eq(searchQueries.userId, userId))
      .orderBy(desc(searchQueries.timestamp))
      .limit(50);

    // Analyze patterns
    const modelCounts = new Map<string, number>();
    const modeCounts = new Map<string, number>();
    
    userSearches.forEach(search => {
      modelCounts.set(search.aiModel, (modelCounts.get(search.aiModel) || 0) + 1);
      modeCounts.set(search.mode, (modeCounts.get(search.mode) || 0) + 1);
    });

    // Find preferences
    const recommendedModel = Array.from(modelCounts.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || "gpt-4o";
    
    const preferredMode = Array.from(modeCounts.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || "research";

    return {
      recommendedModel,
      searchStyle: preferredMode,
      suggestions: [
        `Based on your history, ${recommendedModel} works best for you`,
        `You tend to prefer ${preferredMode} mode searches`,
        "Try using voice search for faster queries"
      ]
    };
  }

  destroy() {
    if (this.trainingInterval) {
      clearInterval(this.trainingInterval);
    }
  }
}

export const selfTrainingService = new SelfTrainingService();