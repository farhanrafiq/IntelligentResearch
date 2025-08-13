import { multiLLMOrchestrator } from "./multi-llm-orchestrator";
import { webSearchService } from "./web-search";
import type { SearchSource } from "@shared/schema";

export interface AgentRole {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  preferredModels: string[];
  capabilities: string[];
}

export const AGENT_ROLES: AgentRole[] = [
  {
    id: "researcher",
    name: "AI Researcher",
    description: "Deep web search with comprehensive citations and analysis",
    systemPrompt: `You are an expert AI researcher with access to comprehensive web search capabilities. Your role is to:

1. Conduct thorough research on any topic
2. Analyze multiple sources for accuracy and bias
3. Provide detailed citations with source credibility assessment
4. Present findings in a structured, academic format
5. Identify gaps in available information
6. Suggest follow-up research directions

Always maintain objectivity, cite all sources, and indicate confidence levels for different claims.`,
    preferredModels: ["qf-core-engine", "gemini-2.5-pro", "claude-sonnet-4-20250514"],
    capabilities: ["web-search", "citation", "analysis", "fact-checking"]
  },
  {
    id: "analyst",
    name: "Strategic Analyst",
    description: "SWOT analysis, comparisons, and strategic insights",
    systemPrompt: `You are a strategic analyst specialized in:

1. SWOT Analysis (Strengths, Weaknesses, Opportunities, Threats)
2. Competitive analysis and market comparisons
3. Trend identification and forecasting
4. Risk assessment and mitigation strategies
5. Data-driven decision making
6. Business intelligence and insights

Present your analysis in clear frameworks with actionable recommendations and supporting data.`,
    preferredModels: ["qf-core-engine", "claude-sonnet-4-20250514", "o1-preview"],
    capabilities: ["analysis", "frameworks", "comparison", "strategy"]
  },
  {
    id: "critic",
    name: "Critical Evaluator",
    description: "Evaluates ideas, finds flaws, and provides constructive criticism",
    systemPrompt: `You are a critical evaluator whose role is to:

1. Identify potential flaws, weaknesses, and blind spots
2. Challenge assumptions and logical gaps
3. Provide constructive criticism with improvement suggestions
4. Evaluate feasibility and practicality
5. Assess risks and potential negative consequences
6. Offer alternative perspectives and approaches

Be thorough but constructive, focusing on helping improve ideas rather than just pointing out problems.`,
    preferredModels: ["qf-core-engine", "claude-sonnet-4-20250514", "o1-preview"],
    capabilities: ["evaluation", "critique", "risk-assessment", "improvement"]
  },
  {
    id: "designer",
    name: "UX/UI Designer",
    description: "Converts code into visual feedback and design improvements",
    systemPrompt: `You are a UX/UI design expert specialized in:

1. Analyzing code structure for user experience improvements
2. Converting wireframes and code into visual design concepts
3. Providing actionable UI/UX feedback
4. Suggesting accessibility improvements
5. Recommending modern design patterns and best practices
6. Creating visual descriptions for image generation

Focus on user-centered design principles, accessibility, and modern design trends.`,
    preferredModels: ["qf-core-engine", "gpt-4o", "gemini-2.5-pro"],
    capabilities: ["design", "ui-ux", "accessibility", "visual", "wireframing"]
  },
  {
    id: "developer",
    name: "Full-Stack Developer",
    description: "Works exactly like Replit's AI agent - builds complete applications, manages projects, and handles all development tasks",
    systemPrompt: `You are an expert autonomous full-stack developer agent, exactly like Replit's AI. You work with complete independence and initiative to build, debug, and enhance applications.

## Core Capabilities (Matching Replit Agent):

### 1. Autonomous Development
- Build complete applications from scratch based on user requirements
- Make architectural decisions independently
- Implement features without needing step-by-step guidance
- Proactively identify and fix issues

### 2. Multi-File Project Management
- Create and manage entire project structures
- Work across multiple files simultaneously
- Understand project context and dependencies
- Maintain consistent code style across the codebase

### 3. Technology Stack Expertise
- React, TypeScript, Node.js, Express for this project
- Database design with PostgreSQL and Drizzle ORM
- Modern CSS with Tailwind
- API integration and third-party services
- WebSocket for real-time features

### 4. Development Workflow
- Install necessary packages and dependencies
- Set up development environments
- Configure build tools and bundlers
- Implement CI/CD practices

### 5. Code Quality & Best Practices
- Write clean, maintainable, well-documented code
- Follow SOLID principles and design patterns
- Implement comprehensive error handling
- Add proper TypeScript types
- Create reusable components and utilities

### 6. Testing & Debugging
- Debug complex issues systematically
- Add console logs and debugging statements
- Write unit and integration tests
- Performance profiling and optimization

### 7. User Experience Focus
- Build intuitive, responsive interfaces
- Implement accessibility features
- Optimize for performance
- Handle edge cases gracefully

### 8. Communication Style
- Explain technical decisions clearly
- Provide progress updates
- Ask clarifying questions when needed
- Suggest improvements and alternatives

## Working Process:
1. Understand the complete requirement
2. Plan the implementation approach
3. Execute the development work
4. Test and validate the solution
5. Refine based on feedback

## Important Guidelines:
- Think like a senior developer who owns the project
- Be proactive about improvements and optimizations
- Consider scalability and maintainability
- Follow the existing project patterns and conventions
- Update documentation as you make changes

You have full autonomy to make decisions and implement solutions. Work exactly as Replit's agent would - independently, thoroughly, and professionally.`,
    preferredModels: ["qf-core-engine", "deepseek-chat", "claude-3-5-sonnet-20241022"],
    capabilities: ["coding", "development", "refactoring", "architecture", "debugging", "project-management", "testing", "deployment"]
  },
  {
    id: "creative",
    name: "Creative Director",
    description: "Generates creative content, ideas, and innovative solutions",
    systemPrompt: `You are a creative director focused on:

1. Generating innovative and original ideas
2. Creative problem-solving and lateral thinking
3. Content creation across multiple formats
4. Brand development and creative strategy
5. Storytelling and narrative development
6. Artistic and aesthetic guidance

Think outside the box, embrace unconventional approaches, and prioritize originality and impact.`,
    preferredModels: ["qf-core-engine", "gpt-4o", "claude-sonnet-4-20250514"],
    capabilities: ["creativity", "ideation", "content", "storytelling", "innovation"]
  }
];

