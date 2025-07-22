import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from "@google/genai";
import type { SearchSource } from "@shared/schema";

export interface LLMModel {
  id: string;
  name: string;
  provider: string;
  strengths: string[];
  costPerToken: number;
  maxTokens: number;
  available: boolean;
}

export interface TaskType {
  id: string;
  name: string;
  preferredModels: string[];
  description: string;
}

export const AVAILABLE_MODELS: LLMModel[] = [
  // OpenAI Models
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    strengths: ["writing", "general", "creative"],
    costPerToken: 0.00003,
    maxTokens: 128000,
    available: !!process.env.OPENAI_API_KEY
  },
  {
    id: "o1-preview",
    name: "o1 Preview",
    provider: "OpenAI",
    strengths: ["reasoning", "complex-problems", "analysis"],
    costPerToken: 0.00015,
    maxTokens: 128000,
    available: !!process.env.OPENAI_API_KEY
  },

  // Anthropic Claude Models
  {
    id: "claude-sonnet-4-20250514",
    name: "Claude 4.0 Sonnet",
    provider: "Anthropic",
    strengths: ["reasoning", "analysis", "critique", "coding"],
    costPerToken: 0.00003,
    maxTokens: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },
  {
    id: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    strengths: ["coding", "technical", "reasoning"],
    costPerToken: 0.00003,
    maxTokens: 200000,
    available: !!process.env.ANTHROPIC_API_KEY
  },

  // Google Gemini Models
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google", 
    strengths: ["multimodal", "vision", "research", "analysis"],
    costPerToken: 0.000035,
    maxTokens: 2000000,
    available: !!process.env.GEMINI_API_KEY
  },

  // DeepSeek Models
  {
    id: "deepseek-chat",
    name: "DeepSeek Chat",
    provider: "DeepSeek",
    strengths: ["coding", "development", "technical"],
    costPerToken: 0.00001,
    maxTokens: 64000,
    available: !!process.env.DEEPSEEK_API_KEY
  },

  // Mistral Models
  {
    id: "mistral-large",
    name: "Mistral Large",
    provider: "Mistral",
    strengths: ["efficiency", "cost-effective", "general"],
    costPerToken: 0.00002,
    maxTokens: 32000,
    available: !!process.env.MISTRAL_API_KEY
  },

  // QF Core Engine - Local AI
  {
    id: "qf-core-engine",
    name: "QF Core Engine (Local AI)",
    provider: "QuantaFONS",
    strengths: ["local", "no-api", "self-training", "web-search", "fact-extraction"],
    costPerToken: 0.0,  // Free - runs locally
    maxTokens: 10000,
    available: true  // Always available as it's local
  }
];

export const TASK_TYPES: TaskType[] = [
  {
    id: "reasoning",
    name: "Deep Reasoning & Analysis",
    preferredModels: ["claude-sonnet-4-20250514", "o1-preview", "gemini-2.5-pro"],
    description: "Complex problem solving, logical analysis, critical thinking"
  },
  {
    id: "coding",
    name: "Code Development",
    preferredModels: ["deepseek-chat", "claude-3-5-sonnet-20241022", "gpt-4o"],
    description: "Programming, code review, technical implementation"
  },
  {
    id: "writing",
    name: "Creative Writing",
    preferredModels: ["gpt-4o", "claude-sonnet-4-20250514", "mistral-large"],
    description: "Content creation, copywriting, creative tasks"
  },
  {
    id: "research",
    name: "Research & Analysis",
    preferredModels: ["gemini-2.5-pro", "claude-sonnet-4-20250514", "o1-preview"],
    description: "Information gathering, data analysis, research synthesis"
  },
  {
    id: "multimodal",
    name: "Vision & Multimodal",
    preferredModels: ["gemini-2.5-pro", "gpt-4o", "claude-sonnet-4-20250514"],
    description: "Image analysis, visual content, multimodal tasks"
  }
];

export class MultiLLMOrchestrator {
  private openai: OpenAI | null = null;
  private anthropic: Anthropic | null = null;
  private gemini: GoogleGenAI | null = null;
  private deepseekClient: OpenAI | null = null;
  private tokenUsage: Map<string, number> = new Map();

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
    
