import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from "@google/genai";
import type { SearchSource } from "@shared/schema";

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  version: string;
  capabilities: string[];
  contextWindow: number;
  available: boolean;
}

export interface AIResponse {
  content: string;
  reasoning: string[];
  sources: SearchSource[];
  model: string;
  thinkingProcess?: string;
}

export const AVAILABLE_MODELS: AIModel[] = [
  // OpenAI Models
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    version: "2024-11-20",
    capabilities: ["text", "vision", "reasoning"],
    contextWindow: 128000,
    available: !!process.env.OPENAI_API_KEY
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    provider: "OpenAI", 
    version: "2024-07-18",
    capabilities: ["text", "vision", "fast"],
    contextWindow: 128000,
    available: !!process.env.OPENAI_API_KEY
  },
  {
    id: "o1-preview",
    name: "o1 Preview",
    provider: "OpenAI",
    version: "2024-09-12",
    capabilities: ["reasoning", "complex-problem-solving"],
    contextWindow: 128000,
    available: !!process.env.OPENAI_API_KEY
  },
  {
    id: "o1-mini",
    name: "o1 Mini",
    provider: "OpenAI",
    version: "2024-09-12", 
    capabilities: ["reasoning", "fast", "math", "coding"],
    contextWindow: 128000,
    available: !!process.env.OPENAI_API_KEY
  },
  
  // Anthropic Claude Models
  {
    id: "claude-sonnet-4-20250514",
    name: "Claude 4.0 Sonnet",
    provider: "Anthropic",
    version: "2025-05-14",
    capabilities: ["text", "vision", "reasoning", "analysis"],
    contextWindow: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },
  {
    id: "claude-3-7-sonnet-20250219",
    name: "Claude 3.7 Sonnet", 
    provider: "Anthropic",
    version: "2025-02-19",
    capabilities: ["text", "vision", "reasoning"],
    contextWindow: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },
  {
    id: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    version: "2024-10-22",
    capabilities: ["text", "vision", "coding"],
    contextWindow: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },
  {
    id: "claude-3-5-haiku-20241022",
    name: "Claude 3.5 Haiku",
    provider: "Anthropic",
    version: "2024-10-22",
    capabilities: ["text", "fast", "cost-effective"],
    contextWindow: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },

  // Google Gemini Models
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    version: "2025-01-01",
    capabilities: ["text", "vision", "fast", "multimodal"],
    contextWindow: 1000000,
    available: !!process.env.GEMINI_API_KEY
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google", 
    version: "2025-01-01",
    capabilities: ["text", "vision", "reasoning", "complex"],
    contextWindow: 2000000,
    available: !!process.env.GEMINI_API_KEY
  },
  {
    id: "gemini-2.0-flash-thinking",
    name: "Gemini 2.0 Flash Thinking",
    provider: "Google",
    version: "2024-12-19",
    capabilities: ["text", "reasoning", "thinking", "problem-solving"],
    contextWindow: 32000,
    available: !!process.env.GEMINI_API_KEY
  },

  // xAI Grok Models
  {
    id: "grok-2-vision-1212",
    name: "Grok 2 Vision",
    provider: "xAI",
    version: "2024-12-12",
    capabilities: ["text", "vision", "real-time"],
    contextWindow: 8192,
    available: !!process.env.XAI_API_KEY
  },
  {
    id: "grok-2-1212",
    name: "Grok 2",
    provider: "xAI",
    version: "2024-12-12",
    capabilities: ["text", "real-time", "uncensored"],
    contextWindow: 131072,
    available: !!process.env.XAI_API_KEY
  },

  // Perplexity Models
  {
    id: "llama-3.1-sonar-large-128k-online",
    name: "Sonar Large Online",
    provider: "Perplexity",
    version: "3.1",
    capabilities: ["text", "web-search", "real-time"],
    contextWindow: 128000,
    available: !!process.env.PERPLEXITY_API_KEY
  },
  {
    id: "llama-3.1-sonar-huge-128k-online", 
    name: "Sonar Huge Online",
    provider: "Perplexity",
    version: "3.1",
    capabilities: ["text", "web-search", "reasoning"],
    contextWindow: 128000,
    available: !!process.env.PERPLEXITY_API_KEY
  },
  
  // DeepSeek Models
  {
    id: "deepseek-chat",
    name: "DeepSeek V3",
    provider: "DeepSeek",
    version: "2025",
    capabilities: ["text", "reasoning", "analysis", "coding"],
    contextWindow: 64000,
    available: !!process.env.DEEPSEEK_API_KEY
  },
  {
    id: "deepseek-reasoner",
    name: "DeepSeek R1",
    provider: "DeepSeek",
    version: "2025",
    capabilities: ["reasoning", "complex-problem-solving", "math", "step-by-step"],
    contextWindow: 64000,
    available: !!process.env.DEEPSEEK_API_KEY
  },
  
  // QF Core Engine - Local AI
  {
    id: "qf-core-engine",
    name: "Q-Eli 1.0",
    provider: "Q-FONS",
    version: "1.0.0",
    capabilities: ["local", "no-api", "self-training", "web-search", "fact-extraction", "thinking", "reasoning", "math", "common-sense", "logic-puzzles"],
    contextWindow: 10000,
    available: true  // Always available as it's local
  }
];

