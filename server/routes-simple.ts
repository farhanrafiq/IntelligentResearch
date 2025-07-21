import type { Express } from "express";
import { createServer, type Server } from "http";
import { multiLLMOrchestrator } from "./services/multi-llm-orchestrator";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Simple Ask endpoint - direct AI response
  app.post("/api/ask", async (req, res) => {
    try {
      console.log("Ask endpoint hit with body:", req.body);
      
      const { question, query } = req.body;
      const userQuery = question || query;
      
      if (!userQuery || typeof userQuery !== "string") {
        console.log("Invalid query received:", userQuery);
        return res.status(400).json({ message: "Question is required" });
      }

      console.log("Processing query:", userQuery);

      // Direct OpenAI call
      const aiResponse = await multiLLMOrchestrator.generateResponse(
        "gpt-4o",
        userQuery,
        "You are a helpful AI assistant. Provide clear, accurate, and helpful responses to user questions."
      );

      console.log("AI response generated:", aiResponse.content.substring(0, 100) + "...");

      const response = {
        answer: aiResponse.content,
        model: "gpt-4o",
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

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  return httpServer;
}