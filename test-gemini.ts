import { GoogleGenAI } from "@google/genai";

async function testGeminiAPI() {
  console.log("Testing Gemini API...");
  
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY not found in environment");
    return;
  }
  
  const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  try {
    // Test basic text generation
    console.log("\n1. Testing basic text generation...");
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash", 
      contents: "Write a haiku about programming"
    });
    console.log("Response:", response.text);
    
    // Test with system prompt
    console.log("\n2. Testing with system instruction...");
    const response2 = await gemini.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: "You are a helpful assistant that explains things simply.",
        temperature: 0.7,
        maxOutputTokens: 100
      },
      contents: "What is artificial intelligence?"
    });
    console.log("Response:", response2.text);
    
    console.log("\n✅ Gemini API is working properly!");
    
  } catch (error: any) {
    console.error("❌ Gemini API test failed:", error.message);
    if (error.message.includes("API_KEY_INVALID")) {
      console.error("Your API key appears to be invalid. Please check it.");
    }
  }
}

testGeminiAPI();