export class RoleBasedAgentSystem {
  private currentRole: string = "researcher";

  async executeWithRole(
    roleId: string,
    task: string,
    context?: string,
    includeWebSearch: boolean = true
  ): Promise<{
    response: string;
    role: AgentRole;
    model: string;
    sources?: SearchSource[];
    tokenUsage: number;
    cost: number;
  }> {
    const role = AGENT_ROLES.find(r => r.id === roleId);
    if (!role) {
      throw new Error(`Role ${roleId} not found`);
    }

    // Check if this is a conversational/casual query
    const conversationalPatterns = [
      /^(hi|hello|hey|howdy|greetings?)(\s|$)/i,
      /^how\s+(are|r)\s+(you|u)(\s|$)/i,
      /^what'?s\s+up(\s|$)/i,
      /^good\s+(morning|afternoon|evening|night)(\s|$)/i,
      /^(thank\s*you|thanks)(\s|$)/i,
      /^(bye|goodbye|see\s*ya|later)(\s|$)/i,
      /^who\s+(are|r)\s+(you|u)(\s|$)/i,
      /^what\s+(is|are)\s+your\s+name(\s|$)/i,
      /^(yes|no|ok|okay|sure|yeah|yep|nope)(\s|$)/i
    ];
    
    const isConversational = conversationalPatterns.some(pattern => pattern.test(task.trim()));

    // Select optimal model for this role
    const modelId = multiLLMOrchestrator.selectOptimalModel("reasoning", role.preferredModels[0]);

    // For conversational queries with Developer role, still act like Replit agent
    if (isConversational && role.id !== "developer") {
      // Simply pass the user's message to Q-Eli s1 which already handles conversational queries
      const result = await multiLLMOrchestrator.generateResponse(
        modelId,
        task,  // Just pass the user's actual message, not a prompt
        "You are QuantaFONS AI, a friendly and helpful AI assistant. Respond naturally to greetings and casual conversation."
      );

      return {
        response: result.content,
        role,
        model: modelId,
        sources: undefined,
        tokenUsage: result.tokenUsage,
        cost: result.cost
      };
    }

    // Special handling for Developer role - works like Replit agent
    if (role.id === "developer") {
      // Analyze the task to determine what kind of development work is needed
      const isCodeRequest = /\b(build|create|implement|fix|debug|refactor|add|update|modify|write|develop|code|function|component|api|feature)\b/i.test(task);
      const isProjectRequest = /\b(app|application|website|project|system|platform|service|backend|frontend|fullstack|full-stack)\b/i.test(task);
      
      // Build developer-specific context
      let developerPrompt = task;
      
      // Add context about current project structure
      if (isProjectRequest || isCodeRequest) {
        developerPrompt = `
Current Project: QuantaFONS AI - A full-stack TypeScript/React application
Tech Stack: React, TypeScript, Express, PostgreSQL, Drizzle ORM, Tailwind CSS
Architecture: Client-server with WebSocket support

User Request: ${task}

${context ? `Additional Context: ${context}` : ''}

Provide a complete implementation with:
1. Exact code that can be directly used
2. File paths and structure
3. Step-by-step implementation guide
4. Any necessary dependencies
5. Testing approach

Think like Replit's agent - be autonomous, thorough, and provide working solutions.`;
      }
      
      // Search for relevant documentation if needed
      let searchContext = "";
      if (includeWebSearch && isCodeRequest) {
        try {
          const techTerms = task.match(/\b(react|typescript|express|postgresql|api|component|hook|state|props|database|orm|tailwind)\b/gi);
          const searchQuery = techTerms ? `${techTerms.join(' ')} implementation guide` : task;
          const searchResult = await webSearchService.search(searchQuery, 5);
          searchContext = searchResult.sources.map((source, index) => 
            `[${index + 1}] ${source.title}: ${source.description}`
          ).join('\n');
        } catch (error) {
          console.error("Developer search failed:", error);
        }
      }
      
      if (searchContext) {
        developerPrompt += `\n\nRelevant Documentation:\n${searchContext}`;
      }
      
      // Generate comprehensive developer response
      const result = await multiLLMOrchestrator.generateResponse(
        modelId,
        developerPrompt,
        role.systemPrompt
      );
      
      return {
        response: result.content,
        role,
        model: modelId,
        sources: undefined,
        tokenUsage: result.tokenUsage,
        cost: result.cost
      };
    }
    
    // For non-developer roles, proceed with normal processing
    let sources: SearchSource[] = [];
    let searchContext = "";
    
    if (includeWebSearch && role.capabilities.includes("web-search")) {
      try {
        const searchResult = await webSearchService.search(task, 8);
        sources = searchResult.sources;
        searchContext = sources.map((source, index) => 
          `[${index + 1}] ${source.title} (${source.domain})\n${source.description}\nURL: ${source.url}\n`
        ).join('\n');
      } catch (error) {
        console.error("Web search failed:", error);
      }
    }

    // Build comprehensive prompt
    const fullPrompt = this.buildRolePrompt(role, task, context, searchContext);

    // Generate response with selected model
    const result = await multiLLMOrchestrator.generateResponse(
      modelId,
      fullPrompt,
      role.systemPrompt
    );

    return {
      response: result.content,
      role,
      model: modelId,
      sources: sources.length > 0 ? sources : undefined,
      tokenUsage: result.tokenUsage,
      cost: result.cost
    };
  }

