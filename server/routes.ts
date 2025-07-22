import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { webSearchService } from "./services/web-search";
import { multiLLMOrchestrator } from "./services/multi-llm-orchestrator";
import { roleBasedAgentSystem } from "./services/role-based-agents";
import { documentIntelligenceService } from "./services/document-intelligence";
import { imageGenerationService } from "./services/image-generation";
import { exportService } from "./services/export-service";
import { insertSearchQuerySchema, type WebSocketMessage } from "@shared/schema";
import { z } from "zod";

const connectedClients = new Map<WebSocket, { userId?: number; roomId?: string }>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time collaboration
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket) => {
    connectedClients.set(ws, {});
    
    ws.on('message', async (data: string) => {
      try {
        const message: WebSocketMessage = JSON.parse(data);
        await handleWebSocketMessage(ws, message);
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });
    
    ws.on('close', () => {
      connectedClients.delete(ws);
    });
  });

  // Ask endpoint - revolutionary search with thinking capability
  app.post("/api/ask", async (req, res) => {
    try {
      const { 
        query, 
        mode = "research", 
        aiModel = "gpt-4o", 
        userId, 
        sessionId,
        thinkingEnabled = true,
        searchSources = 10
      } = req.body;
      
      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query is required" });
      }

      // Broadcast search start
      broadcastToRoom(sessionId || "default", {
        type: "search_start",
        data: { query, mode, aiModel, thinkingEnabled }
      });

      // Create search query record
      const searchQuery = await storage.createSearchQuery({
        userId,
        query,
        mode,
        aiModel,
        thinkingEnabled,
        searchSources,
        response: null,
        sources: null,
      });

      // Step 1: Web Search with thinking capability
      broadcastToRoom(sessionId || searchQuery.id.toString(), {
        type: "search_progress",
        data: { step: "thinking", message: "AI is thinking about your query and searching for information..." }
      });

      const searchResult = await webSearchService.search(query, searchSources);

      // Step 2: AI Processing with thinking
      broadcastToRoom(sessionId || searchQuery.id.toString(), {
        type: "search_progress",
        data: { step: "analyzing", message: "AI is analyzing sources and generating comprehensive response..." }
      });

      const aiResponse = await multiLLMOrchestrator.generateResponse(
        aiModel,
        `${query}\n\nSearch Results:\n${searchResult.sources.map((s, i) => `${i+1}. ${s.title} (${s.domain}): ${s.description}`).join('\n')}`,
        `You are an expert AI assistant. Based on the user's query and web search results, provide a comprehensive ${mode} response. ${thinkingEnabled ? 'Show your reasoning process in <thinking> tags.' : ''}`
      );

      // Update search query with results
      await storage.updateSearchQuery(searchQuery.id, {
        response: aiResponse.content,
        sources: searchResult.sources,
      });

      // Format response for frontend
      const formattedResponse = {
        content: aiResponse.content,
        model: aiModel,
        sources: searchResult.sources,
        reasoning: [`Used ${aiModel} for ${mode} analysis`, `Analyzed ${searchResult.sources.length} sources`, `Generated response in ${aiResponse.tokenUsage} tokens`],
        thinkingProcess: thinkingEnabled ? "AI thinking process would be extracted here" : undefined
      };

      // Broadcast completion
      broadcastToRoom(sessionId || searchQuery.id.toString(), {
        type: "search_complete",
        data: { 
          queryId: searchQuery.id, 
          response: formattedResponse,
          searchTime: searchResult.searchTime,
          totalSources: searchResult.totalResults
        }
      });

      res.json({
        queryId: searchQuery.id,
        response: formattedResponse,
        searchTime: searchResult.searchTime,
        totalSources: searchResult.totalResults
      });

    } catch (error) {
      console.error("Ask endpoint error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Internal server error" 
      });
    }
  });

  // Get available AI models
  app.get("/api/models", (req, res) => {
    try {
      const availableModels = multiLLMOrchestrator.getAvailableModels();
      const modelsByProvider: Record<string, any[]> = {};
      
      availableModels.forEach(model => {
        if (!modelsByProvider[model.provider]) {
          modelsByProvider[model.provider] = [];
        }
        modelsByProvider[model.provider].push({
          id: model.id,
          name: model.name,
          provider: model.provider,
          version: "latest",
          capabilities: model.strengths,
          contextWindow: model.maxTokens,
          available: model.available
        });
      });

      res.json({
        all: availableModels.map(model => ({
          id: model.id,
          name: model.name,
          provider: model.provider,
          version: "latest",
          capabilities: model.strengths,
          contextWindow: model.maxTokens,
          available: model.available
        })),
        byProvider: modelsByProvider,
        total: availableModels.length
      });
    } catch (error) {
      console.error("Models endpoint error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Role-based agent endpoint
  app.post("/api/agent", async (req, res) => {
    try {
      const { roleId, task, context, includeWebSearch = true } = req.body;
      
      if (!roleId || !task) {
        return res.status(400).json({ message: "Role ID and task are required" });
      }

      const result = await roleBasedAgentSystem.executeWithRole(
        roleId,
        task,
        context,
        includeWebSearch
      );

      res.json({
        ...result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Agent endpoint error:", error);
      res.status(500).json({ message: error.message || "Internal server error" });
    }
  });

  // Get available agent roles
  app.get("/api/agents", (req, res) => {
    try {
      const roles = roleBasedAgentSystem.getAllRoles();
      res.json({
        roles,
        total: roles.length
      });
    } catch (error) {
      console.error("Agents endpoint error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Image generation endpoint
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, context, type = "concept" } = req.body;
      
      if (!prompt && !context) {
        return res.status(400).json({ message: "Prompt or context is required" });
      }

      const result = context 
        ? await imageGenerationService.generateFromContext(context, type)
        : await imageGenerationService.generateImage({ prompt });

      res.json(result);
    } catch (error) {
      console.error("Image generation endpoint error:", error);
      res.status(500).json({ message: error.message || "Internal server error" });
    }
  });

  // Export endpoint
  app.post("/api/export", async (req, res) => {
    try {
      const { format, title, content, sources, metadata } = req.body;
      
      if (!format || !title || !content) {
        return res.status(400).json({ message: "Format, title, and content are required" });
      }

      const result = await exportService.exportContent({
        format,
        title,
        content,
        sources,
        metadata
      });

      res.json(result);
    } catch (error) {
      console.error("Export endpoint error:", error);
      res.status(500).json({ message: error.message || "Internal server error" });
    }
  });

  // History endpoint
  app.get("/api/history", async (req, res) => {
    try {
      const { userId, limit } = req.query;
      const userIdNum = userId ? parseInt(userId as string) : undefined;
      const limitNum = limit ? parseInt(limit as string) : 50;

      const history = await storage.getSearchHistory(userIdNum, limitNum);
      res.json(history);
    } catch (error) {
      console.error("History endpoint error:", error);
      res.status(500).json({ message: "Failed to fetch search history" });
    }
  });

  // Sources endpoint
  app.get("/api/sources/:queryId", async (req, res) => {
    try {
      const queryId = parseInt(req.params.queryId);
      const searchQuery = await storage.getSearchQuery(queryId);
      
      if (!searchQuery) {
        return res.status(404).json({ message: "Search query not found" });
      }

      res.json({
        queryId,
        query: searchQuery.query,
        sources: searchQuery.sources || [],
        timestamp: searchQuery.timestamp,
      });
    } catch (error) {
      console.error("Sources endpoint error:", error);
      res.status(500).json({ message: "Failed to fetch sources" });
    }
  });

  // Collaboration room endpoints
  app.post("/api/collaboration/rooms", async (req, res) => {
    try {
      const { name, createdBy, participants = [] } = req.body;
      
      const room = await storage.createCollaborationRoom({
        name,
        createdBy,
        participants,
        isActive: true,
      });

      res.json(room);
    } catch (error) {
      console.error("Create room error:", error);
      res.status(500).json({ message: "Failed to create collaboration room" });
    }
  });

  app.get("/api/collaboration/rooms/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const rooms = await storage.getUserCollaborationRooms(userId);
      res.json(rooms);
    } catch (error) {
      console.error("Get rooms error:", error);
      res.status(500).json({ message: "Failed to fetch collaboration rooms" });
    }
  });

  // Intent prediction endpoint
  app.post("/api/intent/analyze", async (req, res) => {
    try {
      const { query, userId, sessionId } = req.body;
      const intentAnalysis = await intentService.analyzeIntent(query, userId, sessionId);
      const searchPrediction = await intentService.predictNextSearches(query, userId, sessionId);
      
      res.json({ intentAnalysis, searchPrediction });
    } catch (error) {
      console.error("Intent analysis error:", error);
      res.status(500).json({ message: "Failed to analyze intent" });
    }
  });

  // AR/VR Interface endpoints
  app.post("/api/arvr/session", async (req, res) => {
    try {
      const { sessionId, deviceType } = req.body;
      const session = await arVrService.createArVrSession(sessionId, deviceType);
      res.json(session);
    } catch (error) {
      console.error("AR/VR session error:", error);
      res.status(500).json({ message: "Failed to create AR/VR session" });
    }
  });

  app.post("/api/arvr/spatial-query", async (req, res) => {
    try {
      const { sessionId, arInterface } = req.body;
      const result = await arVrService.processSpatialQuery(sessionId, arInterface);
      res.json(result);
    } catch (error) {
      console.error("Spatial query error:", error);
      res.status(500).json({ message: "Failed to process spatial query" });
    }
  });

  app.post("/api/arvr/holographic-response", async (req, res) => {
    try {
      const { response, arInterface } = req.body;
      const display = await arVrService.renderHolographicResponse(response, arInterface);
      res.json(display);
    } catch (error) {
      console.error("Holographic response error:", error);
      res.status(500).json({ message: "Failed to render holographic response" });
    }
  });

  // Image generation endpoints
  app.post("/api/image/generate", async (req, res) => {
    try {
      const { prompt, style = "realistic" } = req.body;
      const result = await imageService.generateImage(prompt, style);
      res.json(result);
    } catch (error) {
      console.error("Image generation error:", error);
      res.status(500).json({ message: "Failed to generate image" });
    }
  });

  app.post("/api/image/analyze", async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      const analysis = await imageService.analyzeImage(imageBase64);
      res.json(analysis);
    } catch (error) {
      console.error("Image analysis error:", error);
      res.status(500).json({ message: "Failed to analyze image" });
    }
  });

  app.post("/api/image/search-visualization", async (req, res) => {
    try {
      const { query, searchResults } = req.body;
      const result = await imageService.generateSearchVisualization(query, searchResults);
      res.json(result);
    } catch (error) {
      console.error("Search visualization error:", error);
      res.status(500).json({ message: "Failed to generate search visualization" });
    }
  });

  // Video generation endpoints
  app.post("/api/video/generate", async (req, res) => {
    try {
      const { topic, script, style = "educational" } = req.body;
      const result = await videoService.generateExplanationVideo(topic, script, style);
      res.json(result);
    } catch (error) {
      console.error("Video generation error:", error);
      res.status(500).json({ message: "Failed to generate video" });
    }
  });

  app.get("/api/video/status/:videoId", async (req, res) => {
    try {
      const { videoId } = req.params;
      const status = await videoService.getVideoStatus(videoId);
      res.json(status);
    } catch (error) {
      console.error("Video status error:", error);
      res.status(500).json({ message: "Failed to get video status" });
    }
  });

  // Enterprise automation endpoints
  app.post("/api/enterprise/workflow", async (req, res) => {
    try {
      const workflow = req.body;
      await enterpriseService.createAutomationWorkflow(workflow);
      res.json({ message: "Workflow created successfully" });
    } catch (error) {
      console.error("Workflow creation error:", error);
      res.status(500).json({ message: "Failed to create workflow" });
    }
  });

  app.post("/api/enterprise/workflow/:workflowId/execute", async (req, res) => {
    try {
      const { workflowId } = req.params;
      const triggerData = req.body;
      await enterpriseService.executeAutomationWorkflow(workflowId, triggerData);
      res.json({ message: "Workflow executed successfully" });
    } catch (error) {
      console.error("Workflow execution error:", error);
      res.status(500).json({ message: "Failed to execute workflow" });
    }
  });

  app.get("/api/enterprise/workflows", async (req, res) => {
    try {
      const workflows = enterpriseService.getActiveWorkflows();
      res.json(workflows);
    } catch (error) {
      console.error("Get workflows error:", error);
      res.status(500).json({ message: "Failed to fetch workflows" });
    }
  });

  return httpServer;
}

async function handleWebSocketMessage(ws: WebSocket, message: WebSocketMessage) {
  const clientInfo = connectedClients.get(ws);
  if (!clientInfo) return;

  switch (message.type) {
    case "collaboration_join":
      clientInfo.roomId = message.data.roomId;
      clientInfo.userId = message.data.userId;
      broadcastToRoom(message.data.roomId, {
        type: "collaboration_join",
        data: { userId: message.data.userId, username: message.data.username }
      }, ws);
      break;

    case "collaboration_leave":
      broadcastToRoom(clientInfo.roomId!, {
        type: "collaboration_leave",
        data: { userId: clientInfo.userId }
      }, ws);
      clientInfo.roomId = undefined;
      break;

    case "collaboration_update":
      if (clientInfo.roomId) {
        broadcastToRoom(clientInfo.roomId, message, ws);
      }
      break;
  }
}

function broadcastToRoom(roomId: string, message: WebSocketMessage, exclude?: WebSocket) {
  connectedClients.forEach((clientInfo, client) => {
    if (client !== exclude && 
        clientInfo.roomId === roomId && 
        client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
}