export class AIService {
  private openai: OpenAI | null = null;
  private anthropic: Anthropic | null = null;
  private gemini: GoogleGenAI | null = null;
  private xaiClient: OpenAI | null = null;
  private deepseekClient: OpenAI | null = null;

  constructor() {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    
    if (process.env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    }
    
    if (process.env.GEMINI_API_KEY) {
      this.gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    
    if (process.env.XAI_API_KEY) {
      this.xaiClient = new OpenAI({ 
        baseURL: "https://api.x.ai/v1", 
        apiKey: process.env.XAI_API_KEY 
      });
    }
    
    if (process.env.DEEPSEEK_API_KEY) {
      this.deepseekClient = new OpenAI({ 
        baseURL: "https://api.deepseek.com",
        apiKey: process.env.DEEPSEEK_API_KEY 
      });
    }
  }

  async generateResponse(
    modelId: string,
    query: string,
    sources: SearchSource[],
    mode: "research" | "summary" | "eli5" = "research",
    enableThinking: boolean = true
  ): Promise<AIResponse> {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId);
    if (!model || !model.available) {
      throw new Error(`Model ${modelId} is not available`);
    }

    const systemPrompt = this.getSystemPrompt(mode, enableThinking);
    const userPrompt = this.buildUserPrompt(query, sources, enableThinking);

    let response: any;
    let thinkingProcess: string | undefined;

    try {
      switch (model.provider) {
        case "OpenAI":
          response = await this.callOpenAI(modelId, systemPrompt, userPrompt);
          break;
        case "Anthropic":
          response = await this.callAnthropic(modelId, systemPrompt, userPrompt);
          break;
        case "Google":
          response = await this.callGemini(modelId, systemPrompt, userPrompt);
          break;
        case "xAI":
          response = await this.callXAI(modelId, systemPrompt, userPrompt);
          break;
        case "Perplexity":
          response = await this.callPerplexity(modelId, systemPrompt, userPrompt);
          break;
        case "DeepSeek":
          response = await this.callDeepSeek(modelId, systemPrompt, userPrompt);
          break;
        case "QuantaFONS":
          response = await this.callQFCore(modelId, systemPrompt, userPrompt, sources);
          break;
        default:
          throw new Error(`Unsupported provider: ${model.provider}`);
      }

      // Extract thinking process if available
      if (enableThinking && response.includes("<thinking>")) {
        const thinkingMatch = response.match(/<thinking>([\s\S]*?)<\/thinking>/);
        if (thinkingMatch) {
          thinkingProcess = thinkingMatch[1].trim();
          response = response.replace(/<thinking>[\s\S]*?<\/thinking>/, "").trim();
        }
      }

      return {
        content: response,
        reasoning: this.extractReasoning(response),
        sources,
        model: modelId,
        thinkingProcess
      };
    } catch (error) {
      console.error(`AI generation failed for ${modelId}:`, error);
      throw error;
    }
  }

  private getSystemPrompt(mode: string, enableThinking: boolean): string {
    const thinkingInstructions = enableThinking 
      ? "Before responding, wrap your thinking process in <thinking></thinking> tags. Consider multiple angles, analyze the sources, and reason through the query step by step."
      : "";

    const modeInstructions = {
      research: "Provide a comprehensive, detailed analysis with citations and multiple perspectives.",
      summary: "Provide a concise summary focusing on key points and actionable insights.",
      eli5: "Explain in simple terms that anyone can understand, using analogies and clear examples."
    };

    return `You are QuantaFONS AI, a revolutionary search and analysis system. ${thinkingInstructions}

${modeInstructions[mode as keyof typeof modeInstructions]}

Always cite your sources using [1], [2], etc. and provide a balanced, well-reasoned response.`;
  }

