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
import { videoService } from "./services/videoService";
import { uiGenerationService } from "./services/ui-generation";
import { selfTrainingService } from "./services/self-training";
import { fileInterpreterService } from "./services/file-interpreter";
import { architectureEngine } from "./services/architectureSimulator";
import { insertSearchQuerySchema, type WebSocketMessage } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import express from "express";


const connectedClients = new Map<WebSocket, { userId?: number; roomId?: string }>();

// Configure multer for file uploads
const uploadStorage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "uploads");
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: uploadStorage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: (req, file, cb) => {
    // Accept all file types for universal interpretation
    cb(null, true);
  }
});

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
        searchSources = 10,
        previousContext,
        agentRole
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

      let searchResult;
      try {
        searchResult = await webSearchService.search(query, searchSources);
      } catch (error) {
        console.error("Web search error:", error);
        // Provide empty search results if web search fails
        searchResult = {
          sources: [],
          totalResults: 0,
          searchTime: 0
        };
      }

      // Check if this is a conversational query
      const conversationalPatterns = [
        /^(hi|hello|hey|howdy|greetings?)(\s|$)/i,
        /^how\s+(are|r)\s+(you|u)(\s|$)/i,
        /^what'?s\s+up(\s|$)/i,
        /^good\s+(morning|afternoon|evening|night)(\s|$)/i,
        /^(thank\s*you|thanks)(\s|$)/i,
        /^(bye|goodbye|see\s*ya|later)(\s|$)/i,
        /^who\s+(are|r)\s+(you|u)(\s|$)/i,
        /^what\s+(is|are)\s+your\s+name(\s|$)/i
      ];
      
      const isConversational = conversationalPatterns.some(pattern => pattern.test(query.trim()));

      // Step 2: AI Processing with thinking
      broadcastToRoom(sessionId || searchQuery.id.toString(), {
        type: "search_progress",
        data: { step: "analyzing", message: "AI is analyzing sources and generating comprehensive response..." }
      });

      // Prepare system prompt based on mode
      let systemPrompt = '';
      if (isConversational) {
        systemPrompt = 'You are QuantaFONS AI, a friendly and helpful AI assistant. Respond naturally to greetings and conversational queries. Be warm, helpful, and briefly mention your capabilities when appropriate.';
      } else if (mode === 'eli5') {
        systemPrompt = 'You are a friendly teacher explaining complex topics to a 5-year-old. Use simple language, analogies, and examples. Make it fun and easy to understand. Mode: ELI5';
      } else if (mode === 'summary') {
        systemPrompt = 'You are a concise analyst. Provide brief, focused summaries with key points only. No fluff, just essential information. Mode: Summary';
      } else if (mode === 'normal' || !mode) {
        systemPrompt = 'You are a helpful AI assistant. Provide clear, balanced responses that are informative but not overly technical. Be conversational and helpful.';
      } else {
        systemPrompt = 'You are an expert researcher. Provide comprehensive, academic-level analysis with detailed methodology, multiple perspectives, and thorough documentation. Mode: Research';
      }
      
      // Add thinking instructions if enabled
      if (thinkingEnabled && !isConversational) {
        systemPrompt += '\n\nIMPORTANT: Before answering, think step-by-step about the query. Show your reasoning process clearly. Start with "Let me think about this..." and walk through your analysis before providing the final answer.';
      }
      
      const contextMessage = previousContext ? `\n\nPrevious Context:\n${previousContext}\n\nCurrent Query: ${query}` : query;
      
      // For conversational queries, don't include search results
      const promptMessage = isConversational 
        ? contextMessage
        : `${contextMessage}\n\nSearch Results:\n${searchResult.sources.map((s, i) => `${i+1}. ${s.title} (${s.domain}): ${s.description}`).join('\n')}`;
      
      let aiResponse;
      let actualModel = aiModel;
      
      // Use role-based agent system if agentRole is specified
      if (agentRole && agentRole !== 'none') {
        const agentResult = await roleBasedAgentSystem.executeWithRole(
          agentRole,
          query,
          previousContext,
          !isConversational // Include web search unless it's conversational
        );
        
        aiResponse = {
          content: agentResult.response,
          tokenUsage: agentResult.tokenUsage,
          cost: agentResult.cost
        };
        actualModel = agentResult.model;
        
        // Update search result sources if agent provided them
        if (agentResult.sources) {
          searchResult.sources = agentResult.sources;
        }
      } else {
        // Use regular multi-LLM orchestrator
        aiResponse = await multiLLMOrchestrator.generateResponse(
          aiModel,
          promptMessage,
          systemPrompt
        );
      }

      // Update search query with results
      await storage.updateSearchQuery(searchQuery.id, {
        response: aiResponse.content,
        sources: searchResult.sources,
      });

      // Send to Architecture Engine for self-training
      try {
        await architectureEngine.recordInteraction({
          query: query,
          response: aiResponse.content,
          model: actualModel,
          mode: mode,
          sources: searchResult.sources.length,
          timestamp: new Date()
        });
      } catch (error) {
        console.error("Failed to record interaction for training:", error);
      }

      // Format response for frontend
      const formattedResponse = {
        content: aiResponse.content,
        model: actualModel,
        sources: searchResult.sources,
        reasoning: [`Used ${actualModel} for ${mode} analysis`, `Analyzed ${searchResult.sources.length} sources`, `Generated response in ${aiResponse.tokenUsage} tokens`],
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

  // Test Gemini endpoint (no database required)
  app.post("/api/test-gemini", async (req, res) => {
    try {
      const { query = "Hello, how are you?" } = req.body;
      
      console.log("Testing Gemini API with query:", query);
      
      const response = await multiLLMOrchestrator.generateResponse(
        "gemini-2.5-pro",
        query,
        "You are a helpful AI assistant.",
        500
      );
      
      res.json({
        success: true,
        model: "gemini-2.5-pro",
        query: query,
        response: response.content,
        tokenUsage: response.tokenUsage,
        message: "Gemini API is working successfully!"
      });
    } catch (error: any) {
      console.error("Gemini test error:", error);
      res.status(500).json({ 
        success: false,
        error: error.message,
        message: "Gemini API test failed"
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
      res.status(500).json({ message: error instanceof Error ? error.message : "Internal server error" });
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
      res.status(500).json({ message: error instanceof Error ? error.message : "Internal server error" });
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
      res.status(500).json({ message: error instanceof Error ? error.message : "Internal server error" });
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

  // Intent prediction endpoint (simplified implementation)
  app.post("/api/intent/analyze", async (req, res) => {
    try {
      const { query } = req.body;
      
      // Basic intent analysis without external service
      const intentAnalysis = {
        primaryIntent: "research",
        confidence: 0.8,
        suggestedMode: query.length > 50 ? "research" : "summary",
        complexity: "intermediate"
      };
      
      res.json({ intentAnalysis, searchPrediction: { nextLikelyQueries: [] } });
    } catch (error) {
      console.error("Intent analysis error:", error);
      res.status(500).json({ message: "Failed to analyze intent" });
    }
  });

  // AR/VR Interface endpoints (placeholder implementations)
  app.post("/api/arvr/session", async (req, res) => {
    try {
      const { sessionId, deviceType } = req.body;
      const session = {
        sessionId,
        deviceType,
        status: "active",
        message: "AR/VR functionality requires additional setup"
      };
      res.json(session);
    } catch (error) {
      console.error("AR/VR session error:", error);
      res.status(500).json({ message: "Failed to create AR/VR session" });
    }
  });

  // Enhanced Image generation endpoint
  app.post("/api/image/generate", async (req, res) => {
    try {
      const { prompt, context, type = "concept", style = "modern" } = req.body;
      
      if (!prompt && !context) {
        return res.status(400).json({ message: "Prompt or context is required" });
      }

      const result = context 
        ? await imageGenerationService.generateFromContext(context, type)
        : await imageGenerationService.generateImage({ prompt, style });

      res.json(result);
    } catch (error) {
      console.error("Image generation error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to generate image" });
    }
  });

  // Advanced Video generation endpoint
  app.post("/api/video/generate", async (req, res) => {
    try {
      const { prompt, duration = 5, style = "realistic", resolution = "1080p", fps = 30 } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      const result = await videoService.generateVideo({
        prompt,
        duration,
        style,
        resolution,
        fps
      });

      res.json(result);
    } catch (error) {
      console.error("Video generation error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to generate video" });
    }
  });
  
  // Video analysis endpoint
  app.post("/api/video/analyze", async (req, res) => {
    try {
      const { videoPath } = req.body;
      
      if (!videoPath) {
        return res.status(400).json({ message: "Video path is required" });
      }

      const analysis = await videoService.analyzeVideo(videoPath);
      res.json(analysis);
    } catch (error) {
      console.error("Video analysis error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to analyze video" });
    }
  });

  // UI generation endpoint
  app.post("/api/ui/generate", async (req, res) => {
    try {
      const { description, type = "component", framework = "react", style = "modern", includeLogic = true } = req.body;
      
      if (!description) {
        return res.status(400).json({ message: "Description is required" });
      }

      const result = await uiGenerationService.generateUI({
        description,
        type,
        framework,
        style,
        includeLogic
      });

      res.json(result);
    } catch (error) {
      console.error("UI generation error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to generate UI" });
    }
  });
  
  // Convert design to code endpoint
  app.post("/api/ui/design-to-code", async (req, res) => {
    try {
      const { imageUrl, framework = "react" } = req.body;
      
      if (!imageUrl) {
        return res.status(400).json({ message: "Image URL is required" });
      }

      const result = await uiGenerationService.convertDesignToCode(imageUrl, framework);
      res.json(result);
    } catch (error) {
      console.error("Design to code error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to convert design" });
    }
  });

  // QF Architecture Engine endpoints
  app.post("/api/qf-architecture/feedback", async (req, res) => {
    try {
      const { queryId, feedback, rating, query, response } = req.body;
      
      // Log feedback for the architecture engine
      console.log(`QF Architecture Engine: Received feedback for query ${queryId} - Rating: ${rating}`);
      
      // Record the feedback in the architecture engine
      if (query && response) {
        await architectureEngine.recordInteraction({
          query: query,
          response: response + `\n[Feedback: ${feedback || 'No comment'}, Rating: ${rating || 'Not rated'}]`,
          model: 'user-feedback',
          mode: 'feedback',
          sources: 0,
          timestamp: new Date()
        });
      }
      
      res.json({ 
        status: "success", 
        message: "Feedback recorded and AI is learning from it",
        details: "Your feedback helps improve future responses"
      });
    } catch (error) {
      console.error("Architecture feedback error:", error);
      res.status(500).json({ message: "Failed to record feedback" });
    }
  });

  app.get("/api/qf-architecture/status", async (req, res) => {
    try {
      const status = architectureEngine.getStatus();
      res.json({
        ...status,
        message: "QF Architecture Engine is actively learning from every interaction",
        description: "The AI is continuously training itself by analyzing patterns in queries, responses, and user preferences"
      });
    } catch (error) {
      console.error("Architecture status error:", error);
      res.status(500).json({ message: "Failed to get architecture status" });
    }
  });

  app.post("/api/qf-architecture/train", async (req, res) => {
    try {
      // Trigger manual training cycle
      console.log("QF Architecture Engine: Manual training triggered");
      
      // Execute training immediately
      architectureEngine['executeTrainingCycle']();
      
      const status = architectureEngine.getStatus();
      
      res.json({ 
        status: "success", 
        message: "Training cycle completed successfully",
        insights: status.lastInsights,
        totalInteractions: status.totalInteractions,
        nextAutoTraining: "in 30 seconds"
      });
    } catch (error) {
      console.error("Architecture training error:", error);
      res.status(500).json({ message: "Failed to trigger training" });
    }
  });

  // File upload and interpretation endpoint
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const analysis = await fileInterpreterService.interpretFile(
        req.file.path,
        req.file.mimetype
      );

      res.json(analysis);
    } catch (error) {
      console.error("File interpretation error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to interpret file" });
    }
  });
  
  // Compare multiple files endpoint
  app.post("/api/files/compare", upload.array("files", 5), async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length < 2) {
        return res.status(400).json({ message: "At least 2 files are required for comparison" });
      }

      const filePaths = req.files.map(f => f.path);
      const comparison = await fileInterpreterService.compareFiles(filePaths);

      res.json(comparison);
    } catch (error) {
      console.error("File comparison error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to compare files" });
    }
  });

  // System insights from self-training
  app.get("/api/system/insights", async (req, res) => {
    try {
      const insights = await selfTrainingService.getSystemInsights();
      res.json(insights);
    } catch (error) {
      console.error("System insights error:", error);
      res.status(500).json({ message: "Failed to get system insights" });
    }
  });
  
  // Personalized recommendations
  app.get("/api/personalize/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const personalization = await selfTrainingService.personalizeForUser(userId);
      res.json(personalization);
    } catch (error) {
      console.error("Personalization error:", error);
      res.status(500).json({ message: "Failed to get personalization" });
    }
  });

  // Static file serving for generated content
  app.use("/api/videos", express.static(path.join(process.cwd(), "generated-videos")));
  app.use("/api/images", express.static(path.join(process.cwd(), "generated-images")));
  app.use("/api/ui", express.static(path.join(process.cwd(), "generated-ui")));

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