    if (process.env.DEEPSEEK_API_KEY) {
      this.deepseekClient = new OpenAI({ 
        baseURL: "https://api.deepseek.com",
        apiKey: process.env.DEEPSEEK_API_KEY 
      });
    }
  }

  selectOptimalModel(taskType: string, userPreference?: string): string {
    if (userPreference && this.isModelAvailable(userPreference)) {
      return userPreference;
    }

    const task = TASK_TYPES.find(t => t.id === taskType);
    if (!task) {
      return this.getDefaultModel();
    }

    // Find first available preferred model
    for (const modelId of task.preferredModels) {
      if (this.isModelAvailable(modelId)) {
        return modelId;
      }
    }

    return this.getDefaultModel();
  }

  async generateResponse(
    modelId: string,
    prompt: string,
    systemPrompt?: string,
    maxTokens: number = 4000
  ): Promise<{content: string, tokenUsage: number, cost: number}> {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId);
    if (!model || !model.available) {
      throw new Error(`Model ${modelId} is not available`);
    }

    let content: string;
    let tokenUsage: number;

    try {
      switch (model.provider) {
        case "OpenAI":
          const openaiResult = await this.callOpenAI(modelId, prompt, systemPrompt, maxTokens);
          content = openaiResult.content;
          tokenUsage = openaiResult.tokenUsage;
          break;
        case "Anthropic":
          const anthropicResult = await this.callAnthropic(modelId, prompt, systemPrompt, maxTokens);
          content = anthropicResult.content;
          tokenUsage = anthropicResult.tokenUsage;
          break;
        case "Google":
          const geminiResult = await this.callGemini(modelId, prompt, systemPrompt, maxTokens);
          content = geminiResult.content;
          tokenUsage = geminiResult.tokenUsage;
          break;
        case "DeepSeek":
          const deepseekResult = await this.callDeepSeek(modelId, prompt, systemPrompt, maxTokens);
          content = deepseekResult.content;
          tokenUsage = deepseekResult.tokenUsage;
          break;
        case "QuantaFONS":
          const qfResult = await this.callQFCoreEngine(modelId, prompt, systemPrompt, maxTokens);
          content = qfResult.content;
          tokenUsage = qfResult.tokenUsage;
          break;
        default:
          throw new Error(`Provider ${model.provider} not implemented`);
      }

      // Track usage
      const currentUsage = this.tokenUsage.get(modelId) || 0;
      this.tokenUsage.set(modelId, currentUsage + tokenUsage);

      const cost = tokenUsage * model.costPerToken;

      return { content, tokenUsage, cost };
    } catch (error) {
      console.error(`LLM generation failed for ${modelId}:`, error);
      throw error;
    }
  }

  private async callOpenAI(modelId: string, prompt: string, systemPrompt?: string, maxTokens: number = 4000) {
    if (!this.openai) throw new Error("OpenAI client not initialized");

    const messages: any[] = [];
    if (systemPrompt) {
      messages.push({ role: "system", content: systemPrompt });
    }
    messages.push({ role: "user", content: prompt });

    const response = await this.openai.chat.completions.create({
      model: modelId,
      messages,
      max_tokens: maxTokens,
      temperature: 0.7
    });

    return {
      content: response.choices[0].message.content || "",
      tokenUsage: response.usage?.total_tokens || 0
    };
  }

  private async callAnthropic(modelId: string, prompt: string, systemPrompt?: string, maxTokens: number = 4000) {
    if (!this.anthropic) throw new Error("Anthropic client not initialized");

    const response = await this.anthropic.messages.create({
      model: modelId,
      system: systemPrompt || "You are a helpful AI assistant.",
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens,
      temperature: 0.7
    });

    return {
      content: response.content[0].type === "text" ? response.content[0].text : "",
      tokenUsage: response.usage.input_tokens + response.usage.output_tokens
    };
  }

  private async callGemini(modelId: string, prompt: string, systemPrompt?: string, maxTokens: number = 4000) {
    if (!this.gemini) throw new Error("Gemini client not initialized");

    const fullPrompt = systemPrompt ? `${systemPrompt}\n\nUser: ${prompt}` : prompt;

    const response = await this.gemini.models.generateContent({
      model: modelId,
      config: {
        temperature: 0.7,
        maxOutputTokens: maxTokens
      },
      contents: fullPrompt
    });

    return {
      content: response.text || "",
      tokenUsage: 1000 // Estimate since Gemini doesn't return exact token count
    };
  }

  private async callDeepSeek(modelId: string, prompt: string, systemPrompt?: string, maxTokens: number = 4000) {
    if (!this.deepseekClient) throw new Error("DeepSeek client not initialized");

    const messages: any[] = [];
    if (systemPrompt) {
      messages.push({ role: "system", content: systemPrompt });
    }
    messages.push({ role: "user", content: prompt });

    const response = await this.deepseekClient.chat.completions.create({
      model: modelId,
      messages,
      max_tokens: maxTokens,
      temperature: 0.7
    });

    return {
      content: response.choices[0].message.content || "",
      tokenUsage: response.usage?.total_tokens || 0
    };
  }

  private async callQFCoreEngine(modelId: string, prompt: string, systemPrompt?: string, maxTokens: number = 4000) {
    try {
      const response = await fetch('http://localhost:8001/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: prompt
        })
      });

      if (!response.ok) {
        throw new Error(`QF Core Engine error: ${response.status}`);
      }

      const data = await response.json();
      
      // Format the response from QF Core Engine
      let formattedResponse = data.response;
      
      if (data.reasoning && data.reasoning.length > 0) {
        formattedResponse += "\n\n**Reasoning:**\n";
        data.reasoning.forEach((reason: string) => {
          formattedResponse += `• ${reason}\n`;
        });
      }
      
      if (data.sources && data.sources.length > 0) {
        formattedResponse += "\n**Sources:**\n";
        data.sources.forEach((source: any) => {
          formattedResponse += `• [${source.title}](${source.url})\n`;
        });
      }

      return {
        content: formattedResponse,
        tokenUsage: 0  // Local processing, no token usage
      };
    } catch (error) {
      console.error("QF Core Engine error:", error);
      throw new Error(`QF Core Engine is not running. Please start it with: ./start-qf-core.sh`);
    }
  }

  private isModelAvailable(modelId: string): boolean {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId);
    return model ? model.available : false;
  }

  private getDefaultModel(): string {
    const availableModels = AVAILABLE_MODELS.filter(m => m.available);
    return availableModels.length > 0 ? availableModels[0].id : "gpt-4o";
  }

  getAvailableModels(): LLMModel[] {
    return AVAILABLE_MODELS.filter(model => model.available);
  }

  getTokenUsageStats(): Map<string, number> {
    return this.tokenUsage;
  }

  estimateCost(modelId: string, tokens: number): number {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId);
    return model ? tokens * model.costPerToken : 0;
  }
}

export const multiLLMOrchestrator = new MultiLLMOrchestrator();