import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export interface SearchQuery {
  query: string;
  mode: "research" | "summary" | "eli5";
  sources?: Array<{
    title: string;
    url: string;
    description: string;
    domain: string;
    date?: string;
  }>;
  thinkingEnabled?: boolean;
  agentRole?: string;
}

export interface AIResponse {
  content: string;
  reasoning?: string[];
  model: string;
  mode: string;
  tokensUsed?: number;
}

export class OpenAIService {
  async processSearchQuery(searchQuery: SearchQuery): Promise<AIResponse> {
    const { query, mode, sources = [], thinkingEnabled = true, agentRole = "researcher" } = searchQuery;
    
    // Build context from sources
    const sourceContext = sources.length > 0 
      ? `\n\nBased on these sources:\n${sources.map((source, idx) => 
          `${idx + 1}. ${source.title} (${source.domain})\n   ${source.description}\n   URL: ${source.url}`
        ).join('\n\n')}`
      : '';

    // Role-specific system prompts
    const rolePrompts = {
      researcher: "You are an expert researcher who provides comprehensive, well-sourced analysis.",
      analyst: "You are a data analyst who focuses on patterns, trends, and actionable insights.",
      educator: "You are an educator who explains complex topics clearly and engagingly.",
      consultant: "You are a business consultant who provides strategic recommendations.",
      scientist: "You are a scientist who approaches problems methodically with evidence-based reasoning."
    };

    // Mode-specific instructions
    const modeInstructions = {
      research: "Provide a comprehensive analysis with multiple perspectives, detailed explanations, and thorough citations. Include relevant background information and explore different angles of the topic.",
      summary: "Provide a concise overview focusing on key points and actionable insights. Be direct and highlight the most important information.",
      eli5: "Explain this topic as if talking to a curious 5-year-old. Use simple language, analogies, and everyday examples to make complex concepts easy to understand."
    };

    const systemPrompt = `${rolePrompts[agentRole as keyof typeof rolePrompts] || rolePrompts.researcher}

${modeInstructions[mode]}

${sources.length > 0 ? 'Use the provided sources to inform your response and cite them appropriately.' : 'Provide your best knowledge on the topic.'}

Format your response in clear, readable sections with proper headings when appropriate.`;

    const userPrompt = `${query}${sourceContext}`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: mode === "research" ? 0.7 : mode === "summary" ? 0.3 : 0.8,
        max_tokens: mode === "summary" ? 1000 : 2000,
        top_p: 0.9,
      });

      const content = response.choices[0]?.message?.content || "I couldn't generate a response for this query.";
      const tokensUsed = response.usage?.total_tokens || 0;

      // Generate reasoning steps if thinking is enabled
      let reasoning: string[] = [];
      if (thinkingEnabled && mode === "research") {
        const reasoningResponse = await this.generateReasoning(query, content);
        reasoning = reasoningResponse;
      }

      return {
        content,
        reasoning: reasoning.length > 0 ? reasoning : undefined,
        model: "gpt-4o",
        mode,
        tokensUsed
      };

    } catch (error) {
      console.error("OpenAI API error:", error);
      throw new Error(`Failed to process query with OpenAI: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async generateReasoning(query: string, response: string): Promise<string[]> {
    try {
      const reasoningPrompt = `Given this research query: "${query}"

And this response: "${response.substring(0, 500)}..."

Generate 3-5 brief reasoning steps that explain the thought process behind this analysis. Each step should be a single sentence explaining one aspect of the reasoning.

Return only the reasoning steps, one per line, without numbering or bullets.`;

      const reasoningResponse = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: reasoningPrompt }],
        temperature: 0.3,
        max_tokens: 300,
      });

      const reasoning = reasoningResponse.choices[0]?.message?.content || "";
      return reasoning.split('\n').filter(step => step.trim().length > 0).slice(0, 5);

    } catch (error) {
      console.error("Error generating reasoning:", error);
      return [];
    }
  }

  async generateFollowUpQuestions(query: string, response: string): Promise<string[]> {
    try {
      const followUpPrompt = `Based on this query: "${query}"

And this response: "${response.substring(0, 300)}..."

Generate 3 thoughtful follow-up questions that would help the user explore this topic deeper. Make them specific and actionable.

Return only the questions, one per line.`;

      const followUpResponse = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: followUpPrompt }],
        temperature: 0.6,
        max_tokens: 200,
      });

      const questions = followUpResponse.choices[0]?.message?.content || "";
      return questions.split('\n').filter(q => q.trim().length > 0).slice(0, 3);

    } catch (error) {
      console.error("Error generating follow-up questions:", error);
      return [];
    }
  }
}

export const openaiService = new OpenAIService();