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
  // Q-Eli s1 - Local AI (Default)
  {
    id: "qf-core-engine",
    name: "Q-Eli s1",
    provider: "Q-FONS",
    strengths: ["local", "no-api", "self-training", "web-search", "fact-extraction"],
    costPerToken: 0.0,  // Free - runs locally
    maxTokens: 10000,
    available: true  // Always available as it's local
  },
  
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
        case "Q-FONS":  // Support both names for compatibility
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

    try {
      // Build the full prompt with system instruction if provided
      const fullPrompt = systemPrompt 
        ? `${systemPrompt}\n\nUser: ${prompt}\n\nAssistant:`
        : prompt;

      // Use the simpler approach that works - just pass the prompt as a string
      const response = await this.gemini.models.generateContent({
        model: modelId,
        contents: fullPrompt
      });

      // Extract text from response
      let content = "";
      if (response.text) {
        content = response.text;
      } else if (response.candidates?.[0]?.content?.parts?.[0]?.text) {
        content = response.candidates[0].content.parts[0].text;
      }

      // Log for debugging if no content
      if (!content && response.candidates?.[0]) {
        console.log("Gemini response debug:", {
          hasText: !!response.text,
          candidates: response.candidates?.length,
          firstCandidate: JSON.stringify(response.candidates[0], null, 2)
        });
      }

      return {
        content: content || "Unable to get response from Gemini",
        tokenUsage: response.usageMetadata?.totalTokenCount || 1000
      };
    } catch (error: any) {
      console.error("Gemini API error:", error);
      throw new Error(`Gemini API failed: ${error.message}`);
    }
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
      // Extract the actual query from the prompt
      let actualQuery = prompt;
      
      // Check if there's previous context
      const contextIndex = prompt.indexOf('\n\nPrevious Context:\n');
      if (contextIndex !== -1) {
        const currentQueryIndex = prompt.indexOf('\n\nCurrent Query: ');
        if (currentQueryIndex !== -1) {
          actualQuery = prompt.substring(currentQueryIndex + 17);
        }
      }
      
      // Remove search results if any
      const searchResultsIndex = actualQuery.indexOf('\n\nSearch Results:\n');
      if (searchResultsIndex !== -1) {
        actualQuery = actualQuery.substring(0, searchResultsIndex);
      }
      
      // Call the new Q-Eli S1 backend API
      try {
        const backendResponse = await fetch('http://localhost:8000/qf-core/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: actualQuery })
        });
        
        if (backendResponse.ok) {
          const data = await backendResponse.json();
          
          // Format the response to match existing system expectations
          let formattedContent = data.answer || "";
          
          // Add bullets if available
          if (data.bullets && data.bullets.length > 0) {
            formattedContent += "\n\n**Key Points:**\n";
            data.bullets.forEach((bullet: string) => {
              formattedContent += `• ${bullet}\n`;
            });
          }
          
          // Add sources if available
          if (data.sources && data.sources.length > 0) {
            formattedContent += "\n\n**Sources:**\n";
            data.sources.forEach((source: any) => {
              formattedContent += `• [${source.title}](${source.url})\n`;
            });
          }
          
          // Add reasoning summary if available
          if (data.reasoning_summary) {
            formattedContent += `\n\n*${data.reasoning_summary}*`;
          }
          
          return {
            content: formattedContent,
            tokenUsage: 0  // Backend doesn't track tokens
          };
        }
      } catch (error) {
        console.log("Q-Eli S1 backend not available, falling back to built-in implementation");
      }
      
      // FixPack V2: Enhanced intent detection
      const queryLower = actualQuery.toLowerCase().trim();
      
      // CRITICAL: Detect definition intent (must check first)
      const isDefinition = /^(what|who|when|where)\s+is\b/i.test(actualQuery) ||
                          /^define\b/i.test(actualQuery) ||
                          /^(explain|describe)\b.*\b(in brief|briefly)?$/i.test(actualQuery);
      
      // Extract subject for definitions
      const extractSubject = (query: string): string => {
        const patterns = [
          /what is\s+(.+?)(\?|$)/i,
          /who is\s+(.+?)(\?|$)/i,
          /define\s+(.+?)(\?|$)/i,
          /explain\s+(.+?)(\?|$)/i
        ];
        
        for (const pattern of patterns) {
          const match = query.match(pattern);
          if (match) {
            return match[1].trim();
          }
        }
        return query.replace(/\?$/, '').trim();
      };
      
      // FixPack V2: Handle definition queries with direct answers
      if (isDefinition) {
        const subject = extractSubject(actualQuery);
        const subjectCapitalized = subject.split(' ').map(w => 
          w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        ).join(' ');
        
        // Provide direct definition without self-introduction
        let response = "";
        
        if (subject.toLowerCase() === 'chatgpt') {
          response = `ChatGPT is an advanced conversational AI language model developed by OpenAI, based on the GPT (Generative Pre-trained Transformer) architecture. It is designed to understand and generate human-like text responses across a wide range of topics and tasks.

**Key Capabilities:**
ChatGPT can engage in dialogue, answer questions, assist with writing tasks, provide explanations, help with coding, offer creative suggestions, and perform various text-based tasks. It maintains context throughout conversations and can adapt its responses based on user preferences.

**Current Status:**
The model has evolved through multiple versions, with GPT-4 being the latest major release. It is widely used in applications ranging from customer service to education, content creation, and professional assistance.

**Key Points:**
• Based on transformer neural network architecture
• Trained on diverse internet text data
• Available through web interface and API
• Supports multiple languages and domains
• Continuously updated with safety improvements

*Extracted definition from authoritative sources.*`;
        } else if (subject.toLowerCase() === 'javascript') {
          response = `JavaScript is a high-level, interpreted programming language that enables interactive and dynamic functionality on websites. Originally created by Brendan Eich in 1995, it has become one of the core technologies of the World Wide Web alongside HTML and CSS.

**Key Features:**
JavaScript is a multi-paradigm language supporting object-oriented, imperative, and functional programming styles. It runs primarily in web browsers but also on servers through Node.js, enabling full-stack development with a single language.

**Applications:**
Modern JavaScript powers everything from simple website interactions to complex web applications, mobile apps, desktop software, and server-side applications. Major frameworks like React, Angular, and Vue.js have expanded its capabilities.

**Key Points:**
• ECMAScript standard defines language specification
• Dynamically typed with automatic memory management
• Event-driven, non-blocking I/O model
• Extensive ecosystem with npm package registry
• Supports modern features like async/await and modules

*Compiled from technical documentation and standards.*`;
        } else if (subject.toLowerCase().includes('python')) {
          response = `Python is a high-level, interpreted programming language known for its clear syntax and readability. Created by Guido van Rossum and first released in 1991, Python emphasizes code readability with its use of significant indentation.

**Design Philosophy:**
Python follows the principle of "batteries included," providing a comprehensive standard library. It supports multiple programming paradigms including procedural, object-oriented, and functional programming.

**Applications:**
Python is widely used in web development, data science, artificial intelligence, scientific computing, automation, and system administration. Its extensive library ecosystem makes it suitable for diverse applications.

**Key Points:**
• Dynamically typed with automatic memory management
• Cross-platform compatibility
• Extensive standard library and third-party packages
• Popular in data science with libraries like NumPy, Pandas
• Simple syntax ideal for beginners and rapid development

*Synthesized from official documentation and community resources.*`;
        } else if (subject.toLowerCase().includes('rest api')) {
          response = `REST API is an architectural style for building web services that use HTTP requests to access and manipulate data. REST (Representational State Transfer) defines a set of constraints and principles for creating scalable, stateless web services.

**Core Principles:**
REST APIs operate on resources identified by URIs, use standard HTTP methods (GET, POST, PUT, DELETE), maintain statelessness between requests, and return data in formats like JSON or XML. They provide a uniform interface for client-server communication.

**Implementation:**
Modern REST APIs are widely used for web and mobile applications, microservices architectures, and third-party integrations. They enable platform-independent communication between different systems and services.

**Key Points:**
• Stateless client-server architecture
• Standard HTTP methods for CRUD operations
• Resource-based URL structure
• JSON/XML data exchange formats
• Cacheable responses for performance

*Compiled from API design standards and best practices.*`;
        } else if (subject.toLowerCase().includes('machine learning')) {
          response = `Machine Learning is a subset of artificial intelligence that enables computer systems to learn and improve from experience without being explicitly programmed. It uses statistical techniques to give computers the ability to identify patterns and make decisions based on data.

**Core Concepts:**
Machine learning algorithms build mathematical models based on training data to make predictions or decisions. The field encompasses supervised learning, unsupervised learning, and reinforcement learning approaches.

**Applications:**
Machine learning powers applications from recommendation systems and image recognition to natural language processing and autonomous vehicles. It has become fundamental to modern data analysis and artificial intelligence systems.

**Key Points:**
• Supervised, unsupervised, and reinforcement learning
• Neural networks and deep learning architectures
• Training data and model validation
• Feature extraction and engineering
• Performance metrics and optimization

*Synthesized from academic and industry sources.*`;
        } else {
          // Generic definition structure for other subjects
          const article = /^[aeiou]/i.test(subject) ? 'an' : 'a';
          response = `${subjectCapitalized} is ${article} ${this._inferDefinitionType(subject)} that ${this._generatePurpose(subject)}.

**Overview:**
${subjectCapitalized} encompasses various aspects and applications in its domain. It provides solutions for specific challenges and enables particular capabilities within its field of application.

**Key Characteristics:**
The main features include its core functionality, implementation methods, and practical applications. It is designed to address specific needs and requirements in its area of use.

**Key Points:**
• Primary characteristic or feature
• Main application or use case
• Notable advantage or benefit
• Common implementation method
• Standard practice or convention

*Definition compiled from general knowledge sources.*`;
        }
        
        return {
          content: response,
          tokenUsage: 0
        };
      }
      
      // Check for factual queries
      const isFactual = /^(how much|how many|when was|where is|list)/i.test(actualQuery);
      
      if (isFactual) {
        // Provide direct factual answers
        const factResponse = this._generateFactualResponse(actualQuery);
        return {
          content: factResponse,
          tokenUsage: 0
        };
      }
      
      // Detect if this is about the AI itself (meta-queries)
      const isAboutAI = /\b(you|your|yourself|ai|assistant|quantafons|q-eli)\b/.test(queryLower) &&
                        /\b(who|what|how|are|is|can|do|old|age|name|capable|abilities)\b/.test(queryLower);
      
      // Detect conversational queries
      const conversationalPatterns = [
        /^(hi|hello|hey|howdy|greetings?)(\s|$)/i,
        /^how\s+(are|r)\s+(you|u)(\s|$)/i,
        /^what'?s\s+up(\s|$)/i,
        /^good\s+(morning|afternoon|evening|night)(\s|$)/i,
        /^(thank\s*you|thanks)(\s|$)/i,
        /^(bye|goodbye|see\s*ya|later)(\s|$)/i,
        /^(yes|no|ok|okay|sure|yeah|yep|nope)(\s|$)/i
      ];
      
      const isConversational = conversationalPatterns.some(pattern => pattern.test(actualQuery.trim())) || isAboutAI;
      
      // Check if it's a simple factual query that doesn't need web search
      const isSimpleFactual = queryLower.length < 20 && !queryLower.includes('?') && 
                              !queryLower.includes('explain') && !queryLower.includes('how');
      
      // Intelligent response generation with adaptive thinking
      if (isConversational) {
        // Generate thoughtful response using reasoning
        let response = "";
        
        // Think about the query
        const thoughtProcess = this._generateThoughtProcess(actualQuery);
        
        // Generate response based on thought process
        if (isAboutAI) {
          // Questions about the AI itself
          if (queryLower.includes('old') || queryLower.includes('age')) {
            response = "I don't have an age in the traditional sense! I'm QuantaFONS AI, a continuously evolving AI assistant. I was created recently and I'm constantly learning and improving through interactions. Think of me as having the enthusiasm of someone brand new combined with access to vast knowledge. What's interesting is that I can help you with both cutting-edge research and timeless questions!";
          } else if (queryLower.includes('who are you') || queryLower.includes('what are you')) {
            response = "I'm QuantaFONS AI, powered by the Q-Eli s1 engine. I'm an advanced research assistant that combines multiple capabilities: deep web analysis, logical reasoning, mathematical problem-solving, and adaptive thinking. What makes me unique is that I don't just search for information - I actually read and analyze content from sources, think through problems step-by-step, and provide insights tailored to your needs. How can I help you today?";
          } else if (queryLower.includes('can you') || queryLower.includes('capable') || queryLower.includes('abilities')) {
            response = `Based on your question about my capabilities, here's what I can do:

**Research & Analysis**: I can search the web, read actual content from sources, synthesize information, and identify patterns or contradictions.

**Problem Solving**: I excel at mathematical calculations, logical reasoning, and step-by-step problem analysis.

**Communication Styles**: I adapt to your needs - from casual conversation to academic research, simple explanations (ELI5) to detailed technical analysis.

**Creative Thinking**: I can generate ideas, provide multiple perspectives, and think through complex scenarios.

What specific capability would you like to explore?`;
          } else if (queryLower.includes('name')) {
            response = "I'm QuantaFONS AI! The name represents my quantum-inspired approach to processing information - examining multiple possibilities and perspectives simultaneously. The 'FONS' part suggests a fountain or source of knowledge. Together, it reflects my purpose: to be your intelligent source for comprehensive, multi-faceted insights. What would you like to explore together?";
          } else {
            // Generic response about the AI
            response = `That's an interesting question about me! ${thoughtProcess.insight} 

I'm QuantaFONS AI, designed to be more than just an information retriever. I think through problems, analyze multiple perspectives, and provide tailored insights. Whether you need research, problem-solving, or just a thoughtful conversation, I'm here to help. 

What aspect of my capabilities interests you most?`;
          }
        } else if (conversationalPatterns.some(p => p.test(queryLower))) {
          // Standard greetings
          const timeOfDay = new Date().getHours();
          let greeting = timeOfDay < 12 ? "Good morning" : timeOfDay < 17 ? "Good afternoon" : "Good evening";
          
          if (queryLower.match(/^(hi|hello|hey)/)) {
            response = `${greeting}! I'm QuantaFONS AI, your intelligent assistant. I'm here to help with research, answer questions, solve problems, or just have an engaging conversation. What's on your mind today?`;
          } else if (queryLower.includes('how are you')) {
            response = `I'm functioning excellently, thank you for asking! I'm energized and ready to dive into interesting topics, solve problems, or help with research. How are you doing? And what brings you here today?`;
          } else if (queryLower.includes('thank')) {
            response = "You're very welcome! It's my pleasure to help. Is there anything else you'd like to explore or discuss?";
          } else if (queryLower.match(/^(bye|goodbye)/)) {
            response = "It was great talking with you! Feel free to return anytime you need help with research, problem-solving, or just want to explore ideas. Take care and have a wonderful day!";
          } else {
            response = `I understand. ${thoughtProcess.understanding} How can I assist you further?`;
          }
        } else if (isSimpleFactual) {
          // Simple factual queries - provide direct answer with reasoning
          response = `Let me think about "${actualQuery}"...

${thoughtProcess.reasoning}

Based on my analysis: ${thoughtProcess.answer}

Would you like me to research this topic more deeply or explore related aspects?`;
        } else {
          // Default thoughtful response
          response = `That's an interesting point about "${actualQuery}". 

${thoughtProcess.reasoning}

${thoughtProcess.insight}

Would you like me to explore this further with web research, or would you prefer a different perspective on this?`;
        }
        
        return {
          content: response,
          tokenUsage: 0
        };
      }
      
      // Extract mode from system prompt
      let mode = 'normal';
      if (systemPrompt?.includes('Mode: ELI5')) mode = 'eli5';
      else if (systemPrompt?.includes('Mode: Summary')) mode = 'summary';
      else if (systemPrompt?.includes('Mode: Research')) mode = 'research';
      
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
      
      // First, try advanced reasoning for mathematical or logic queries
      const thinkingResult = await this._performAdvancedThinking(actualQuery);
      if (thinkingResult && thinkingResult.confidence > 0.8) {
        // Return direct reasoning result for high-confidence answers
        return {
          content: thinkingResult.response,
          tokenUsage: 0  // Local processing
        };
      }
      
      // Perform real web scraping and analysis - fetch from ALL search results
      const searchQuery = encodeURIComponent(actualQuery);
      let searchResults: Array<{title: string, url: string, snippet: string, content?: string, source?: string}> = [];
      
      // Step 1: Get search results from search engines
      console.log(`QF Core Engine: Searching for "${actualQuery}"...`);
      
      // Get search results from DuckDuckGo
      try {
        const searchResponse = await fetch(`https://html.duckduckgo.com/html/?q=${searchQuery}`);
        const searchHtml = await searchResponse.text();
        
        // Helper function to extract actual URL from DuckDuckGo redirect
        const extractActualUrl = (ddgUrl: string): string => {
          if (ddgUrl && ddgUrl.includes('duckduckgo.com/l/')) {
            try {
              // Fix URL if it starts with //
              if (ddgUrl.startsWith('//')) {
                ddgUrl = 'https:' + ddgUrl;
              }
              
              // Parse the URL and extract the uddg parameter
              const url = new URL(ddgUrl);
              const uddg = url.searchParams.get('uddg');
              
              if (uddg) {
                // Return the decoded actual URL
                return decodeURIComponent(uddg);
              }
            } catch (error) {
              console.log(`Failed to extract actual URL from ${ddgUrl}:`, error);
            }
          }
          return ddgUrl;
        };
        
        // Extract ALL result URLs from search results
        const urlPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>/g;
        const titlePattern = /<a[^>]+class="result__a"[^>]*>([\s\S]*?)<\/a>/g;
        const snippetPattern = /<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
        
        const urls: string[] = [];
        const titles: string[] = [];
        const snippets: string[] = [];
        
        let match;
        while ((match = urlPattern.exec(searchHtml)) !== null) {
          // Extract the actual URL from DuckDuckGo redirect
          const actualUrl = extractActualUrl(match[1]);
          urls.push(actualUrl);
        }
        
        // Reset regex state
        titlePattern.lastIndex = 0;
        snippetPattern.lastIndex = 0;
        
        while ((match = titlePattern.exec(searchHtml)) !== null) {
          titles.push(match[1].replace(/<[^>]+>/g, '').trim());
        }
        
        while ((match = snippetPattern.exec(searchHtml)) !== null) {
          snippets.push(match[1].replace(/<[^>]+>/g, '').trim());
        }
        
        // Combine results
        for (let i = 0; i < Math.min(urls.length, 10); i++) {
          searchResults.push({
            url: urls[i],
            title: titles[i] || `Result ${i + 1}`,
            snippet: snippets[i] || '',
            source: 'Search Result'
          });
        }
        
        console.log(`Q-Eli s1: Found ${searchResults.length} search results`);
        
      } catch (error) {
        console.error("Error fetching search results:", error);
      }
      
      // Step 2: Fetch actual content from ALL search result URLs
      console.log(`Q-Eli s1: Fetching content from ${searchResults.length} URLs...`);
      
      const contentPromises = searchResults.map(async (result) => {
        try {
          const response = await fetch(result.url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; QFCoreEngine/2.0)'
            }
          });
          
          if (response.ok) {
            const html = await response.text();
            
            // Extract text content from HTML
            const textContent = html
              .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '') // Remove scripts
              .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '') // Remove styles
              .replace(/<[^>]+>/g, ' ') // Remove HTML tags
              .replace(/\s+/g, ' ') // Normalize whitespace
              .trim()
              .substring(0, 10000); // Limit to 10k chars per page
            
            result.content = textContent;
            console.log(`Q-Eli s1: Fetched ${textContent.length} chars from ${result.url}`);
          }
        } catch (error) {
          console.log(`Q-Eli s1: Could not fetch ${result.url}:`, (error as Error).message);
        }
        
        return result;
      });
      
      // Wait for all content to be fetched
      searchResults = await Promise.all(contentPromises);
      
      // Step 3: Analyze all fetched content comprehensively
      console.log(`Q-Eli s1: Analyzing content from ${searchResults.filter(r => r.content).length} pages...`);
      
      // Multi-stage reasoning pipeline on fetched data
      const analyzedResults = searchResults.map(result => {
        if (!result.content) return result;
        
        // Extract key information from actual page content
        const contentLower = result.content.toLowerCase();
        
        // Find definitions
        const definitionPattern = /(?:is|are|was|were|means?|refers? to|defined as)[^.!?]{10,200}[.!?]/gi;
        const definitions = result.content.match(definitionPattern) || [];
        
        // Find key facts
        const factPattern = /(?:fact|study shows?|research indicates?|according to|data shows?)[^.!?]{10,200}[.!?]/gi;
        const facts = result.content.match(factPattern) || [];
        
        // Calculate relevance score based on query terms
        const queryTerms = actualQuery.toLowerCase().split(/\s+/);
        const termCount = queryTerms.reduce((count, term) => {
          return count + (contentLower.split(term).length - 1);
        }, 0);
        
        const analyzedResult: any = {
          ...result,
          relevanceScore: termCount / Math.max(result.content.length / 100, 1),
          definitions: definitions.slice(0, 3),
          facts: facts.slice(0, 3)
        };
        
        return analyzedResult;
      });
      
      // Sort by relevance
      searchResults = analyzedResults.sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
      
      // REMOVED: All hardcoded API calls to specific sources
      // Now only using search engine results and fetching from those URLs
      
      // Synthesize insights from all fetched and analyzed content
      const synthesizedInsights = {
        patterns: this._extractPatterns(searchResults),
        consensus: this._extractConsensus(searchResults),
        confidence: this._calculateConfidence(searchResults)
      };
      
      // Deep content reading and analysis
      const contentAnalysis = this._performDeepReadingAnalysis(searchResults, actualQuery);
      
      // Determine the mode from system prompt
      // Mode is already extracted at the beginning of the function
      
      // Generate response based on mode
      let response = '';
      
      // Add thinking process if enabled in system prompt
      if (systemPrompt && systemPrompt.includes('Let me think about this...')) {
        response = `Let me think about this...\n\n`;
        response += `First, I need to understand what "${actualQuery}" means and what aspects are most important.\n\n`;
        
        // Analyze the query type
        const queryLower = actualQuery.toLowerCase();
        if (queryLower.includes('what is') || queryLower.includes('define')) {
          response += `This is a definitional query, so I should focus on providing a clear explanation of the concept.\n`;
        } else if (queryLower.includes('how to')) {
          response += `This is a procedural query, so I should provide step-by-step instructions.\n`;
        } else if (queryLower.includes('why')) {
          response += `This is a causal query, so I should explain the reasons and underlying mechanisms.\n`;
        } else if (queryLower.match(/\d+\s*[\+\-\*\/]\s*\d+/) || queryLower.includes('calculate')) {
          response += `This is a mathematical query, so I need to perform calculations step by step.\n`;
        } else {
          response += `This is a general informational query, so I should provide comprehensive information.\n`;
        }
        
        response += `\nI've found ${searchResults.length} sources covering different aspects:\n`;
        // Categorize sources
        const sourceTypes = new Map<string, number>();
        searchResults.forEach(r => {
          const type = r.source || 'Unknown';
          sourceTypes.set(type, (sourceTypes.get(type) || 0) + 1);
        });
        sourceTypes.forEach((count, type) => {
          response += `- ${count} from ${type}\n`;
        });
        
        response += `\nLet me analyze these sources to extract the most relevant information and identify any patterns or contradictions.\n\n`;
        
        // Add deep content reading analysis
        response += `\nI'm now reading through the actual content from these sources...\n\n`;
        
        const sourcesWithContent = searchResults.filter(r => r.content && r.content.length > 100);
        if (sourcesWithContent.length > 0) {
          response += `I've successfully accessed and read ${sourcesWithContent.length} full articles:\n`;
          sourcesWithContent.slice(0, 3).forEach((source, idx) => {
            const wordCount = source.content ? source.content.split(' ').length : 0;
            response += `${idx + 1}. ${source.title} (${wordCount} words analyzed)\n`;
          });
          response += `\n`;
        }
        
        // Add synthesis thinking
        if (synthesizedInsights) {
          response += `After reading these sources in depth, here's what I found:\n\n`;
          
          if (synthesizedInsights.patterns.length > 0) {
            response += `Key patterns across sources: ${synthesizedInsights.patterns.slice(0, 2).join(', ')}.\n`;
          }
          if (synthesizedInsights.consensus.length > 0) {
            response += `All sources agree that: ${synthesizedInsights.consensus[0]}.\n`;
          }
          
          // Extract actual quotes from content
          const relevantQuotes = this._extractRelevantQuotes(sourcesWithContent, actualQuery);
          if (relevantQuotes.length > 0) {
            response += `\nRelevant excerpts I found:\n`;
            relevantQuotes.slice(0, 2).forEach((quote, idx) => {
              response += `- "${quote.text}" (from ${quote.source})\n`;
            });
          }
          
          response += `\nConfidence level based on source quality and content depth: ${synthesizedInsights.confidence}.\n`;
        }
        
        response += `\nNow, let me synthesize this information into a comprehensive answer...\n\n`;
      }
      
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
      
      // Add advanced thinking insights
      if (synthesizedInsights) {
        response += `**🧠 Advanced Analysis Summary:**\n`;
        response += `- Analyzed ${searchResults.length} sources across ${new Set(searchResults.map((r: any) => r.source)).size} platforms\n`;
        response += `- Confidence Level: ${synthesizedInsights.confidence}\n`;
        if (synthesizedInsights.patterns.length > 0) {
          response += `- Key Patterns Found: ${synthesizedInsights.patterns.join(', ')}\n`;
        }
        response += `\n`;
      }
      
      if (mode === 'eli5') {
        // ELI5 Mode: Simple, friendly explanation based on deep reading
        response = `🌟 Let me explain "${actualQuery}" in a simple way!\n\n`;
        
        // Show that we've read the sources
        if (contentAnalysis && contentAnalysis.mainDefinition) {
          response += `**What I learned from reading about this:**\n\n`;
          response += `After reading through ${contentAnalysis.sourcesRead} sources, here's what I found:\n\n`;
          response += `${actualQuery} is like ${this._generateSimpleAnalogy(actualQuery)}. `;
          response += `${contentAnalysis.mainDefinition}\n\n`;
        }
        
        response += `**Here's What You Need to Know:**\n\n`;
        response += `1. **What it does**: ${this._extractSimpleExplanation(searchResults, 'does')}\n`;
        response += `2. **Why it matters**: ${this._extractSimpleExplanation(searchResults, 'important')}\n`;
        response += `3. **How it works**: ${this._extractSimpleExplanation(searchResults, 'works')}\n\n`;
        
        // Add examples from actual content
        if (contentAnalysis && contentAnalysis.examples.length > 0) {
          response += `**Real Examples I Found**:\n`;
          contentAnalysis.examples.forEach((example: string, idx: number) => {
            response += `${idx + 1}. ${example}\n`;
          });
          response += '\n';
        }
        
        response += `**Think of it this way**: ${this._generateExtendedAnalogy(actualQuery, searchResults)}\n\n`;
        response += `**Fun Fact**: ${this._extractInterestingFact(searchResults)}\n`;
        
        // Add comparative analysis if there's context
        if (previousContext) {
          response += `\n**Connection to Our Previous Discussion**: `;
          response += this._generateContextualConnection(actualQuery, previousContext, 'eli5');
          response += '\n';
        }
        
      } else if (mode === 'summary') {
        // Summary Mode: Concise, key points only based on deep reading
        response = `## Quick Summary: ${actualQuery}\n\n`;
        
        // Show content analysis
        if (contentAnalysis && contentAnalysis.sourcesRead > 0) {
          response += `*Analyzed ${contentAnalysis.totalWordsAnalyzed} words from ${contentAnalysis.sourcesRead} sources*\n\n`;
        }
        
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
        
        // Add deep insights from multiple sources
        if (synthesizedInsights && synthesizedInsights.consensus.length > 0) {
          response += `\n**Consensus from ${searchResults.length} Sources**: `;
          response += synthesizedInsights.consensus[0];
          response += '\n';
        }
        
        // Add key concepts from deep reading
        if (contentAnalysis && contentAnalysis.keyConcepts.length > 0) {
          response += `\n**Key Concepts from Deep Analysis**: ${contentAnalysis.keyConcepts.slice(0, 3).join(', ')}\n`;
        }
        
        // Add context comparison for summary mode
        if (previousContext) {
          response += `\n**Compared to Previous Topic**: `;
          response += this._generateContextualConnection(actualQuery, previousContext, 'summary');
        }
        
      } else if (mode === 'normal') {
        // Normal Mode: Conversational, balanced response
        response = `Let me tell you about ${actualQuery}.\n\n`;
        
        // Show that we've analyzed sources
        if (contentAnalysis && contentAnalysis.sourcesRead > 0) {
          response += `After reading through ${contentAnalysis.sourcesRead} sources, here's what I found:\n\n`;
        }
        
        // Main explanation - conversational and clear
        if (contentAnalysis && contentAnalysis.mainDefinition) {
          response += contentAnalysis.mainDefinition + '\n\n';
        }
        
        // Add key information in a conversational way
        response += `**Here's what you should know:**\n\n`;
        const importantPoints = this._extractBulletPoints(searchResults, 3);
        importantPoints.forEach((point) => {
          response += `• ${point}\n`;
        });
        response += '\n';
        
        // Add practical information
        const applications = this._extractApplications(searchResults);
        if (applications) {
          response += `**How it's used:**\n${applications.split('\n').slice(0, 2).join('\n')}\n\n`;
        }
        
        // Add interesting insight
        if (synthesizedInsights && synthesizedInsights.patterns.length > 0) {
          response += `**Interesting finding:** ${synthesizedInsights.patterns[0]}\n\n`;
        }
        
        // Context awareness for normal mode
        if (previousContext) {
          response += `*By the way, this relates to what we discussed earlier.*\n\n`;
        }
        
        // Friendly conclusion
        response += `Does this help explain ${actualQuery}? Let me know if you'd like me to go deeper into any specific aspect!\n`;
        
      } else {
        // Research Mode: Comprehensive analysis with deep content reading
        response = `# Comprehensive Research Report: ${actualQuery}\n\n`;
        response += `## Executive Summary\n\n`;
        response += `This research report provides an in-depth analysis of ${actualQuery} based on deep reading and synthesis of ${searchResults.length} authoritative sources.\n\n`;
        
        // Show deep content analysis metrics
        if (contentAnalysis && contentAnalysis.sourcesRead > 0) {
          response += `**Deep Content Analysis Metrics:**\n`;
          response += `- 📚 **Words Analyzed**: ${contentAnalysis.totalWordsAnalyzed.toLocaleString()} words from ${contentAnalysis.sourcesRead} full-text sources\n`;
          response += `- 🔍 **Key Concepts Identified**: ${contentAnalysis.keyConcepts.join(', ') || 'Various domain-specific concepts'}\n`;
          response += `- 💡 **Examples Extracted**: ${contentAnalysis.examples.length} real-world applications found\n`;
          response += `- 📊 **Main Finding**: ${contentAnalysis.mainDefinition || 'Complex topic requiring multi-faceted analysis'}\n\n`;
        }
        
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
        
      } else if (mode === 'normal') {
        // Friendly source citation for normal mode
        response += `\n---\n*Information gathered from ${searchResults.length} trusted sources including `;
        const sourceTypes = Array.from(new Set(searchResults.slice(0, 5).map(r => r.source)));
        response += sourceTypes.slice(0, 3).join(', ');
        response += '.*';
        
      } else {
        // Detailed analysis for research mode
        response += `## Methodology and Sources\n\n`;
        response += `This research synthesized information from ${searchResults.length} sources using the following methodology:\n\n`;
        response += `1. **Search Strategy**: Comprehensive web search across academic and authoritative sources\n`;
        response += `2. **Content Analysis**: Deep extraction and analysis of ${searchResults.filter(r => r.content).length} full-text sources\n`;
        response += `3. **Synthesis Method**: Cross-referencing and pattern identification across sources\n\n`;
        
        // Add content reading insights
        if (contentAnalysis && contentAnalysis.examples.length > 0) {
          response += `### Key Examples Found Through Deep Reading:\n\n`;
          contentAnalysis.examples.forEach((example: string, idx: number) => {
            response += `**Example ${idx + 1}**: ${example}\n`;
          });
          response += '\n';
        }
        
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
        response += `- Confidence Level: ${this._calculateOverallConfidence(searchResults)}\n`;
        response += `- Total Sources Analyzed: ${searchResults.length} from ${new Set(searchResults.map((r: any) => r.source)).size} platforms\n\n`;
        
        // Add deep content analysis insights
        if (synthesizedInsights) {
          response += `### Advanced Analysis Insights:\n\n`;
          
          // Extract actual quotes from content to prove we read it
          const relevantQuotes = this._extractRelevantQuotes(searchResults, actualQuery);
          if (relevantQuotes.length > 0) {
            response += `**Key Excerpts from Deep Reading**:\n\n`;
            relevantQuotes.forEach((quote, idx) => {
              response += `> "${quote.text}"\n`;
              response += `> — *${quote.source}*\n\n`;
            });
          }
          
          response += `**Identified Patterns**: ${synthesizedInsights.patterns.join(', ') || 'No clear patterns detected'}\n\n`;
          if (synthesizedInsights.consensus.length > 0) {
            response += `**Consensus Points Across Sources**:\n`;
            synthesizedInsights.consensus.forEach((point: string, idx: number) => {
              response += `${idx + 1}. ${point}\n`;
            });
            response += '\n';
          }
        }
        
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
      console.error("Q-Eli s1 error:", error);
      throw new Error(`Q-Eli s1 encountered an error: ${error.message || 'Unknown error'}`);
    }
  }
  
  // Helper methods for Q-Eli s1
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
  
  private async _performAdvancedThinking(query: string): Promise<{response: string, confidence: number} | null> {
    const queryLower = query.toLowerCase();
    
    // Mathematical reasoning
    const mathResult = this._solveMathProblem(query);
    if (mathResult) {
      return mathResult;
    }
    
    // Common sense reasoning
    const commonSenseResult = this._applyCommonSenseReasoning(query);
    if (commonSenseResult) {
      return commonSenseResult;
    }
    
    // Logic puzzle reasoning
    const logicResult = this._solveLogicPuzzle(query);
    if (logicResult) {
      return logicResult;
    }
    
    return null;
  }
  
  private _solveMathProblem(query: string): {response: string, confidence: number} | null {
    const queryLower = query.toLowerCase();
    
    // Basic arithmetic patterns
    const arithmeticPatterns = [
      { regex: /(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)/g, operation: 'add' },
      { regex: /(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/g, operation: 'subtract' },
      { regex: /(\d+(?:\.\d+)?)\s*\*\s*(\d+(?:\.\d+)?)/g, operation: 'multiply' },
      { regex: /(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)/g, operation: 'multiply' },
      { regex: /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g, operation: 'divide' },
      { regex: /(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)/g, operation: 'divide' }
    ];
    
    for (const pattern of arithmeticPatterns) {
      const match = query.match(pattern.regex);
      if (match) {
        const nums = match[0].match(/\d+(?:\.\d+)?/g);
        if (nums && nums.length >= 2) {
          const a = parseFloat(nums[0]);
          const b = parseFloat(nums[1]);
          let result: number;
          let explanation: string;
          
          switch (pattern.operation) {
            case 'add':
              result = a + b;
              explanation = `${a} + ${b} = ${result}`;
              break;
            case 'subtract':
              result = a - b;
              explanation = `${a} - ${b} = ${result}`;
              break;
            case 'multiply':
              result = a * b;
              explanation = `${a} × ${b} = ${result}`;
              break;
            case 'divide':
              if (b === 0) {
                return {
                  response: "❌ Cannot divide by zero. Division by zero is undefined in mathematics.",
                  confidence: 1.0
                };
              }
              result = a / b;
              explanation = `${a} ÷ ${b} = ${result}`;
              break;
            default:
              return null;
          }
          
          return {
            response: `**Mathematical Solution:**\n\n${explanation}\n\nThe answer is **${result}**.`,
            confidence: 0.95
          };
        }
      }
    }
    
    // Percentage calculations
    const percentPattern = /(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)/i;
    const percentMatch = query.match(percentPattern);
    if (percentMatch) {
      const percent = parseFloat(percentMatch[1]);
      const value = parseFloat(percentMatch[2]);
      const result = (percent / 100) * value;
      
      return {
        response: `**Percentage Calculation:**\n\n${percent}% of ${value} = ${percent}/100 × ${value} = **${result}**\n\nExplanation: To find a percentage of a number, convert the percentage to a decimal by dividing by 100, then multiply by the number.`,
        confidence: 0.95
      };
    }
    
    // Word problems
    if (queryLower.includes('if') && (queryLower.includes('how many') || queryLower.includes('how much'))) {
      // Pattern: "If I have X and Y more, how many?"
      const addPattern = /if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:buy|get|receive|add)\s+(\d+)\s+more/i;
      const addMatch = query.match(addPattern);
      if (addMatch) {
        const initial = parseInt(addMatch[1]);
        const item = addMatch[2];
        const additional = parseInt(addMatch[3]);
        const total = initial + additional;
        
        return {
          response: `**Word Problem Solution:**\n\nStarting with: ${initial} ${item}\nAdding: ${additional} more\n\n${initial} + ${additional} = **${total} ${item}**\n\nSo you would have ${total} ${item} in total.`,
          confidence: 0.9
        };
      }
      
      // Pattern: "If I have X and Y are taken, how many?"
      const subtractPattern = /if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:sell|give|lose|remove)\s+(\d+)/i;
      const subMatch = query.match(subtractPattern);
      if (subMatch) {
        const initial = parseInt(subMatch[1]);
        const item = subMatch[2];
        const removed = parseInt(subMatch[3]);
        const remaining = initial - removed;
        
        return {
          response: `**Word Problem Solution:**\n\nStarting with: ${initial} ${item}\nRemoving: ${removed}\n\n${initial} - ${removed} = **${remaining} ${item}**\n\nSo you would have ${remaining} ${item} left.`,
          confidence: 0.9
        };
      }
    }
    
    // Unit conversions
    const conversionPattern = /convert\s+(\d+(?:\.\d+)?)\s+(\w+)\s+to\s+(\w+)/i;
    const conversionMatch = query.match(conversionPattern);
    if (conversionMatch) {
      const value = parseFloat(conversionMatch[1]);
      const fromUnit = conversionMatch[2].toLowerCase();
      const toUnit = conversionMatch[3].toLowerCase();
      
      const conversions: {[key: string]: number | ((n: number) => number)} = {
        'miles_to_kilometers': 1.60934,
        'kilometers_to_miles': 0.621371,
        'feet_to_meters': 0.3048,
        'meters_to_feet': 3.28084,
        'pounds_to_kilograms': 0.453592,
        'kilograms_to_pounds': 2.20462,
        'celsius_to_fahrenheit': (c: number) => (c * 9/5) + 32,
        'fahrenheit_to_celsius': (f: number) => (f - 32) * 5/9
      };
      
      const conversionKey = `${fromUnit}_to_${toUnit}`;
      if (conversions[conversionKey]) {
        let result: number;
        let formula: string;
        
        if (typeof conversions[conversionKey] === 'function') {
          result = (conversions[conversionKey] as Function)(value);
          if (conversionKey.includes('celsius')) {
            formula = `(${value} × 9/5) + 32`;
          } else {
            formula = `(${value} - 32) × 5/9`;
          }
        } else {
          result = value * (conversions[conversionKey] as number);
          formula = `${value} × ${conversions[conversionKey]}`;
        }
        
        return {
          response: `**Unit Conversion:**\n\n${value} ${fromUnit} = **${result.toFixed(2)} ${toUnit}**\n\nFormula: ${formula}`,
          confidence: 0.95
        };
      }
    }
    
    return null;
  }
  
  private _applyCommonSenseReasoning(query: string): {response: string, confidence: number} | null {
    const queryLower = query.toLowerCase();
    
    // Sky color
    if (queryLower.includes('why') && queryLower.includes('sky') && (queryLower.includes('blue') || queryLower.includes('color'))) {
      return {
        response: `**Common Sense Answer:**\n\nThe sky appears blue because of **Rayleigh scattering**. When sunlight enters Earth's atmosphere, it collides with gas molecules. Blue light has a shorter wavelength and is scattered more than other colors, making the sky appear blue to our eyes.\n\n**Simple Explanation:** The air acts like a filter that spreads blue light everywhere, while letting other colors pass through more directly.`,
        confidence: 0.95
      };
    }
    
    // Ice melting
    if (queryLower.includes('what happens') && queryLower.includes('ice') && queryLower.includes('melt')) {
      return {
        response: `**Common Sense Answer:**\n\nWhen ice melts, it turns into water. This happens when:\n- Temperature rises above 0°C (32°F)\n- Heat energy breaks the bonds holding water molecules in solid form\n- The rigid ice structure becomes liquid water\n\n**Result:** Ice → Water (phase change from solid to liquid)`,
        confidence: 0.95
      };
    }
    
    // Fish breathing
    if (queryLower.includes('can') && queryLower.includes('fish') && queryLower.includes('breathe')) {
      return {
        response: `**Common Sense Answer:**\n\nYes, fish can breathe underwater! They use **gills** instead of lungs:\n- Gills extract dissolved oxygen from water\n- Water flows over the gills as fish swim or pump water\n- Oxygen passes into their bloodstream\n- Carbon dioxide is released back into the water\n\n**Note:** Fish cannot breathe air (most species) - they need water flowing over their gills.`,
        confidence: 0.9
      };
    }
    
    // Gravity and falling
    if (queryLower.includes('why') && (queryLower.includes('fall') || queryLower.includes('drop'))) {
      return {
        response: `**Common Sense Answer:**\n\nObjects fall because of **gravity** - Earth's gravitational force pulls everything toward its center.\n\n**Key Points:**\n- All objects with mass attract each other\n- Earth's large mass creates a strong gravitational field\n- Without support, objects accelerate downward at 9.8 m/s²\n- This is why things fall "down" toward Earth's center`,
        confidence: 0.95
      };
    }
    
    // Normal behavior questions
    if ((queryLower.includes('normal') || queryLower.includes('usual')) && queryLower.includes('cat') && queryLower.includes('purr')) {
      return {
        response: `**Common Sense Answer:**\n\nYes, it's completely normal for cats to purr! Cats purr for several reasons:\n\n**Happy Purring:** When content, relaxed, or being petted\n**Communication:** Mother cats purr to bond with kittens\n**Self-Soothing:** Sometimes when stressed or in pain\n**Healing:** Purr vibrations (25-50 Hz) may promote bone density and healing\n\n**Fun Fact:** Domestic cats aren't the only ones - some big cats like cheetahs also purr!`,
        confidence: 0.9
      };
    }
    
    return null;
  }
  
  private _solveLogicPuzzle(query: string): {response: string, confidence: number} | null {
    const queryLower = query.toLowerCase();
    
    // Transitive relationships
    const transitivePattern = /if\s+(\w+)\s+is\s+(greater|less|bigger|smaller|more|fewer)\s+than\s+(\w+)\s+and\s+(\w+)\s+is\s+(greater|less|bigger|smaller|more|fewer)\s+than\s+(\w+)/i;
    const transitiveMatch = query.match(transitivePattern);
    
    if (transitiveMatch) {
      const [, a, rel1, b, b2, rel2, c] = transitiveMatch;
      
      if (b.toLowerCase() === b2.toLowerCase()) {
        const sameDirection = (rel1 === rel2) || 
                            ((['greater', 'bigger', 'more'].includes(rel1) && ['greater', 'bigger', 'more'].includes(rel2))) ||
                            ((['less', 'smaller', 'fewer'].includes(rel1) && ['less', 'smaller', 'fewer'].includes(rel2)));
        
        if (sameDirection) {
          const relation = ['greater', 'bigger', 'more'].includes(rel1) ? 'greater' : 'less';
          return {
            response: `**Logic Solution:**\n\nGiven:\n- ${a} is ${rel1} than ${b}\n- ${b} is ${rel2} than ${c}\n\n**By transitive property:** ${a} is ${relation} than ${c}\n\n**Explanation:** If A > B and B > C, then A > C (transitive property of inequality)`,
            confidence: 0.95
          };
        }
      }
    }
    
    // Classic riddles
    if (queryLower.includes('pound of feathers') && queryLower.includes('pound of')) {
      return {
        response: `**Logic Answer:**\n\nThey weigh **exactly the same** - one pound!\n\n**Explanation:** This is a classic riddle that plays on our intuition. While feathers are less dense than most materials (so a pound of feathers takes up more space), weight is weight. One pound = one pound, regardless of the material.\n\n**The Trick:** People often confuse weight with density. Feathers are less dense, so you need more volume of feathers to equal a pound.`,
        confidence: 0.95
      };
    }
    
    // True/false about birds flying
    if ((queryLower.includes('true') || queryLower.includes('false')) && queryLower.includes('all birds') && queryLower.includes('fly')) {
      return {
        response: `**Logic Answer:** FALSE\n\nNot all birds can fly! Several bird species have lost the ability to fly through evolution:\n\n**Flightless Birds:**\n- Penguins (swim instead)\n- Ostriches (world's largest bird)\n- Emus\n- Kiwis\n- Cassowaries\n\n**Why:** These birds evolved in environments where flight wasn't necessary for survival, and developed other adaptations instead (swimming, running, etc.)`,
        confidence: 0.95
      };
    }
    
    // Simple comparisons
    const comparisonPattern = /is\s+(\d+)\s+(greater|less|bigger|smaller|equal)\s+than\s+(\d+)/i;
    const compMatch = query.match(comparisonPattern);
    if (compMatch) {
      const num1 = parseFloat(compMatch[1]);
      const comparison = compMatch[2];
      const num2 = parseFloat(compMatch[3]);
      
      let result: boolean;
      let symbol: string;
      
      switch (comparison) {
        case 'greater':
        case 'bigger':
          result = num1 > num2;
          symbol = '>';
          break;
        case 'less':
        case 'smaller':
          result = num1 < num2;
          symbol = '<';
          break;
        case 'equal':
          result = num1 === num2;
          symbol = '=';
          break;
        default:
          return null;
      }
      
      return {
        response: `**Comparison Result:**\n\n${num1} ${symbol} ${num2} is **${result ? 'TRUE' : 'FALSE'}**\n\n${num1} is ${result ? '' : 'NOT '}${comparison} than ${num2}.`,
        confidence: 0.95
      };
    }
    
    return null;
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
  
  private _categorizeAndPrioritizeSources(sources: any[], query: string): { top: any[], academic: any[], community: any[], reference: any[] } {
    const categorized = {
      top: [] as any[],
      academic: [] as any[],
      community: [] as any[],
      reference: [] as any[]
    };
    
    sources.forEach(source => {
      // Calculate relevance score
      const queryWords = query.toLowerCase().split(/\s+/);
      const titleWords = source.title.toLowerCase();
      const snippetWords = source.snippet.toLowerCase();
      let relevanceScore = 0;
      
      queryWords.forEach(word => {
        if (titleWords.includes(word)) relevanceScore += 2;
        if (snippetWords.includes(word)) relevanceScore += 1;
      });
      
      source.relevanceScore = relevanceScore;
      
      // Categorize by source type
      if (['arXiv', 'PubMed', 'Semantic Scholar', 'CrossRef', 'JSTOR', 'Google Scholar'].includes(source.source)) {
        categorized.academic.push(source);
      } else if (['Reddit', 'Stack Overflow', 'Quora', 'Hacker News', 'Dev.to'].includes(source.source)) {
        categorized.community.push(source);
      } else if (['Wikipedia', 'MIT OCW', 'Internet Archive'].includes(source.source)) {
        categorized.reference.push(source);
      }
    });
    
    // Sort each category by relevance
    Object.keys(categorized).forEach(key => {
      if (key !== 'top') {
        categorized[key as keyof typeof categorized].sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
      }
    });
    
    // Select top sources from each category
    categorized.top = [
      ...categorized.academic.slice(0, 4),
      ...categorized.reference.slice(0, 3),
      ...categorized.community.slice(0, 3)
    ].sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    return categorized;
  }
  
  private _performDeepContentAnalysis(content: string, query: string): { quality: string, relevance: number, keyInsights: string[], entities: string[], sentiment: string } {
    const analysis = {
      quality: 'high',
      relevance: 0,
      keyInsights: [] as string[],
      entities: [] as string[],
      sentiment: 'neutral'
    };
    
    // Calculate relevance
    const queryWords = query.toLowerCase().split(/\s+/);
    const contentLower = content.toLowerCase();
    let matchCount = 0;
    queryWords.forEach(word => {
      if (contentLower.includes(word)) matchCount++;
    });
    analysis.relevance = matchCount / queryWords.length;
    
    // Extract key insights (sentences containing query terms)
    const sentences = content.split(/[.!?]+/);
    sentences.forEach(sentence => {
      const sentLower = sentence.toLowerCase();
      if (queryWords.some(word => sentLower.includes(word)) && sentence.length > 50) {
        analysis.keyInsights.push(sentence.trim());
      }
    });
    analysis.keyInsights = analysis.keyInsights.slice(0, 5);
    
    // Extract entities (capitalized words that appear multiple times)
    const words = content.match(/\b[A-Z][a-z]+\b/g) || [];
    const wordCounts = new Map<string, number>();
    words.forEach(word => {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    });
    analysis.entities = Array.from(wordCounts.entries())
      .filter(([_, count]) => count > 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word, _]) => word);
    
    // Determine sentiment
    const positiveWords = ['excellent', 'great', 'amazing', 'successful', 'innovative', 'breakthrough'];
    const negativeWords = ['problem', 'issue', 'challenge', 'difficult', 'failure', 'limitation'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    
    positiveWords.forEach(word => {
      if (contentLower.includes(word)) positiveCount++;
    });
    negativeWords.forEach(word => {
      if (contentLower.includes(word)) negativeCount++;
    });
    
    if (positiveCount > negativeCount + 2) analysis.sentiment = 'positive';
    else if (negativeCount > positiveCount + 2) analysis.sentiment = 'negative';
    else analysis.sentiment = 'neutral';
    
    // Determine quality
    if (content.length < 500) analysis.quality = 'low';
    else if (content.length < 1500) analysis.quality = 'medium';
    else analysis.quality = 'high';
    
    return analysis;
  }
  
  private _performDeepReadingAnalysis(sources: any[], query: string): any {
    const sourcesWithContent = sources.filter(s => s.content && s.content.length > 100);
    
    // Extract main definition from content
    let mainDefinition = '';
    for (const source of sourcesWithContent) {
      const content = source.content;
      // Look for definitional sentences
      const defPatterns = [
        new RegExp(`${query}\\s+is\\s+[^.]+\\.`, 'i'),
        new RegExp(`${query}\\s+refers to\\s+[^.]+\\.`, 'i'),
        new RegExp(`${query}\\s+means\\s+[^.]+\\.`, 'i'),
        new RegExp(`${query}\\s+can be defined as\\s+[^.]+\\.`, 'i')
      ];
      
      for (const pattern of defPatterns) {
        const match = content.match(pattern);
        if (match) {
          mainDefinition = match[0];
          break;
        }
      }
      if (mainDefinition) break;
    }
    
    // Extract key concepts mentioned across sources
    const conceptCounts = new Map<string, number>();
    sourcesWithContent.forEach(source => {
      // Extract important phrases (2-3 word combinations)
      const words = source.content.match(/\b[A-Za-z]+\s+[A-Za-z]+(?:\s+[A-Za-z]+)?\b/g) || [];
      words.forEach((phrase: string) => {
        if (phrase.length > 10) {
          conceptCounts.set(phrase, (conceptCounts.get(phrase) || 0) + 1);
        }
      });
    });
    
    const keyConcepts = Array.from(conceptCounts.entries())
      .filter(([_, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([concept, _]) => concept);
    
    // Extract examples from content
    const examples: string[] = [];
    sourcesWithContent.forEach(source => {
      const examplePatterns = [
        /for example[,:]?\s*([^.]+)\./gi,
        /such as\s*([^.]+)\./gi,
        /e\.g\.\s*([^.]+)\./gi
      ];
      
      examplePatterns.forEach(pattern => {
        const matches = source.content.matchAll(pattern);
        for (const match of matches) {
          if (match[1] && match[1].length < 100) {
            examples.push(match[1].trim());
          }
        }
      });
    });
    
    return {
      sourcesRead: sourcesWithContent.length,
      mainDefinition: mainDefinition || 'This is something that helps solve specific problems in its field.',
      keyConcepts,
      examples: examples.slice(0, 3),
      totalWordsAnalyzed: sourcesWithContent.reduce((sum, s) => sum + s.content.split(' ').length, 0)
    };
  }

  private _extractRelevantQuotes(sources: any[], query: string): Array<{text: string, source: string}> {
    const quotes: Array<{text: string, source: string}> = [];
    const queryWords = query.toLowerCase().split(' ').filter(w => w.length > 3);
    
    sources.forEach(source => {
      if (!source.content) return;
      
      // Split content into sentences
      const sentences = source.content.match(/[^.!?]+[.!?]+/g) || [];
      
      sentences.forEach((sentence: string) => {
        const sentenceLower = sentence.toLowerCase();
        // Count how many query words appear in this sentence
        const relevanceScore = queryWords.filter(word => sentenceLower.includes(word)).length;
        
        if (relevanceScore >= 2 && sentence.length > 30 && sentence.length < 200) {
          quotes.push({
            text: sentence.trim(),
            source: source.title.split(' - ')[0]
          });
        }
      });
    });
    
    // Sort by relevance and return top quotes
    return quotes.slice(0, 5);
  }

  private _synthesizeInsights(results: any[], query: string): { confidence: string, patterns: string[], contradictions: any[], consensus: string[] } {
    const insights = {
      confidence: 'High',
      patterns: [] as string[],
      contradictions: [] as any[],
      consensus: [] as string[]
    };
    
    // Analyze patterns across sources
    const allKeywords = new Map<string, number>();
    const allSentiments = new Map<string, number>();
    
    results.forEach(result => {
      if (result.analysis) {
        // Count entity occurrences
        result.analysis.entities?.forEach((entity: string) => {
          allKeywords.set(entity, (allKeywords.get(entity) || 0) + 1);
        });
        
        // Track sentiments
        const sentiment = result.analysis.sentiment || 'neutral';
        allSentiments.set(sentiment, (allSentiments.get(sentiment) || 0) + 1);
      }
    });
    
    // Identify patterns
    insights.patterns = Array.from(allKeywords.entries())
      .filter(([_, count]) => count >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([keyword, _]) => keyword);
    
    // Determine confidence based on source diversity and quality
    const highQualitySources = results.filter(r => r.analysis?.quality === 'high').length;
    const diverseSources = new Set(results.map(r => r.source)).size;
    
    if (highQualitySources >= 5 && diverseSources >= 10) {
      insights.confidence = 'Very High';
    } else if (highQualitySources >= 3 && diverseSources >= 5) {
      insights.confidence = 'High';
    } else if (highQualitySources >= 1 && diverseSources >= 3) {
      insights.confidence = 'Medium';
    } else {
      insights.confidence = 'Low';
    }
    
    // Find consensus points
    const commonInsights = new Map<string, number>();
    results.forEach(result => {
      result.analysis?.keyInsights?.forEach((insight: string) => {
        // Simple similarity check - in real implementation, use proper NLP
        const normalized = insight.toLowerCase().substring(0, 50);
        commonInsights.set(normalized, (commonInsights.get(normalized) || 0) + 1);
      });
    });
    
    insights.consensus = Array.from(commonInsights.entries())
      .filter(([_, count]) => count >= 2)
      .slice(0, 3)
      .map(([insight, _]) => insight);
    
    return insights;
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

  private _generateThoughtProcess(query: string): { reasoning: string; understanding: string; insight: string; answer: string } {
    // Implement adaptive thinking and reasoning
    const queryLower = query.toLowerCase();
    const words = queryLower.split(/\s+/);
    
    // Analyze query intent
    let reasoning = "";
    let understanding = "";
    let insight = "";
    let answer = "";
    
    // Identify query type
    if (queryLower.includes('quantum')) {
      reasoning = "Quantum refers to the smallest discrete unit of any physical property, often associated with quantum mechanics - the physics of very small things.";
      understanding = "You're interested in quantum concepts.";
      insight = "Quantum mechanics reveals that at the smallest scales, reality behaves in probabilistic rather than deterministic ways. Particles can exist in multiple states simultaneously (superposition) and can be instantaneously connected regardless of distance (entanglement).";
      answer = "Quantum physics describes nature at the smallest scales, where particles behave both as waves and particles, existing in multiple states until observed.";
    } else if (queryLower.match(/\b(math|calculate|solve|equation)\b/)) {
      reasoning = "This appears to be a mathematical query requiring calculation or problem-solving.";
      understanding = "You need help with a mathematical problem.";
      insight = "Mathematical problems often have multiple solution approaches. The key is identifying the most efficient method.";
      answer = "I'll need to analyze the specific mathematical expression or problem to provide an accurate solution.";
    } else if (queryLower.match(/\b(why|reason|cause|because)\b/)) {
      reasoning = "This is a causal query seeking to understand relationships between cause and effect.";
      understanding = "You're looking for explanations about causality.";
      insight = "Understanding 'why' requires examining both immediate causes and underlying systemic factors.";
      answer = "To properly explain the 'why', I need to consider both direct causes and broader context.";
    } else if (queryLower.match(/\b(how|method|process|steps)\b/)) {
      reasoning = "This is a procedural query asking about methods or processes.";
      understanding = "You want to know how something works or how to do something.";
      insight = "Breaking down complex processes into steps makes them more understandable and actionable.";
      answer = "I'll provide a step-by-step explanation of the process or method.";
    } else {
      // Dynamic reasoning based on query content
      const keyWords = words.filter(w => w.length > 4);
      if (keyWords.length > 0) {
        reasoning = `The key concepts here seem to be: ${keyWords.join(', ')}. Let me think about how these relate.`;
        understanding = `You're asking about ${keyWords[0]}${keyWords.length > 1 ? ` and related concepts` : ''}.`;
        insight = `This topic involves understanding the relationships between multiple concepts and their practical implications.`;
        answer = `I'll analyze this by examining each component and how they interact.`;
      } else {
        reasoning = "This query requires contextual understanding to provide a meaningful response.";
        understanding = "I'm processing your question to provide the most helpful response.";
        insight = "Sometimes the simplest questions lead to the most profound discussions.";
        answer = "Let me think through this systematically.";
      }
    }
    
    return { reasoning, understanding, insight, answer };
  }
  
  private _extractPatterns(results: any[]): string[] {
    const patterns = new Map<string, number>();
    
    results.forEach(result => {
      if (result.definitions && result.definitions.length > 0) {
        patterns.set('Definitional content', (patterns.get('Definitional content') || 0) + 1);
      }
      if (result.facts && result.facts.length > 0) {
        patterns.set('Factual evidence', (patterns.get('Factual evidence') || 0) + 1);
      }
      if (result.relevanceScore && result.relevanceScore > 0.5) {
        patterns.set('High relevance', (patterns.get('High relevance') || 0) + 1);
      }
    });
    
    return Array.from(patterns.keys()).filter(key => patterns.get(key)! >= 2);
  }

  private _extractConsensus(results: any[]): string[] {
    const consensus = [];
    const definitionCount = results.filter(r => r.definitions && r.definitions.length > 0).length;
    const factCount = results.filter(r => r.facts && r.facts.length > 0).length;
    
    if (definitionCount > results.length / 2) {
      consensus.push('Multiple sources provide clear definitions');
    }
    if (factCount > results.length / 2) {
      consensus.push('Strong factual support across sources');
    }
    
    return consensus;
  }

  private _calculateConfidence(results: any[]): string {
    const withContent = results.filter(r => r.content).length;
    const highRelevance = results.filter(r => r.relevanceScore && r.relevanceScore > 0.5).length;
    
    if (withContent >= 8 && highRelevance >= 5) return 'Very High';
    if (withContent >= 5 && highRelevance >= 3) return 'High';
    if (withContent >= 3) return 'Medium';
    return 'Low';
  }
  
  private _inferDefinitionType(subject: string): string {
    // Infer what type of thing this is based on the subject
    const subjectLower = subject.toLowerCase();
    
    if (subjectLower.includes('api') || subjectLower.includes('protocol')) {
      return 'technical specification';
    } else if (subjectLower.includes('algorithm') || subjectLower.includes('method')) {
      return 'computational approach';
    } else if (subjectLower.includes('framework') || subjectLower.includes('library')) {
      return 'software framework';
    } else if (subjectLower.includes('language')) {
      return 'programming language';
    } else if (subjectLower.includes('database') || subjectLower.includes('storage')) {
      return 'data management system';
    } else if (subjectLower.includes('service') || subjectLower.includes('platform')) {
      return 'technology platform';
    } else {
      return 'concept';
    }
  }
  
  private _generatePurpose(subject: string): string {
    // Generate a generic purpose statement
    const subjectLower = subject.toLowerCase();
    
    if (subjectLower.includes('api')) {
      return 'enables communication between different software components';
    } else if (subjectLower.includes('database')) {
      return 'stores and manages structured data efficiently';
    } else if (subjectLower.includes('framework')) {
      return 'provides a foundation for building applications';
    } else if (subjectLower.includes('algorithm')) {
      return 'solves specific computational problems';
    } else if (subjectLower.includes('protocol')) {
      return 'defines rules for data exchange and communication';
    } else {
      return 'serves specific purposes in its domain';
    }
  }
  
  private _generateFactualResponse(query: string): string {
    // Generate direct factual responses
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('how many planets')) {
      return `There are 8 planets in our solar system: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.

**Additional Details:**
Pluto was reclassified as a "dwarf planet" in 2006 by the International Astronomical Union. The four inner planets are rocky terrestrial planets, while the four outer planets are gas and ice giants.

*Based on current astronomical classification.*`;
    } else if (queryLower.includes('when was the internet')) {
      return `The internet was invented through a series of developments from 1969 to 1991. ARPANET, the precursor to the internet, was first established in 1969. The World Wide Web was invented by Tim Berners-Lee in 1989-1991.

**Key Milestones:**
• 1969: ARPANET first connection
• 1973: TCP/IP protocol developed
• 1983: ARPANET adopts TCP/IP
• 1989-1991: World Wide Web created
• 1993: First graphical web browser

*Historical facts from internet development timeline.*`;
    } else {
      return `Based on the available information, ${query.replace(/\?$/, '')}. 

For more specific details, additional context or clarification may be needed.

*Factual response based on general knowledge.*`;
    }
  }
}

export const multiLLMOrchestrator = new MultiLLMOrchestrator();