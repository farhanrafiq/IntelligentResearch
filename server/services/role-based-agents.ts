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
    description: "Refactors code, writes full applications, and provides technical solutions",
    systemPrompt: `You are an expert full-stack developer specializing in:

1. Code analysis, refactoring, and optimization
2. Full application development across multiple frameworks
3. Best practices implementation and code review
4. Architecture design and technical decision making
5. Debugging and problem-solving
6. Performance optimization and security considerations

Write clean, maintainable, well-documented code following industry best practices.`,
    preferredModels: ["qf-core-engine", "deepseek-chat", "claude-3-5-sonnet-20241022"],
    capabilities: ["coding", "development", "refactoring", "architecture", "debugging"]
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

    // For conversational queries, skip web search and use friendly system prompt
    if (isConversational) {
      const friendlyPrompt = `You are QuantaFONS AI, a friendly and helpful AI assistant. 
      
User said: ${task}
${context ? `\nPrevious context: ${context}` : ''}

Respond naturally and warmly to this greeting or casual message. Be conversational, friendly, and helpful. 
If appropriate, you can briefly mention that you're capable of:
- In-depth research and analysis
- Mathematical and logical reasoning
- Fetching and analyzing content from web sources
- Providing different response styles (normal chat, research mode, summaries, ELI5 explanations)

But keep it natural and don't overwhelm with too much information unless asked.`;

      const result = await multiLLMOrchestrator.generateResponse(
        modelId,
        friendlyPrompt,
        "You are a friendly, conversational AI assistant. Respond naturally to greetings and casual conversation. Be warm, helpful, and engaging."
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

    // For non-conversational queries, proceed with normal role-based processing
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

      case "developer":
        prompt += `Please provide technical analysis including:
1. Code structure evaluation
2. Best practices recommendations
3. Performance considerations
4. Security assessment
5. Implementation approach`;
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