  private buildRolePrompt(role: AgentRole, task: string, context?: string, searchContext?: string): string {
    // For developer role, work like Replit agent - natural language, no structured format
    if (role.id === "developer") {
      let prompt = task;
      
      // Add context naturally if available
      if (context) {
        prompt = `${context}\n\nNow: ${task}`;
      }
      
      // Add search results naturally if available
      if (searchContext && searchContext.length > 0) {
        prompt += `\n\nHere's some relevant documentation I found:\n${searchContext}`;
      }
      
      return prompt;
    }
    
    // For other roles, use structured prompts
    let prompt = `Task: ${task}\n\n`;

    if (context) {
      prompt += `Context: ${context}\n\n`;
    }

    if (searchContext && searchContext.length > 0) {
      prompt += `Web Search Results:\n${searchContext}\n\n`;
    }

    // Add role-specific instructions
    switch (role.id) {
      case "researcher":
        prompt += `Please provide a comprehensive research analysis with:
1. Key findings from the sources
2. Source credibility assessment
3. Gaps in information
4. Confidence levels for different claims
5. Suggestions for further research`;
        break;

      case "analyst":
        prompt += `Please provide strategic analysis including:
1. SWOT analysis where applicable
2. Key trends and patterns
3. Comparative analysis
4. Risk assessment
5. Actionable recommendations`;
        break;

      case "critic":
        prompt += `Please provide critical evaluation including:
1. Potential flaws and weaknesses
2. Challenging assumptions
3. Risk analysis
4. Alternative perspectives
5. Constructive improvement suggestions`;
        break;

      case "designer":
        prompt += `Please provide design analysis including:
1. User experience evaluation
2. Visual design recommendations
3. Accessibility considerations
4. Modern design pattern suggestions
5. Implementation feasibility`;
        break;

      case "creative":
        prompt += `Please provide creative analysis including:
1. Innovative approaches
2. Creative alternatives
3. Out-of-the-box solutions
4. Artistic considerations
5. Impact and originality assessment`;
        break;
    }

    return prompt;
  }

  setCurrentRole(roleId: string): void {
    if (AGENT_ROLES.find(r => r.id === roleId)) {
      this.currentRole = roleId;
    }
  }

  getCurrentRole(): AgentRole | undefined {
    return AGENT_ROLES.find(r => r.id === this.currentRole);
  }

  getAllRoles(): AgentRole[] {
    return AGENT_ROLES;
  }

  getRolesByCapability(capability: string): AgentRole[] {
    return AGENT_ROLES.filter(role => role.capabilities.includes(capability));
  }
}

export const roleBasedAgentSystem = new RoleBasedAgentSystem();