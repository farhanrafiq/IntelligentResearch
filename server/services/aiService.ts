import OpenAI from "openai";
import { AIResponse, SearchSource } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export class AIService {
  async generateResponse(
    query: string, 
    sources: SearchSource[], 
    mode: string = "research",
    model: string = "gpt-4o"
  ): Promise<AIResponse> {
    try {
      switch (model) {
        case "gpt-4o":
          return await this.generateWithOpenAI(query, sources, mode);
        case "claude":
          return await this.generateWithClaude(query, sources, mode);
        case "deepseek":
          return await this.generateWithDeepSeek(query, sources, mode);
        default:
          return await this.generateWithOpenAI(query, sources, mode);
      }
    } catch (error) {
      console.error("AI generation failed:", error);
      throw new Error("Failed to generate AI response");
    }
  }

  private async generateWithOpenAI(query: string, sources: SearchSource[], mode: string): Promise<AIResponse> {
    const systemPrompt = this.getSystemPrompt(mode);
    const sourceContext = sources.map((source, index) => 
      `Source ${index + 1}: ${source.title}\nURL: ${source.url}\nContent: ${source.description}\n`
    ).join('\n');

    const userPrompt = `Query: ${query}\n\nSources:\n${sourceContext}\n\nPlease provide a comprehensive response based on the sources above. Include reasoning steps if in research mode.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      content: result.content || "No response generated",
      reasoning: result.reasoning || [],
      sources,
      model: "gpt-4o",
      mode
    };
  }

  private async generateWithClaude(query: string, sources: SearchSource[], mode: string): Promise<AIResponse> {
    // Placeholder for Claude API integration
    // In a real implementation, you would use the Anthropic Claude API
    throw new Error("Claude API integration not implemented");
  }

  private async generateWithDeepSeek(query: string, sources: SearchSource[], mode: string): Promise<AIResponse> {
    // Placeholder for DeepSeek API integration
    // In a real implementation, you would use the DeepSeek API
    throw new Error("DeepSeek API integration not implemented");
  }

  private getSystemPrompt(mode: string): string {
    const basePrompt = `You are QuantaFONS AI, a revolutionary AI-powered search platform. Respond with valid JSON in this format: {"content": "your response", "reasoning": ["step1", "step2", "step3"]}`;
    
    switch (mode) {
      case "research":
        return `${basePrompt} Provide detailed, comprehensive analysis with step-by-step reasoning. Include multiple perspectives and cite specific sources.`;
      case "summary":
        return `${basePrompt} Provide a concise, well-structured summary of the key points. Focus on the most important information.`;
      case "eli5":
        return `${basePrompt} Explain like I'm 5 years old. Use simple language, analogies, and examples that a child could understand.`;
      default:
        return basePrompt;
    }
  }
}

export const aiService = new AIService();
