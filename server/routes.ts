import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { webSearchService } from "./services/web-search";
import { multiLLMOrchestrator } from "./services/multi-llm-orchestrator";
import { insertSearchQuerySchema, type WebSocketMessage } from "@shared/schema";
import { z } from "zod";
import path from "path";
import fs from "fs";

const connectedClients = new Map<WebSocket, { userId?: string; roomId?: string }>();

// Enhanced search options schema
const searchRequestSchema = z.object({
  query: z.string().min(1).max(1000),
  mode: z.enum(["research", "summary", "eli5"]).default("research"),
  aiModel: z.string().default("gpt-4o"),
  thinkingEnabled: z.boolean().default(true),
  searchSources: z.number().min(1).max(20).default(3),
  agentRole: z.string().default("researcher"),
  streamResponse: z.boolean().default(false),
});

type SearchRequest = z.infer<typeof searchRequestSchema>;

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time features
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket) => {
    console.log("WebSocket client connected");
    connectedClients.set(ws, {});
    
    ws.on('message', async (data: string) => {
      try {
        const message: WebSocketMessage = JSON.parse(data);
        console.log("WebSocket message:", message);
        // Handle real-time collaboration features here
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });
    
    ws.on('close', () => {
      console.log("WebSocket client disconnected");
      connectedClients.delete(ws);
    });
  });

  // Main search endpoint - the core of our Perplexity AI clone
  app.post("/api/search", async (req, res) => {
    try {
      const searchData = searchRequestSchema.parse(req.body);
      const startTime = Date.now();

      console.log(`Processing search: "${searchData.query}" with mode: ${searchData.mode}`);

      // Step 1: Perform web search
      console.log("Fetching web search results...");
      const searchSources = await webSearchService.getTopSources(
        searchData.query, 
        searchData.searchSources
      );

      if (searchSources.length === 0) {
        return res.status(500).json({ 
          error: "Unable to fetch search results. Please check your search API configuration." 
        });
      }

      console.log(`Found ${searchSources.length} search sources`);

      // Step 2: Generate AI response using the search results
      console.log("Generating AI response...");
      const aiResponse = await multiLLMOrchestrator.generateResponse(
        searchData.query,
        searchSources,
        {
          model: searchData.aiModel,
          mode: searchData.mode,
          thinkingEnabled: searchData.thinkingEnabled,
          agentRole: searchData.agentRole,
        }
      );

      const searchTime = Date.now() - startTime;
      console.log(`Search completed in ${searchTime}ms`);

      // Step 3: Save search to history
      try {
        await storage.saveSearchQuery({
          userId: "anonymous", // For now, using anonymous until auth is fully integrated
          query: searchData.query,
          mode: searchData.mode,
          aiModel: searchData.aiModel,
          thinkingEnabled: searchData.thinkingEnabled,
          searchSources: searchData.searchSources,
          response: aiResponse.content,
          sources: searchSources,
          reasoning: aiResponse.reasoning || [],
          searchTime,
          totalSources: searchSources.length,
        });
      } catch (saveError) {
        console.error("Error saving search query:", saveError);
        // Continue without failing the request
      }

      // Step 4: Return comprehensive response
      res.json({
        success: true,
        data: {
          query: searchData.query,
          response: aiResponse.content,
          sources: searchSources,
          reasoning: aiResponse.reasoning,
          metadata: {
            model: searchData.aiModel,
            mode: searchData.mode,
            searchTime,
            sourceCount: searchSources.length,
            timestamp: new Date().toISOString(),
          }
        }
      });

    } catch (error: any) {
      console.error("Search endpoint error:", error);
      
      res.status(500).json({ 
        error: "Search failed", 
        details: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Streaming search endpoint for real-time responses
  app.post("/api/search/stream", async (req, res) => {
    try {
      const searchData = searchRequestSchema.parse(req.body);
      
      // Set up Server-Sent Events
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });

      const sendEvent = (event: string, data: any) => {
        res.write(`event: ${event}\n`);
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      sendEvent('search_start', { query: searchData.query });

      // Step 1: Get search sources
      const searchSources = await webSearchService.getTopSources(
        searchData.query, 
        searchData.searchSources
      );

      sendEvent('sources_found', { sources: searchSources });

      // Step 2: Stream AI response
      const aiResponse = await multiLLMOrchestrator.generateStreamingResponse(
        searchData.query,
        searchSources,
        {
          model: searchData.aiModel,
          mode: searchData.mode,
          thinkingEnabled: searchData.thinkingEnabled,
          agentRole: searchData.agentRole,
        },
        (chunk: string) => {
          sendEvent('response_chunk', { chunk });
        }
      );

      sendEvent('search_complete', { 
        response: aiResponse.content,
        sources: searchSources 
      });

      res.end();

    } catch (error: any) {
      console.error("Streaming search error:", error);
      res.write(`event: error\n`);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  });

  // Search history endpoint
  app.get("/api/history", async (req, res) => {
    try {
      const userId = "anonymous"; // Update when auth is integrated
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;

      const history = await storage.getSearchHistory(userId, limit, offset);
      
      res.json({
        success: true,
        data: history,
        pagination: {
          limit,
          offset,
          total: history.length,
        }
      });
    } catch (error: any) {
      console.error("History endpoint error:", error);
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  // Individual search result endpoint
  app.get("/api/search/:id", async (req, res) => {
    try {
      const searchId = parseInt(req.params.id);
      const searchResult = await storage.getSearchById(searchId);
      
      if (!searchResult) {
        return res.status(404).json({ error: "Search not found" });
      }

      res.json({
        success: true,
        data: searchResult
      });
    } catch (error: any) {
      console.error("Get search endpoint error:", error);
      res.status(500).json({ error: "Failed to fetch search result" });
    }
  });

  // Export search result as PDF endpoint
  app.get("/api/search/:id/export", async (req, res) => {
    try {
      const searchId = parseInt(req.params.id);
      const format = req.query.format || 'json';
      
      const searchResult = await storage.getSearchById(searchId);
      
      if (!searchResult) {
        return res.status(404).json({ error: "Search not found" });
      }

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="search-${searchId}.json"`);
        res.json(searchResult);
      } else {
        // For other formats, return JSON for now
        res.json({
          success: true,
          message: `Export format '${format}' is planned for future release`,
          data: searchResult
        });
      }
    } catch (error: any) {
      console.error("Export endpoint error:", error);
      res.status(500).json({ error: "Failed to export search result" });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      services: {
        openai: !!process.env.OPENAI_API_KEY,
        bing_search: !!process.env.BING_SEARCH_API_KEY,
        serp_api: !!process.env.SERP_API_KEY,
        database: true, // Assume database is working if we get this far
      }
    });
  });

  // Suggestions endpoint for query suggestions
  app.get("/api/suggestions", async (req, res) => {
    try {
      const query = req.query.q as string || "";
      
      // Generate smart suggestions based on query
      const suggestions = [
        `${query} latest research`,
        `${query} best practices`,
        `${query} how it works`,
        `${query} pros and cons`,
        `${query} compared to alternatives`,
      ].filter(s => s.length > query.length + 1);

      res.json({
        success: true,
        suggestions: suggestions.slice(0, 5)
      });
    } catch (error: any) {
      console.error("Suggestions endpoint error:", error);
      res.status(500).json({ error: "Failed to generate suggestions" });
    }
  });

  // Serve our vanilla HTML file directly at root to bypass React issues
  app.get("/", (_req, res) => {
    const htmlPath = path.resolve("client/index.html");
    if (fs.existsSync(htmlPath)) {
      res.sendFile(htmlPath);
    } else {
      res.status(404).send('HTML file not found');
    }
  });

  return httpServer;
}