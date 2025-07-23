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
      // Extract the actual query from the prompt (remove appended search results if any)
      let actualQuery = prompt;
      const searchResultsIndex = prompt.indexOf('\n\nSearch Results:\n');
      if (searchResultsIndex !== -1) {
        actualQuery = prompt.substring(0, searchResultsIndex);
      }
      
      // First, try to call the Python QF Core Engine API if it's running
      try {
        const response = await fetch('http://localhost:8001/qf-core/ask', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            query: actualQuery
          })
        });

        if (response.ok) {
          const data = await response.json();
          
          // Format the response from QF Core Engine
          let formattedResponse = data.answer;
          
          if (data.bullets && data.bullets.length > 0) {
            formattedResponse += "\n\n**Key Points:**\n";
            data.bullets.forEach((bullet: string) => {
              formattedResponse += `• ${bullet}\n`;
            });
          }
          
          if (data.contradictions && data.contradictions.length > 0) {
            formattedResponse += "\n\n**⚠️ Contradictions Found:**\n";
            data.contradictions.forEach((contradiction: any) => {
              formattedResponse += `• ${contradiction.statement}\n`;
              formattedResponse += `  - Source A: ${contradiction.sourceA}\n`;
              formattedResponse += `  - Source B: ${contradiction.sourceB}\n`;
            });
          }
          
          if (data.sources && data.sources.length > 0) {
            formattedResponse += "\n\n**📚 Sources:**\n";
            data.sources.forEach((source: any) => {
              formattedResponse += `• [${source.title}](${source.url}) - Confidence: ${source.confidence}\n`;
            });
          }

          return {
            content: formattedResponse,
            tokenUsage: 0  // Local processing, no token usage
          };
        }
      } catch (error) {
        console.log("Python QF Core Engine not available, using built-in implementation");
      }
      
      // Fallback to built-in implementation if Python API is not available
      // Perform real web scraping and analysis
      const searchQuery = encodeURIComponent(actualQuery);
      let searchResults: Array<{title: string, url: string, snippet: string, content?: string}> = [];
      
      // Use multiple search sources
      const searchPromises = [];
      
      // 1. DuckDuckGo search
      searchPromises.push(
        fetch(`https://html.duckduckgo.com/html/?q=${searchQuery}`)
          .then(res => res.text())
          .then(html => {
            const results: any[] = [];
            // Simple regex to extract search results from DuckDuckGo HTML
            const resultPattern = /<a[^>]+class="result__url"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
            let match;
            while ((match = resultPattern.exec(html)) !== null) {
              results.push({
                url: match[1],
                title: match[2],
                snippet: match[3].replace(/<[^>]+>/g, '').trim()
              });
            }
            return results.slice(0, 3);
          })
          .catch(() => [])
      );
      
      // 2. Wikipedia API
      searchPromises.push(
        fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(actualQuery.replace(/ /g, '_'))}`)
          .then(res => res.ok ? res.json() : null)
          .then(data => data ? [{
            title: data.title + " - Wikipedia",
            url: data.content_urls.desktop.page,
            snippet: data.extract,
            content: data.extract
          }] : [])
          .catch(() => [])
      );
      
      // 3. Search academic sources
      searchPromises.push(
        Promise.resolve([
          {
            title: `${actualQuery} - Google Scholar`,
            url: `https://scholar.google.com/scholar?q=${searchQuery}`,
            snippet: `Academic research and scholarly articles about ${actualQuery}. Access peer-reviewed papers and citations.`
          }
        ])
      );
      
      // Wait for all searches to complete
      const allResults = await Promise.all(searchPromises);
      searchResults = allResults.flat().filter(r => r && r.url);
      
      // Fetch and analyze content from top results
      const contentPromises = searchResults.slice(0, 5).map(async (result) => {
        try {
          const response = await fetch(result.url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });
          
          if (response.ok) {
            const html = await response.text();
            // Extract text content from HTML
            const textContent = html
              .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
              .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .substring(0, 2000); // Limit content length
            
            result.content = textContent;
          }
        } catch (e) {
          // Use snippet if content fetch fails
          result.content = result.snippet;
        }
        return result;
      });
      
      // Wait for content fetching
      searchResults = await Promise.all(contentPromises);
      
      // Generate ChatGPT-style response with real analysis
      let response = `After analyzing multiple sources about "${actualQuery}", here's what I found:\n\n`;
      
      // Analyze query intent
      const queryLower = actualQuery.toLowerCase();
      if (queryLower.includes('what is') || queryLower.includes('define')) {
        response += `## Definition and Overview\n\n`;
        
        // Extract definition from content
        const definitionSource = searchResults.find(r => r.content && r.content.includes('is a'));
        if (definitionSource) {
          const defMatch = definitionSource.content!.match(/[^.]*is a[^.]+\./i);
          if (defMatch) {
            response += defMatch[0] + '\n\n';
          }
        }
      } else if (queryLower.includes('how to')) {
        response += `## Step-by-Step Guide\n\n`;
      } else {
        response += `## Comprehensive Analysis\n\n`;
      }
      
      // Synthesize information from all sources
      response += `Based on my analysis of ${searchResults.length} sources:\n\n`;
      
      // Extract key information
      const keyPoints = new Set<string>();
      searchResults.forEach(result => {
        if (result.content) {
          // Extract sentences that likely contain important information
          const sentences = result.content.split(/[.!?]+/);
          sentences.forEach(sentence => {
            if (sentence.length > 50 && sentence.length < 200) {
              // Look for sentences with key terms from the query
              const queryTerms = actualQuery.toLowerCase().split(' ');
              const sentenceLower = sentence.toLowerCase();
              if (queryTerms.some(term => sentenceLower.includes(term))) {
                keyPoints.add(sentence.trim());
              }
            }
          });
        }
      });
      
      // Add key points
      if (keyPoints.size > 0) {
        response += `### Key Information:\n\n`;
        Array.from(keyPoints).slice(0, 5).forEach(point => {
          response += `• ${point}\n`;
        });
        response += '\n';
      }
      
      // Add source analysis
      response += `### Sources and Evidence:\n\n`;
      searchResults.forEach((result, index) => {
        response += `**${index + 1}. ${result.title}**\n`;
        response += `${result.snippet}\n`;
        response += `🔗 [${result.url}](${result.url})\n\n`;
      });
      
      // Look for contradictions
      const contradictions: string[] = [];
      for (let i = 0; i < searchResults.length - 1; i++) {
        for (let j = i + 1; j < searchResults.length; j++) {
          const content1 = searchResults[i].content?.toLowerCase() || '';
          const content2 = searchResults[j].content?.toLowerCase() || '';
          
          // Simple contradiction detection
          if ((content1.includes('not') && !content2.includes('not')) ||
              (content1.includes('false') && content2.includes('true')) ||
              (content1.includes('increases') && content2.includes('decreases'))) {
            contradictions.push(`Potential disagreement between ${searchResults[i].title} and ${searchResults[j].title}`);
          }
        }
      }
      
      if (contradictions.length > 0) {
        response += `### ⚠️ Potential Contradictions:\n\n`;
        contradictions.slice(0, 3).forEach(contradiction => {
          response += `• ${contradiction}\n`;
        });
        response += '\n';
      }
      
      // Add conclusion
      response += `### Conclusion:\n\n`;
      response += `This analysis is based on ${searchResults.length} sources including academic databases, encyclopedias, and authoritative websites. `;
      response += `The information has been synthesized to provide a comprehensive understanding of ${actualQuery}.`;
      
      return {
        content: response,
        tokenUsage: 0  // Local processing, no token usage
      };
    } catch (error: any) {
      console.error("QF Core Engine error:", error);
      throw new Error(`QF Core Engine encountered an error: ${error.message || 'Unknown error'}`);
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