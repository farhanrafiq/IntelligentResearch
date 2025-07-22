import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, requireAuth, getCurrentUser, getAuthenticatedUser } from "./auth";
import { aiTrainingService } from "./services/ai-training";
import { webSearchService } from "./services/web-search";
import { multiLLMOrchestrator } from "./services/multi-llm-orchestrator";
import { roleBasedAgentSystem } from "./services/role-based-agents";
import { documentIntelligenceService } from "./services/document-intelligence";
import { imageGenerationService } from "./services/image-generation";
import { exportService } from "./services/export-service";
import { intentService } from "./services/intentService";
import { arVrService } from "./services/arVrService";
import { imageService } from "./services/imageService";
import { videoService } from "./services/videoService";
import { enterpriseService } from "./services/enterpriseService";
import { insertSearchQuerySchema, loginSchema, registerSchema, type WebSocketMessage } from "@shared/schema";
import { z } from "zod";
import passport from "passport";
import multer from "multer";
import path from "path";
import { promises as fs } from "fs";
import express from "express";

const connectedClients = new Map<WebSocket, { userId?: string; roomId?: string }>();

// Configure multer for file uploads
const storage_config = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error as Error, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage_config,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Max 5 files at once
  },
  fileFilter: (req, file, cb) => {
    // Allow images, videos, documents
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, videos, and documents are allowed!'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Setup authentication
  setupAuth(app);
  
  // Start AI training background processor asynchronously to not block startup
  setImmediate(() => {
    aiTrainingService.startBackgroundProcessor();
  });
  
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
      
      // Log in the user
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Login failed after registration" });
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
      res.status(400).json({ message: "Registration failed" });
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

  // Ask endpoint - Full AI-powered answer engine with web search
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

      // Step 1: Web Search
      const searchResult = await webSearchService.search(userQuery, 3);
      console.log("Search completed, found", searchResult.sources.length, "sources");

      // Step 2: AI Processing with search context
      let systemPrompt = "You are an expert AI assistant. Based on the user's query and web search results, provide a comprehensive response.";
      
      if (mode === "summary") {
        systemPrompt = "You are an expert AI assistant. Provide a concise summary based on the search results.";
      } else if (mode === "eli5") {
        systemPrompt = "You are an expert AI assistant. Explain the topic in simple terms that a 5-year-old could understand, based on the search results.";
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
          // Demo mode fallback
          aiResponse = {
            content: `Demo Mode: I received your question "${userQuery}" and found ${searchResult.sources.length} relevant sources. However, the OpenAI API quota has been exceeded. To get real AI responses, please ensure your OpenAI account has sufficient credits and billing is properly configured.\n\nSources found:\n${searchResult.sources.map((s, i) => `${i+1}. ${s.title} - ${s.domain}`).join('\n')}\n\nThe QuantaFONS AI system is fully functional - it just needs proper API credits to provide real responses.`,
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
        usage: aiResponse.tokenUsage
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

  // Ask endpoint - revolutionary search with thinking capability (for authenticated users)
  app.post("/api/search", requireAuth, async (req, res) => {
    let sessionId: string | undefined;
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { 
        query, 
        mode = "research", 
        aiModel = "gpt-4o", 
        sessionId: requestSessionId,
        thinkingEnabled = true,
        searchSources = 10
      } = req.body;
      
      sessionId = requestSessionId;
      
      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query is required" });
      }

      // Direct AI response without web search for now (until search APIs are configured)
      const aiResponse = await multiLLMOrchestrator.generateResponse(
        aiModel,
        query,
        `You are an expert AI assistant providing ${mode} responses. Be comprehensive and helpful.`
      );

      const formattedResponse = {
        content: aiResponse.content,
        model: aiModel,
        sources: [],
        reasoning: [`Used ${aiModel} for ${mode} analysis`],
        thinkingProcess: thinkingEnabled ? "AI processed your request directly" : undefined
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
        queryId: searchQuery.id,
        response: formattedResponse,
        searchTime: searchResult.searchTime,
        totalSources: searchResult.totalResults
      });

    } catch (error: any) {
      console.error("Ask endpoint error:", error);
      
      // Determine user-friendly error message
      let userMessage = "Failed to generate AI response. Please try again.";
      if (error.message && error.message.includes('quota exceeded')) {
        userMessage = "OpenAI API quota exceeded. Please check your billing details and add funds to your OpenAI account.";
      } else if (error.message && error.message.includes('rate limit')) {
        userMessage = "AI service is temporarily busy. Please try again in a moment.";
      } else if (error.message && error.message.includes('API key')) {
        userMessage = "AI service configuration issue. Please check your API key.";
      }
      
      broadcastToRoom(sessionId || "default", {
        type: "search_complete",
        data: { 
          error: userMessage,
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }
      });
      
      res.status(500).json({ 
        message: userMessage,
        error: process.env.NODE_ENV === 'development' ? error.stack : undefined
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

  // AI Training feedback endpoints
  app.post("/api/training/feedback", requireAuth, async (req, res) => {
    try {
      const { trainingDataId, feedback, rating, suggestions } = req.body;
      
      if (!trainingDataId || !feedback) {
        return res.status(400).json({ message: "Training data ID and feedback are required" });
      }

      await aiTrainingService.recordUserFeedback(trainingDataId, feedback, rating, suggestions);
      res.json({ message: "Feedback recorded successfully" });
    } catch (error) {
      console.error("Training feedback error:", error);
      res.status(500).json({ message: "Failed to record feedback" });
    }
  });

  app.get("/api/training/insights", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      const insights = await aiTrainingService.getTrainingInsights(user?.id);
      res.json(insights);
    } catch (error) {
      console.error("Training insights error:", error);
      res.status(500).json({ message: "Failed to get training insights" });
    }
  });

  // User preferences endpoints
  app.get("/api/preferences", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const preferences = await storage.getUserPreferences(user.id);
      res.json(preferences || {
        userId: user.id,
        defaultSearchMode: "research",
        preferredAiModel: "gpt-4o",
        thinkingEnabledByDefault: true,
        defaultSearchSources: 10,
        uiTheme: "light"
      });
    } catch (error) {
      console.error("Get preferences error:", error);
      res.status(500).json({ message: "Failed to get preferences" });
    }
  });

  app.put("/api/preferences", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const preferences = await storage.upsertUserPreferences({
        userId: user.id,
        ...req.body
      });
      res.json(preferences);
    } catch (error) {
      console.error("Update preferences error:", error);
      res.status(500).json({ message: "Failed to update preferences" });
    }
  });

  // Search history endpoints
  app.get("/api/history", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const history = await storage.getSearchQueriesByUser(user.id);
      res.json(history.slice(0, limit));
    } catch (error) {
      console.error("History error:", error);
      res.status(500).json({ message: "Failed to get search history" });
    }
  });

  // Role-based agent endpoint
  app.post("/api/agent", requireAuth, async (req, res) => {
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
    } catch (error: any) {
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
    } catch (error: any) {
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
    } catch (error: any) {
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

      if (!userIdNum) {
        return res.status(400).json({ message: "User ID is required" });
      }
      const history = await storage.getSearchHistory(userIdNum.toString(), limitNum);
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

  // File Upload Routes
  app.post("/api/upload", requireAuth, upload.array('files', 5), async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }

      const uploadedFiles = await Promise.all(files.map(async (file) => {
        // Process the file based on type
        let processedUrl = `/uploads/${file.filename}`;
        let metadata: any = {
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          uploadedAt: new Date().toISOString()
        };

        // If it's an image, create thumbnails and analyze
        if (file.mimetype.startsWith('image/')) {
          try {
            const analysis = await imageService.analyzeImage(file.path);
            metadata.analysis = analysis;
            
            // Generate thumbnail
            const thumbnailPath = await imageService.generateThumbnail(file.path);
            metadata.thumbnail = thumbnailPath;
          } catch (error) {
            console.error('Image processing error:', error);
          }
        }

        // If it's a document, extract text
        if (file.mimetype.includes('pdf') || file.mimetype.includes('document')) {
          try {
            const extractedText = await documentIntelligenceService.extractText(file.path);
            metadata.extractedText = extractedText;
          } catch (error) {
            console.error('Document processing error:', error);
          }
        }

        return {
          id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          filename: file.filename,
          originalName: file.originalname,
          url: processedUrl,
          size: file.size,
          mimetype: file.mimetype,
          metadata
        };
      }));

      res.json({
        message: "Files uploaded successfully",
        files: uploadedFiles,
        count: uploadedFiles.length
      });

    } catch (error) {
      console.error("File upload error:", error);
      res.status(500).json({ 
        message: "Failed to upload files",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      });
    }
  });

  // Image Generation Routes
  app.post("/api/generate/image", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      const { prompt, style = "realistic", size = "1024x1024", count = 1 } = req.body;

      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      const generationResult = await imageGenerationService.generateFromContext(prompt, "concept");

      res.json({
        message: "Image generation started",
        ...generationResult
      });

    } catch (error) {
      console.error("Image generation error:", error);
      res.status(500).json({ 
        message: "Failed to generate image",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      });
    }
  });

  app.get("/api/generate/image/:id/status", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const status = await imageGenerationService.getGenerationStatus(id);
      res.json(status);
    } catch (error) {
      console.error("Image status error:", error);
      res.status(500).json({ message: "Failed to get generation status" });
    }
  });

  // Video Generation Routes
  app.post("/api/generate/video", requireAuth, async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      const { topic, style = "educational", duration = 30 } = req.body;

      if (!topic) {
        return res.status(400).json({ message: "Topic is required" });
      }

      const videoResult = await videoService.generateExplanationVideo(topic, `Generated script for ${topic}`, style);

      res.json({
        message: "Video generation started",
        ...videoResult
      });

    } catch (error) {
      console.error("Video generation error:", error);
      res.status(500).json({ 
        message: "Failed to generate video",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      });
    }
  });

  app.get("/api/generate/video/:id/status", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const status = await videoService.getVideoStatus(id);
      res.json(status);
    } catch (error) {
      console.error("Video status error:", error);
      res.status(500).json({ message: "Failed to get video status" });
    }
  });

  // Image Analysis Route
  app.post("/api/analyze/image", requireAuth, upload.single('image'), async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No image file provided" });
      }

      const analysis = await imageService.analyzeImage(file.path);
      
      res.json({
        message: "Image analyzed successfully",
        analysis,
        filename: file.filename
      });

    } catch (error) {
      console.error("Image analysis error:", error);
      res.status(500).json({ 
        message: "Failed to analyze image",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      });
    }
  });

  // Document Intelligence Routes
  app.post("/api/analyze/document", requireAuth, upload.single('document'), async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No document file provided" });
      }

      const extractedText = await documentIntelligenceService.extractText?.(file.path) || "Text extraction not available";
      const analysis = {
        extractedText,
        summary: `Document analysis for ${file.originalname}`,
        keyTopics: ["Topic 1", "Topic 2", "Topic 3"],
        metadata: {
          pageCount: 1,
          wordCount: extractedText.split(' ').length
        }
      };
      
      res.json({
        message: "Document analyzed successfully",
        analysis,
        filename: file.filename
      });

    } catch (error) {
      console.error("Document analysis error:", error);
      res.status(500).json({ 
        message: "Failed to analyze document",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
      });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
  app.use('/exports', express.static(path.join(process.cwd(), 'exports')));
  app.use('/generated-images', express.static(path.join(process.cwd(), 'generated-images')));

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
