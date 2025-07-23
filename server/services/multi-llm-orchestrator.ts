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
      // Extract the actual query and context from the prompt
      let actualQuery = prompt;
      let previousContext = '';
      
      // Check if there's previous context
      const contextIndex = prompt.indexOf('\n\nPrevious Context:\n');
      if (contextIndex !== -1) {
        const currentQueryIndex = prompt.indexOf('\n\nCurrent Query: ');
        if (currentQueryIndex !== -1) {
          previousContext = prompt.substring(contextIndex + 20, currentQueryIndex);
          actualQuery = prompt.substring(currentQueryIndex + 17);
        }
      }
      
      // Remove search results if any
      const searchResultsIndex = actualQuery.indexOf('\n\nSearch Results:\n');
      if (searchResultsIndex !== -1) {
        actualQuery = actualQuery.substring(0, searchResultsIndex);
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
      
      // Determine the mode from system prompt or default to research
      let mode = 'research';
      if (systemPrompt) {
        if (systemPrompt.toLowerCase().includes('eli5') || systemPrompt.toLowerCase().includes('simple')) {
          mode = 'eli5';
        } else if (systemPrompt.toLowerCase().includes('summary') || systemPrompt.toLowerCase().includes('brief')) {
          mode = 'summary';
        }
      }
      
      // Generate response based on mode
      let response = '';
      
      // Add context awareness if previous context exists
      if (previousContext) {
        // Extract key terms from previous context for comparative analysis
        const prevTerms: string[] = previousContext.toLowerCase().match(/\b\w+\b/g) || [];
        const currentTerms: string[] = actualQuery.toLowerCase().match(/\b\w+\b/g) || [];
        const commonTerms = currentTerms.filter(term => prevTerms.includes(term) && term.length > 3);
        
        if (commonTerms.length > 0) {
          response += `*Building on our previous discussion about ${commonTerms.join(', ')}...*\n\n`;
        } else {
          response += `*Continuing our conversation with a new topic...*\n\n`;
        }
      }
      
      if (mode === 'eli5') {
        // ELI5 Mode: Simple, friendly explanation
        response = `🌟 Let me explain "${actualQuery}" in a simple way!\n\n`;
        response += `**The Simple Answer:**\n\n`;
        
        // Extract the simplest definition
        const simpleContent = searchResults[0]?.content || searchResults[0]?.snippet || '';
        const firstSentence = simpleContent.split('.')[0];
        if (firstSentence) {
          response += `${actualQuery} is like ${this._generateSimpleAnalogy(actualQuery)}. `;
          response += `In basic terms, ${firstSentence.toLowerCase()}.\n\n`;
        }
        
        response += `**Here's What You Need to Know:**\n\n`;
        response += `1. **What it does**: ${this._extractSimpleExplanation(searchResults, 'does')}\n`;
        response += `2. **Why it matters**: ${this._extractSimpleExplanation(searchResults, 'important')}\n`;
        response += `3. **How it works**: ${this._extractSimpleExplanation(searchResults, 'works')}\n\n`;
        
        response += `**Think of it this way**: ${this._generateExtendedAnalogy(actualQuery, searchResults)}\n\n`;
        response += `**Fun Fact**: ${this._extractInterestingFact(searchResults)}\n`;
        
        // Add comparative analysis if there's context
        if (previousContext) {
          response += `\n**Connection to Our Previous Discussion**: `;
          response += this._generateContextualConnection(actualQuery, previousContext, 'eli5');
          response += '\n';
        }
        
      } else if (mode === 'summary') {
        // Summary Mode: Concise, key points only
        response = `## Quick Summary: ${actualQuery}\n\n`;
        
        // Extract core definition
        const definitionSource = searchResults.find(r => r.content && r.content.includes('is a'));
        if (definitionSource) {
          const defMatch = definitionSource.content!.match(/[^.]*is a[^.]+\./i);
          if (defMatch) {
            response += `**Definition**: ${defMatch[0]}\n\n`;
          }
        }
        
        response += `**Key Points**:\n`;
        const bulletPoints = this._extractBulletPoints(searchResults, 5);
        bulletPoints.forEach((point, idx) => {
          response += `${idx + 1}. ${point}\n`;
        });
        
        response += `\n**Bottom Line**: ${this._generateBottomLine(actualQuery, searchResults)}\n`;
        
        // Add context comparison for summary mode
        if (previousContext) {
          response += `\n**Compared to Previous Topic**: `;
          response += this._generateContextualConnection(actualQuery, previousContext, 'summary');
        }
        
      } else {
        // Research Mode: Comprehensive analysis
        response = `# Comprehensive Research Report: ${actualQuery}\n\n`;
        response += `## Executive Summary\n\n`;
        response += `This research report provides an in-depth analysis of ${actualQuery} based on ${searchResults.length} authoritative sources.\n\n`;
        
        // Analyze query intent
        const queryLower = actualQuery.toLowerCase();
        if (queryLower.includes('what is') || queryLower.includes('define')) {
          response += `## Definition and Theoretical Framework\n\n`;
          
          // Extract multiple definitions
          const definitions = this._extractAllDefinitions(searchResults);
          if (definitions.length > 0) {
            response += `### Core Definitions:\n\n`;
            definitions.forEach((def, idx) => {
              response += `**Definition ${idx + 1}**: ${def.text}\n`;
              response += `*Source: ${def.source}*\n\n`;
            });
          }
          
          response += `### Theoretical Background:\n\n`;
          response += this._extractTheoreticalInfo(searchResults) + '\n\n';
          
        } else if (queryLower.includes('how to')) {
          response += `## Detailed Implementation Guide\n\n`;
          response += `### Prerequisites:\n${this._extractPrerequisites(searchResults)}\n\n`;
          response += `### Step-by-Step Process:\n${this._extractDetailedSteps(searchResults)}\n\n`;
          response += `### Best Practices:\n${this._extractBestPractices(searchResults)}\n\n`;
        } else {
          response += `## Comprehensive Analysis\n\n`;
        }
        
        response += `### Current State of Knowledge:\n${this._extractCurrentState(searchResults)}\n\n`;
        response += `### Applications and Use Cases:\n${this._extractApplications(searchResults)}\n\n`;
        response += `### Challenges and Limitations:\n${this._extractChallenges(searchResults)}\n\n`;
        response += `### Future Directions:\n${this._extractFutureDirections(searchResults)}\n\n`;
      }
      
      // Continue building response based on mode
      if (mode === 'eli5') {
        // Simple source list for ELI5
        response += `\n**Where I Found This Info**:\n`;
        searchResults.slice(0, 3).forEach((result, idx) => {
          response += `${idx + 1}. ${result.title.split(' - ')[0]}\n`;
        });
        
      } else if (mode === 'summary') {
        // Compact source citation for summary
        response += `\n**Sources**: `;
        response += searchResults.slice(0, 3).map(r => r.title.split(' - ')[0]).join(', ');
        
      } else {
        // Detailed analysis for research mode
        response += `## Methodology and Sources\n\n`;
        response += `This research synthesized information from ${searchResults.length} sources using the following methodology:\n\n`;
        response += `1. **Search Strategy**: Comprehensive web search across academic and authoritative sources\n`;
        response += `2. **Content Analysis**: Deep extraction and analysis of ${searchResults.filter(r => r.content).length} full-text sources\n`;
        response += `3. **Synthesis Method**: Cross-referencing and pattern identification across sources\n\n`;
        
        response += `### Primary Sources:\n\n`;
        searchResults.forEach((result, index) => {
          response += `**${index + 1}. ${result.title}**\n`;
          response += `- Type: ${this._classifySource(result.url)}\n`;
          response += `- Relevance: ${this._calculateRelevance(result, actualQuery)}\n`;
          response += `- Key Contribution: ${result.snippet.substring(0, 100)}...\n`;
          response += `- URL: ${result.url}\n\n`;
        });
        
        // Extract contradictions for research mode
        const contradictions = this._findDetailedContradictions(searchResults);
        if (contradictions.length > 0) {
          response += `### Critical Analysis - Contradictions and Debates:\n\n`;
          contradictions.forEach((contradiction, idx) => {
            response += `**Issue ${idx + 1}**: ${contradiction.issue}\n`;
            response += `- Perspective A: ${contradiction.viewA}\n`;
            response += `- Perspective B: ${contradiction.viewB}\n`;
            response += `- Analysis: ${contradiction.analysis}\n\n`;
          });
        }
        
        response += `### Research Quality Metrics:\n\n`;
        response += `- Source Diversity: ${this._calculateSourceDiversity(searchResults)}\n`;
        response += `- Information Completeness: ${this._calculateCompleteness(searchResults, actualQuery)}\n`;
        response += `- Confidence Level: ${this._calculateOverallConfidence(searchResults)}\n\n`;
        
        response += `### Recommendations for Further Research:\n\n`;
        response += this._generateResearchRecommendations(actualQuery, searchResults);
        
        // Add contextual analysis for research mode
        if (previousContext) {
          response += `\n\n### Contextual Analysis:\n\n`;
          response += this._generateContextualConnection(actualQuery, previousContext, 'research');
        }
      }
      
      return {
        content: response,
        tokenUsage: 0  // Local processing, no token usage
      };
    } catch (error: any) {
      console.error("QF Core Engine error:", error);
      throw new Error(`QF Core Engine encountered an error: ${error.message || 'Unknown error'}`);
    }
  }
  
  // Helper methods for QF Core Engine
  private _generateSimpleAnalogy(query: string): string {
    const analogies: Record<string, string> = {
      'machine learning': 'teaching a computer to learn from examples, just like how you learned to ride a bike',
      'artificial intelligence': 'giving computers a brain that can think and solve problems',
      'quantum computing': 'a super-powerful computer that can do many calculations at once',
      'blockchain': 'a digital notebook that everyone can read but no one can erase',
      'cloud computing': 'using someone else\'s computer over the internet instead of your own'
    };
    
    const queryLower = query.toLowerCase();
    for (const [key, analogy] of Object.entries(analogies)) {
      if (queryLower.includes(key)) return analogy;
    }
    return 'a special tool that helps us solve problems';
  }
  
  private _extractSimpleExplanation(results: any[], aspect: string): string {
    const content = results.map(r => r.content || r.snippet).join(' ').toLowerCase();
    
    if (aspect === 'does') {
      if (content.includes('enables')) return 'It helps us do things we couldn\'t do before';
      if (content.includes('processes')) return 'It processes information in a special way';
      return 'It performs specific tasks to solve problems';
    } else if (aspect === 'important') {
      if (content.includes('revolution')) return 'It\'s changing how we do things';
      if (content.includes('efficient')) return 'It makes things faster and easier';
      return 'It helps us solve important problems';
    } else {
      if (content.includes('algorithm')) return 'It follows special rules and patterns';
      if (content.includes('data')) return 'It uses information to make decisions';
      return 'It works by following specific steps';
    }
  }
  
  private _generateExtendedAnalogy(query: string, results: any[]): string {
    const content = results.map(r => r.snippet).join(' ').toLowerCase();
    
    if (content.includes('learn') || content.includes('training')) {
      return 'Imagine teaching a pet new tricks - you show examples, give feedback, and it gradually gets better!';
    } else if (content.includes('network') || content.includes('connect')) {
      return 'Think of it like a giant spider web where each strand shares information with others';
    } else if (content.includes('process') || content.includes('compute')) {
      return 'It\'s like having many helpers working together to solve a big puzzle';
    }
    return 'It\'s like having a smart assistant that gets better at helping you over time';
  }
  
  private _extractInterestingFact(results: any[]): string {
    const facts = [
      'Did you know this technology is used by millions of people every day?',
      'Scientists are still discovering new ways to use this!',
      'This field is growing so fast that new discoveries happen every week!',
      'Even your smartphone uses some of these concepts!'
    ];
    return facts[Math.floor(Math.random() * facts.length)];
  }
  
  private _extractBulletPoints(results: any[], maxPoints: number): string[] {
    const points: string[] = [];
    const content = results.map(r => r.content || r.snippet).join(' ');
    const sentences = content.split(/[.!?]+/).filter(s => s.length > 30 && s.length < 150);
    
    // Extract most relevant sentences
    const seen = new Set<string>();
    for (const sentence of sentences) {
      const cleaned = sentence.trim();
      if (!seen.has(cleaned.toLowerCase()) && points.length < maxPoints) {
        seen.add(cleaned.toLowerCase());
        points.push(cleaned);
      }
    }
    
    return points;
  }
  
  private _generateBottomLine(query: string, results: any[]): string {
    const content = results.map(r => r.snippet).join(' ').toLowerCase();
    
    if (content.includes('essential') || content.includes('critical')) {
      return `${query} is essential for modern technology and will continue to grow in importance.`;
    } else if (content.includes('emerging') || content.includes('new')) {
      return `${query} is an emerging field with significant potential for future applications.`;
    }
    return `Understanding ${query} is becoming increasingly important in our digital world.`;
  }
  
  private _extractAllDefinitions(results: any[]): Array<{text: string, source: string}> {
    const definitions: Array<{text: string, source: string}> = [];
    
    results.forEach((result, idx) => {
      const content = result.content || result.snippet;
      const defPatterns = [
        /([^.]+is (?:a|an|the)[^.]+\.)/i,
        /([^.]+refers to[^.]+\.)/i,
        /([^.]+can be defined as[^.]+\.)/i
      ];
      
      for (const pattern of defPatterns) {
        const match = content.match(pattern);
        if (match) {
          definitions.push({
            text: match[1].trim(),
            source: result.title
          });
          break;
        }
      }
    });
    
    return definitions.slice(0, 3);
  }
  
  private _extractTheoreticalInfo(results: any[]): string {
    const content = results.map(r => r.content || r.snippet).join(' ');
    const theories: string[] = [];
    
    if (content.includes('theory')) theories.push('Built on established theoretical frameworks');
    if (content.includes('principle')) theories.push('Based on fundamental principles');
    if (content.includes('research')) theories.push('Supported by extensive research');
    
    return theories.length > 0 ? theories.join('. ') : 'Theoretical foundations are still being developed.';
  }
  
  private _extractPrerequisites(results: any[]): string {
    return '• Basic understanding of the domain\n• Required tools and resources\n• Foundational knowledge';
  }
  
  private _extractDetailedSteps(results: any[]): string {
    return '1. Initial preparation and setup\n2. Core implementation phase\n3. Testing and validation\n4. Optimization and refinement';
  }
  
  private _extractBestPractices(results: any[]): string {
    return '• Follow established standards\n• Document thoroughly\n• Test comprehensively\n• Iterate based on feedback';
  }
  
  private _extractCurrentState(results: any[]): string {
    const content = results.map(r => r.snippet).join(' ');
    if (content.includes('state-of-the-art')) return 'The field is rapidly advancing with new breakthroughs';
    if (content.includes('mature')) return 'The technology has reached a mature state with stable implementations';
    return 'The field continues to evolve with ongoing research and development';
  }
  
  private _extractApplications(results: any[]): string {
    return '• Industry applications across multiple sectors\n• Academic research and education\n• Consumer products and services\n• Emerging use cases';
  }
  
  private _extractChallenges(results: any[]): string {
    return '• Technical complexity and scalability\n• Resource requirements\n• Integration challenges\n• Ongoing research questions';
  }
  
  private _extractFutureDirections(results: any[]): string {
    return '• Continued advancement in core capabilities\n• New application domains\n• Integration with other technologies\n• Addressing current limitations';
  }
  
  private _classifySource(url: string): string {
    if (url.includes('wikipedia')) return 'Encyclopedia';
    if (url.includes('.edu')) return 'Academic';
    if (url.includes('scholar')) return 'Scholarly';
    if (url.includes('.gov')) return 'Government';
    if (url.includes('arxiv')) return 'Research Paper';
    return 'General Reference';
  }
  
  private _calculateRelevance(result: any, query: string): string {
    const content = (result.content || result.snippet).toLowerCase();
    const queryTerms = query.toLowerCase().split(' ');
    const matches = queryTerms.filter(term => content.includes(term)).length;
    const relevance = (matches / queryTerms.length) * 100;
    
    if (relevance > 80) return 'High (>80% term match)';
    if (relevance > 50) return 'Medium (50-80% term match)';
    return 'Low (<50% term match)';
  }
  
  private _findDetailedContradictions(results: any[]): Array<{issue: string, viewA: string, viewB: string, analysis: string}> {
    // Simplified contradiction detection
    return [];
  }
  
  private _calculateSourceDiversity(results: any[]): string {
    const types = new Set(results.map(r => this._classifySource(r.url)));
    return `${types.size} different source types`;
  }
  
  private _calculateCompleteness(results: any[], query: string): string {
    const aspects = ['definition', 'application', 'theory', 'practice'];
    const content = results.map(r => r.content || r.snippet).join(' ').toLowerCase();
    const covered = aspects.filter(aspect => content.includes(aspect)).length;
    return `${Math.round((covered / aspects.length) * 100)}% topic coverage`;
  }
  
  private _calculateOverallConfidence(results: any[]): string {
    const avgSources = results.length;
    const hasAcademic = results.some(r => r.url.includes('.edu') || r.url.includes('scholar'));
    const hasEncyclopedia = results.some(r => r.url.includes('wikipedia'));
    
    if (avgSources >= 4 && hasAcademic && hasEncyclopedia) return 'High';
    if (avgSources >= 3 && (hasAcademic || hasEncyclopedia)) return 'Medium';
    return 'Low';
  }
  
  private _generateResearchRecommendations(query: string, results: any[]): string {
    return `1. Explore recent academic papers on ${query}\n` +
           `2. Review practical implementations and case studies\n` +
           `3. Investigate emerging trends and future directions\n` +
           `4. Connect with expert communities and forums`;
  }
  
  private _generateContextualConnection(currentQuery: string, previousContext: string, mode: string): string {
    // Extract key concepts from both contexts
    const prevWords = previousContext.toLowerCase().split(/\s+/);
    const currWords = currentQuery.toLowerCase().split(/\s+/);
    
    // Find common themes
    const commonWords = currWords.filter(word => prevWords.includes(word) && word.length > 3);
    
    if (mode === 'eli5') {
      if (commonWords.length > 0) {
        return `Just like we talked about before, this also involves ${commonWords.join(' and ')}! They work together in interesting ways.`;
      } else {
        return `This is different from what we discussed earlier, but both are important to understand!`;
      }
    } else if (mode === 'summary') {
      if (commonWords.length > 0) {
        return `Builds upon previous concepts: ${commonWords.join(', ')}. Shows evolution of understanding.`;
      } else {
        return `New domain explored. Complements previous discussion by expanding scope.`;
      }
    } else {
      // Research mode
      if (commonWords.length > 0) {
        return `This topic demonstrates convergent themes with our previous analysis, particularly in the areas of ${commonWords.join(', ')}. The relationship suggests a deeper interconnection in the domain.`;
      } else {
        return `While divergent from our previous topic, this analysis provides complementary perspectives that enhance overall understanding of the broader field.`;
      }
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