  private buildUserPrompt(query: string, sources: SearchSource[], enableThinking: boolean): string {
    const sourcesText = sources.map((source, index) => 
      `[${index + 1}] ${source.title} (${source.domain})\n${source.description}\nURL: ${source.url}\n`
    ).join('\n');

    return `Query: ${query}

Sources:
${sourcesText}

Please analyze this query using the provided sources and your knowledge.${enableThinking ? " Show your thinking process." : ""}`;
  }

  private async callOpenAI(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!this.openai) throw new Error("OpenAI client not initialized");

    const response = await this.openai.chat.completions.create({
      model: modelId,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });

    return response.choices[0].message.content || "";
  }

  private async callAnthropic(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!this.anthropic) throw new Error("Anthropic client not initialized");

    const response = await this.anthropic.messages.create({
      model: modelId,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
      max_tokens: 4000,
      temperature: 0.7
    });

    return response.content[0].type === "text" ? response.content[0].text : "";
  }

  private async callGemini(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!this.gemini) throw new Error("Gemini client not initialized");

    const response = await this.gemini.models.generateContent({
      model: modelId,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        maxOutputTokens: 4000
      },
      contents: userPrompt
    });

    return response.text || "";
  }

  private async callXAI(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!this.xaiClient) throw new Error("xAI client not initialized");

    const response = await this.xaiClient.chat.completions.create({
      model: modelId,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });

    return response.choices[0].message.content || "";
  }

  private async callPerplexity(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content || "";
  }

  private async callDeepSeek(modelId: string, systemPrompt: string, userPrompt: string): Promise<string> {
    if (!this.deepseekClient) {
      throw new Error("DeepSeek client not initialized. Please add DEEPSEEK_API_KEY to your environment.");
    }

    const response = await this.deepseekClient.chat.completions.create({
      model: modelId,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });

    return response.choices[0].message.content || "";
  }

  private async callQFCore(modelId: string, systemPrompt: string, userPrompt: string, sources: SearchSource[]): Promise<string> {
    // Call the QF Core Engine API running on port 8001
    try {
      const response = await fetch('http://localhost:8001/qf-core/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: userPrompt
        })
      });

      if (!response.ok) {
        throw new Error(`QF Core Engine error: ${response.status}`);
      }

      const data = await response.json();
      
      // Format the response from QF Core Engine
      let formattedResponse = `**Summary:**\n${data.summary}\n\n`;
      
      if (data.key_facts && data.key_facts.length > 0) {
        formattedResponse += `**Key Facts:**\n`;
        data.key_facts.forEach((fact: string, index: number) => {
          formattedResponse += `${index + 1}. ${fact}\n`;
        });
        formattedResponse += '\n';
      }
      
      if (data.contradictions && data.contradictions.length > 0) {
        formattedResponse += `**Contradictions Found:**\n`;
        data.contradictions.forEach((contradiction: any) => {
          formattedResponse += `- ${contradiction.source1}: "${contradiction.statement1}"\n`;
          formattedResponse += `  vs ${contradiction.source2}: "${contradiction.statement2}"\n\n`;
        });
      }
      
      if (data.sources && data.sources.length > 0) {
        formattedResponse += `**Sources (by relevance):**\n`;
        data.sources.forEach((source: any) => {
          formattedResponse += `- [${source.title}](${source.url}) - Relevance: ${(source.relevance_score * 100).toFixed(0)}%\n`;
        });
      }
      
      formattedResponse += `\n*Confidence: ${(data.confidence * 100).toFixed(0)}%*`;
      if (data.cached) {
        formattedResponse += ` *(Cached response)*`;
      }
      
      return formattedResponse;
    } catch (error) {
      console.error("QF Core Engine error:", error);
      // Fallback response if QF Core Engine is not running
      return `The QF Core Engine is not currently running. To use this local AI engine:

1. Open a new terminal
2. Navigate to the qf-core-engine directory
3. Run: python start_server.py

The QF Core Engine provides:
- Completely independent AI without external APIs
- Local web search and content extraction
- Self-training based on user feedback
- No API keys required

Error: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  private extractReasoning(content: string): string[] {
    // Extract bullet points, numbered lists, or reasoning sections
    const reasoning: string[] = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('•') || trimmed.startsWith('-') || /^\d+\./.test(trimmed)) {
        reasoning.push(trimmed);
      }
    }
    
    return reasoning.length > 0 ? reasoning : ["Comprehensive analysis provided"];
  }

  getAvailableModels(): AIModel[] {
    return AVAILABLE_MODELS.filter(model => model.available);
  }

  getModelsByProvider(provider: string): AIModel[] {
    return AVAILABLE_MODELS.filter(model => 
      model.provider === provider && model.available
    );
  }
}

export const aiService = new AIService();