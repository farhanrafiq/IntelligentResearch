import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, requireAuth, getCurrentUser, getAuthenticatedUser } from "./auth";
import { webSearchService } from "./services/web-search";
import { multiLLMOrchestrator } from "./services/multi-llm-orchestrator";
import { insertSearchQuerySchema, loginSchema, registerSchema, type WebSocketMessage } from "@shared/schema";
import { z } from "zod";
import passport from "passport";

const connectedClients = new Map<WebSocket, { userId?: string; roomId?: string }>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Setup authentication
  setupAuth(app);
  
  // WebSocket server for real-time collaboration
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket) => {
    connectedClients.set(ws, {});
    
    ws.on('message', async (data: string) => {
      try {
        const message: WebSocketMessage = JSON.parse(data);
        console.log("WebSocket message:", message);
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });
    
    ws.on('close', () => {
      connectedClients.delete(ws);
    });
  });

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }
      
      const existingEmail = await storage.getUserByEmail(userData.email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already exists" });
      }
      
      // Create user
      const user = await storage.createUser(userData);
      
      req.login(user, (err) => {
        if (err) {
          console.error("Login error:", err);
          return res.status(500).json({ message: "Registration successful but login failed" });
        }
        
        res.json({ 
          message: "Registration successful", 
          user: { 
            id: user.id, 
            username: user.username, 
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName 
          } 
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", passport.authenticate("local"), (req, res) => {
    const user = getAuthenticatedUser(req);
    res.json({ 
      message: "Login successful", 
      user: user ? { 
        id: user.id, 
        username: user.username, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName 
      } : null 
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout(() => {
      res.json({ message: "Logout successful" });
    });
  });

  app.get("/api/auth/user", getCurrentUser, (req, res) => {
    const user = getAuthenticatedUser(req);
    if (user) {
      res.json({ 
        id: user.id, 
        username: user.username, 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName 
      });
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // Main Ask endpoint - Full AI-powered answer engine with web search
  app.post("/api/ask", async (req, res) => {
    try {
      console.log("Ask endpoint hit with body:", req.body);
      
      const { 
        query, 
        question,
        mode = "research" 
      } = req.body;
      
      const userQuery = query || question;
      
      if (!userQuery || typeof userQuery !== "string") {
        console.log("Invalid query received:", userQuery);
        return res.status(400).json({ message: "Question is required" });
      }

      console.log("Processing query:", userQuery, "in mode:", mode);

      // Step 1: Web Search (top 3 results as requested)
      const searchResult = await webSearchService.search(userQuery, 3);
      console.log("Search completed, found", searchResult.sources.length, "sources");

      // Step 2: AI Processing with search context
      let systemPrompt = "You are an expert AI assistant. Based on the user's query and web search results, provide a comprehensive response with proper citations.";
      
      if (mode === "summary") {
        systemPrompt = "You are an expert AI assistant. Provide a concise summary based on the search results with proper citations.";
      } else if (mode === "eli5") {
        systemPrompt = "You are an expert AI assistant. Explain the topic in simple terms that a 5-year-old could understand, based on the search results. Include citations.";
      }

      const contextPrompt = searchResult.sources.length > 0 
        ? `${userQuery}\n\nSearch Results:\n${searchResult.sources.map((s, i) => `${i+1}. ${s.title} (${s.domain}): ${s.description}`).join('\n')}`
        : userQuery;

      let aiResponse;
      try {
        aiResponse = await multiLLMOrchestrator.generateResponse(
          "gpt-4o",
          contextPrompt,
          systemPrompt
        );
      } catch (error: any) {
        if (error.message && error.message.includes('quota exceeded')) {
          // Demo mode fallback with sources
          aiResponse = {
            content: `Demo Mode: I received your question "${userQuery}" and found ${searchResult.sources.length} relevant sources. However, the OpenAI API quota has been exceeded.\n\n**Sources Found:**\n${searchResult.sources.map((s, i) => `${i+1}. [${s.title}](${s.url}) - ${s.domain}`).join('\n')}\n\nTo get real AI responses with full analysis, please ensure your OpenAI account has sufficient credits. The system successfully performed web search and would normally provide comprehensive analysis of these sources.`,
            tokenUsage: 0
          };
        } else {
          throw error;
        }
      }

      console.log("AI response generated:", aiResponse.content.substring(0, 100) + "...");

      const response = {
        answer: aiResponse.content,
        sources: searchResult.sources,
        searchTime: searchResult.searchTime,
        totalResults: searchResult.totalResults,
        model: "gpt-4o",
        mode: mode,
        usage: aiResponse.tokenUsage,
        timestamp: new Date().toISOString()
      };

      res.json(response);

    } catch (error: any) {
      console.error("Ask endpoint error:", error);
      res.status(500).json({ 
        message: error.message || "Failed to generate AI response",
        error: error.toString()
      });
    }
  });

  // History endpoint - stores and retrieves past questions and answers
  app.get("/api/history", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const history = await storage.getUserSearchQueries(user.id);
      res.json(history);
    } catch (error) {
      console.error("History endpoint error:", error);
      res.status(500).json({ message: "Failed to retrieve history" });
    }
  });

  // Sources endpoint - returns citation links from search results
  app.get("/api/sources/:queryId", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const queryId = parseInt(req.params.queryId);
      const searchQuery = await storage.getSearchQuery(queryId);
      
      if (!searchQuery || searchQuery.userId !== user.id) {
        return res.status(404).json({ message: "Query not found" });
      }

      res.json({
        queryId: searchQuery.id,
        query: searchQuery.query,
        sources: searchQuery.sources || [],
        timestamp: searchQuery.createdAt
      });
    } catch (error) {
      console.error("Sources endpoint error:", error);
      res.status(500).json({ message: "Failed to retrieve sources" });
    }
  });

  // Enhanced search endpoint for authenticated users
  app.post("/api/search", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { 
        query, 
        mode = "research", 
        aiModel = "gpt-4o", 
        thinkingEnabled = true,
        searchSources = 10
      } = req.body;
      
      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query is required" });
      }

      // Create search query record
      const searchQuery = await storage.createSearchQuery({
        userId: user.id,
        query,
        mode,
        aiModel,
        thinkingEnabled,
        searchSources,
        response: null,
        sources: null,
      });

      // Perform web search
      const searchResult = await webSearchService.search(query, searchSources);

      // AI Processing
      const aiResponse = await multiLLMOrchestrator.generateResponse(
        aiModel,
        `${query}\n\nSearch Results:\n${searchResult.sources.map((s, i) => `${i+1}. ${s.title} (${s.domain}): ${s.description}`).join('\n')}`,
        `You are an expert AI assistant providing ${mode} responses. Be comprehensive and helpful. ${thinkingEnabled ? 'Show your reasoning process.' : ''}`
      );

      // Update search query with results
      await storage.updateSearchResponse(
        searchQuery.id, 
        aiResponse.content, 
        searchResult.sources.map(s => s.url),
        searchResult.searchTime,
        searchResult.totalResults
      );

      const formattedResponse = {
        content: aiResponse.content,
        model: aiModel,
        sources: searchResult.sources,
        reasoning: [`Used ${aiModel} for ${mode} analysis`, `Analyzed ${searchResult.sources.length} sources`],
        thinkingProcess: thinkingEnabled ? "AI processed your request with full reasoning" : undefined,
        queryId: searchQuery.id
      };

      res.json(formattedResponse);

    } catch (error: any) {
      console.error("Search endpoint error:", error);
      res.status(500).json({ 
        message: error.message || "Failed to generate AI response",
        error: error.toString()
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  return httpServer;
}