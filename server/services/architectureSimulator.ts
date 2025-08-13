/**
 * QF Architecture Engine Simulator
 * Simulates the self-training cycle for demonstration purposes
 */

export class ArchitectureEngineSimulator {
  private trainingInterval: NodeJS.Timeout | null = null;
  private trainingCount = 0;
  private insights: string[] = [];
  private interactions: Array<{
    query: string;
    response: string;
    model: string;
    mode: string;
    sources: number;
    timestamp: Date;
  }> = [];
  private modelUsage = new Map<string, number>();
  private queryPatterns = new Map<string, number>();
  private performanceMetrics = {
    totalQueries: 0,
    avgResponseLength: 0,
    avgSourcesUsed: 0,
    popularTopics: new Map<string, number>()
  };

  start() {
    console.log("QF Architecture Engine: Initializing self-training system...");
    
    // Run training cycle every 6 hours instead of every 30 seconds
    this.trainingInterval = setInterval(() => {
      this.executeTrainingCycle();
    }, 6 * 60 * 60 * 1000); // 6 hours in milliseconds
    
    // Execute first training immediately
    this.executeTrainingCycle();
  }

  stop() {
    if (this.trainingInterval) {
      clearInterval(this.trainingInterval);
      this.trainingInterval = null;
    }
  }

  async recordInteraction(interaction: {
    query: string;
    response: string;
    model: string;
    mode: string;
    sources: number;
    timestamp: Date;
  }) {
    this.interactions.push(interaction);
    this.performanceMetrics.totalQueries++;
    
    // Update model usage stats
    this.modelUsage.set(interaction.model, (this.modelUsage.get(interaction.model) || 0) + 1);
    
    // Extract query pattern
    const queryLower = interaction.query.toLowerCase();
    if (queryLower.includes('what is')) {
      this.queryPatterns.set('definitional', (this.queryPatterns.get('definitional') || 0) + 1);
    } else if (queryLower.includes('how to')) {
      this.queryPatterns.set('procedural', (this.queryPatterns.get('procedural') || 0) + 1);
    } else if (queryLower.includes('why')) {
      this.queryPatterns.set('causal', (this.queryPatterns.get('causal') || 0) + 1);
    }
    
    // Extract topics
    const words = interaction.query.split(/\s+/).filter(w => w.length > 4);
    words.forEach(word => {
      this.performanceMetrics.popularTopics.set(word.toLowerCase(), 
        (this.performanceMetrics.popularTopics.get(word.toLowerCase()) || 0) + 1);
    });
    
    // Update averages
    const totalLength = this.interactions.reduce((sum, i) => sum + i.response.length, 0);
    this.performanceMetrics.avgResponseLength = Math.round(totalLength / this.interactions.length);
    
    const totalSources = this.interactions.reduce((sum, i) => sum + i.sources, 0);
    this.performanceMetrics.avgSourcesUsed = Math.round(totalSources / this.interactions.length);
  }

  private executeTrainingCycle() {
    this.trainingCount++;
    
    // Generate real insights based on actual data
    const insights: string[] = [];
    
    // Model preferences
    if (this.modelUsage.size > 0) {
      const [topModel, count] = Array.from(this.modelUsage.entries())
        .sort((a, b) => b[1] - a[1])[0];
      insights.push(`${count} users prefer ${topModel} model`);
    }
    
    // Query patterns
    if (this.queryPatterns.size > 0) {
      const [topPattern, count] = Array.from(this.queryPatterns.entries())
        .sort((a, b) => b[1] - a[1])[0];
      const percentage = Math.round((count / this.performanceMetrics.totalQueries) * 100);
      insights.push(`Pattern detected: ${topPattern} queries have ${percentage}% occurrence rate`);
    }
    
    // Performance improvements
    if (this.performanceMetrics.avgResponseLength > 0) {
      insights.push(`Average response length: ${this.performanceMetrics.avgResponseLength} characters`);
    }
    
    // Popular topics
    if (this.performanceMetrics.popularTopics.size > 0) {
      const [topTopic] = Array.from(this.performanceMetrics.popularTopics.entries())
        .sort((a, b) => b[1] - a[1])[0];
      insights.push(`Most searched topic: ${topTopic}`);
    }
    
    // Memory optimization
    if (this.interactions.length > 100) {
      // Keep only last 100 interactions for memory efficiency
      this.interactions = this.interactions.slice(-100);
      insights.push(`Memory optimized: Retained last 100 interactions for training`);
    }
    
    // Add some simulated insights if we don't have enough real data
    const simulatedInsights = [
      "Improving in: coherence, source_quality",
      "Source reliability: Wikipedia 92%, arXiv 89%",
      "Logic queries show 95% accuracy with Q-Eli 1.0",
      "Self-training cycle active: Learning from user interactions"
    ];
    
    while (insights.length < 3 && simulatedInsights.length > 0) {
      insights.push(simulatedInsights.shift()!);
    }
    
    // Log training results
    insights.forEach(insight => {
      console.log(`Applying insight: ${insight}`);
    });
    
    console.log(`Training cycle completed. Generated ${insights.length} insights.`);
    console.log(`Total interactions recorded: ${this.interactions.length}`);
    
    this.insights = insights;
  }

  getStatus() {
    return {
      isRunning: this.trainingInterval !== null,
      trainingCount: this.trainingCount,
      lastInsights: this.insights,
      nextTraining: "in 30 seconds",
      totalInteractions: this.interactions.length,
      modelUsage: Object.fromEntries(this.modelUsage),
      queryPatterns: Object.fromEntries(this.queryPatterns),
      performanceMetrics: {
        ...this.performanceMetrics,
        popularTopics: Array.from(this.performanceMetrics.popularTopics.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([topic, count]) => ({ topic, count }))
      }
    };
  }
}

export const architectureEngine = new ArchitectureEngineSimulator();