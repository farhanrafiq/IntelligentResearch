import { GoogleGenAI } from "@google/genai";

async function debugGeminiResponse() {
  console.log("Debugging Gemini response structure...");
  
  const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  
  try {
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-pro",
      contents: "Say hello in one word"
    });
    
    console.log("\n=== Full Response Object ===");
    console.log(JSON.stringify(response, null, 2));
    
    console.log("\n=== Response Properties ===");
    console.log("response.text:", response.text);
    console.log("response.candidates:", response.candidates);
    
    if (response.candidates && response.candidates[0]) {
      console.log("\n=== First Candidate ===");
      console.log(JSON.stringify(response.candidates[0], null, 2));
    }
    
  } catch (error: any) {
    console.error("Error:", error.message);
  }
}

debugGeminiResponse();