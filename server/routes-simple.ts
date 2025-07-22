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

      // Try OpenAI first, fall back to demo mode if quota exceeded
      let response;
      
      try {
        const aiResponse = await multiLLMOrchestrator.generateResponse(
          "gpt-4o",
          userQuery,
          "You are a helpful AI assistant. Provide clear, accurate, and helpful responses to user questions."
        );

        console.log("AI response generated:", aiResponse.content.substring(0, 100) + "...");

        response = {
          answer: aiResponse.content,
          model: "gpt-4o",
          usage: aiResponse.tokenUsage
        };
      } catch (error: any) {
        if (error.message && error.message.includes('quota exceeded')) {
          console.log("OpenAI quota exceeded, using demo mode");
          // Demo mode response
          response = {
            answer: `Demo Mode: I received your question "${userQuery}" and would normally process it with GPT-4o. However, the OpenAI API quota has been exceeded. To get real AI responses, please ensure your OpenAI account has sufficient credits and billing is properly configured.\n\nFor testing purposes, here's what the system would do:\n1. Send your question to OpenAI's GPT-4o model\n2. Process the response with advanced AI capabilities\n3. Return a comprehensive, helpful answer\n\nThe QuantaFONS AI system is fully functional - it just needs proper API credits to provide real responses.`,
            model: "demo-mode",
            usage: 0,
            demo: true
          };
        } else {
          throw error;
        }
      }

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