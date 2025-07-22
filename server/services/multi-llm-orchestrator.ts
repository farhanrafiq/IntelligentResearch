import OpenAI from "openai";
import { SearchSource, AIResponse } from "@shared/schema";

interface LLMOptions {
  model: string;
  mode: "research" | "summary" | "eli5";
  thinkingEnabled: boolean;
  agentRole: string;
}

class MultiLLMOrchestrator {
  private openai: OpenAI | null = null;

  constructor() {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ 
        apiKey: process.env.OPENAI_API_KEY 
      });
    }
  }

  private getSystemPrompt(mode: string, agentRole: string): string {
    const basePrompt = `You are QuantaFONS AI, an advanced AI research assistant. Your role is: ${agentRole}.`;
    
    switch (mode) {
      case "research":
        return `${basePrompt} Provide comprehensive, well-researched analysis with multiple perspectives. Include detailed explanations, cite sources thoroughly, and explore various angles of the topic. Structure your response with clear sections and subsections.`;
      case "summary":
        return `${basePrompt} Provide a concise, focused summary that captures the key points and actionable insights. Be clear and direct while maintaining accuracy. Prioritize the most important information.`;
      case "eli5":
        return `${basePrompt} Explain complex topics using simple language, analogies, and everyday examples that anyone can understand. Avoid jargon and technical terms. Make it engaging and easy to follow.`;
      default:
        return basePrompt;
    }
  }

  private async generateWithOpenAI(
    query: string, 
    sources: SearchSource[], 
    options: LLMOptions
  ): Promise<AIResponse> {
    if (!this.openai || !process.env.OPENAI_API_KEY) {
      // Return demo response immediately without making API calls
      return this.generateFallbackResponse(query, sources, options);
    }

    const systemPrompt = this.getSystemPrompt(options.mode, options.agentRole);
    const sourcesContext = sources.map((source, index) => 
      `[${index + 1}] ${source.title}\n${source.description}\nSource: ${source.url}\nDomain: ${source.domain}\n`
    ).join('\n');

    const userPrompt = `Query: ${query}

Available sources:
${sourcesContext}

Please provide a comprehensive response based on the query and available sources. ${options.thinkingEnabled ? 'Include your reasoning process.' : ''} Make sure to:

1. Directly address the user's question
2. Use information from the provided sources
3. Cite sources using [1], [2], [3] format
4. Provide actionable insights where applicable
5. Structure your response clearly

${options.mode === "research" ? "Provide a thorough analysis with multiple perspectives and detailed explanations." : ""}
${options.mode === "summary" ? "Focus on the key points and most important information." : ""}
${options.mode === "eli5" ? "Use simple language and analogies that anyone can understand." : ""}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: options.mode === "summary" ? 800 : 1500,
      });

      const content = response.choices[0].message.content || "";
      
      // Extract reasoning if thinking is enabled
      let reasoning: string[] = [];
      if (options.thinkingEnabled && content.includes("reasoning:") || content.includes("thinking:")) {
        // Simple extraction - in production, you might want more sophisticated parsing
        reasoning = ["AI reasoning and analysis process integrated into response"];
      }

      return {
        content,
        reasoning: reasoning.length > 0 ? reasoning : undefined,
        sources,
        model: options.model,
        mode: options.mode,
      };
    } catch (error: any) {
      console.error("OpenAI API error:", error);
      
      // Provide detailed error information
      if (error.code === 'insufficient_quota') {
        throw new Error("OpenAI API quota exceeded. Please check your API key credits and billing settings.");
      } else if (error.code === 'invalid_api_key') {
        throw new Error("Invalid OpenAI API key. Please check your API key configuration.");
      } else if (error.status === 429) {
        throw new Error("OpenAI API rate limit exceeded. Please try again in a moment.");
      } else {
        throw new Error(`OpenAI API error: ${error.message}`);
      }
    }
  }

  private generateFallbackResponse(
    query: string, 
    sources: SearchSource[], 
    options: LLMOptions
  ): AIResponse {
    const fallbackContent = `I apologize, but I'm currently unable to process your query "${query}" due to API limitations. 

Based on the search results, here's what I found:

${sources.map((source, index) => `**[${index + 1}] ${source.title}**
${source.description}
Source: ${source.url}
`).join('\n')}

To get full AI-powered responses, please ensure:
1. OpenAI API key is configured with sufficient credits
2. API key has proper permissions
3. Network connectivity is stable

You can still browse the search results above for relevant information about your query.`;

    return {
      content: fallbackContent,
      sources,
      model: options.model,
      mode: options.mode,
    };
  }

  async generateResponse(
    query: string,
    sources: SearchSource[],
    options: LLMOptions
  ): Promise<AIResponse> {
    // Check if OpenAI API key is available first to prevent wasting credits
    if (!process.env.OPENAI_API_KEY) {
      console.log("No OpenAI API key found, using demo mode to prevent credit usage");
      return this.generateFallbackResponse(query, sources, options);
    }
    
    try {
      // Always try OpenAI first
      if (options.model.startsWith('gpt')) {
        return await this.generateWithOpenAI(query, sources, options);
      }
      
      // Fallback for other models (Claude, DeepSeek, etc.)
      // For now, we'll use the fallback response
      console.log(`Model ${options.model} not yet implemented, using fallback`);
      return this.generateFallbackResponse(query, sources, options);
      
    } catch (error) {
      console.error("LLM generation error:", error);
      return this.generateFallbackResponse(query, sources, options);
    }
  }

  async generateStreamingResponse(
    query: string,
    sources: SearchSource[],
    options: LLMOptions,
    onChunk: (chunk: string) => void
  ): Promise<AIResponse> {
    if (!this.openai || !options.model.startsWith('gpt')) {
      // For non-OpenAI models or missing API key, return regular response
      return this.generateResponse(query, sources, options);
    }

    const systemPrompt = this.getSystemPrompt(options.mode, options.agentRole);
    const sourcesContext = sources.map((source, index) => 
      `[${index + 1}] ${source.title}\n${source.description}\nSource: ${source.url}\n`
    ).join('\n');

    const userPrompt = `Query: ${query}

Available sources:
${sourcesContext}

Please provide a comprehensive response based on the query and available sources.`;

    try {
      const stream = await this.openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: options.mode === "summary" ? 800 : 1500,
        stream: true,
      });

      let fullContent = "";
      
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullContent += content;
          onChunk(content);
        }
      }

      return {
        content: fullContent,
        sources,
        model: options.model,
        mode: options.mode,
      };
    } catch (error) {
      console.error("Streaming error:", error);
      return this.generateResponse(query, sources, options);
    }
  }
}

export const multiLLMOrchestrator = new MultiLLMOrchestrator();