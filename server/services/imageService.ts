import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || "default_key" 
});

export class ImageService {
  async generateImage(options: {
    prompt: string;
    style?: string;
    size?: "1024x1024" | "1792x1024" | "1024x1792";
    quality?: "standard" | "hd";
  }): Promise<{ url: string; revisedPrompt?: string }> {
    try {
      const { prompt, style = "realistic", size = "1024x1024", quality = "hd" } = options;
      const enhancedPrompt = this.enhancePrompt(prompt, style);
      
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt,
        n: 1,
        size: size,
        quality: quality,
        style: style === "artistic" || style === "futuristic" || style === "abstract" ? "vivid" : "natural"
      });

      if (!response.data || response.data.length === 0) {
        throw new Error("No image data received from OpenAI");
      }
      
      return {
        url: response.data[0].url || "",
        revisedPrompt: response.data[0].revised_prompt
      };
    } catch (error: any) {
      console.error("Image generation failed:", error);
      
      if (error?.code === 'insufficient_quota' || error?.message?.includes('quota')) {
        // Return a placeholder when quota is exceeded
        return {
          url: "/api/placeholder-image",
          revisedPrompt: "Image generation temporarily unavailable due to API quota limits"
        };
      }
      
      throw new Error("Failed to generate image");
    }
  }

  async generateSearchVisualization(query: string, searchResults: any[]): Promise<{ url: string }> {
    const visualizationPrompt = `Create a data visualization infographic for the search query: "${query}". 
    Show key insights from ${searchResults.length} search results in a modern, clean design with charts, 
    icons, and visual elements. Use a futuristic color scheme with cyan and purple accents.`;
    
    return await this.generateImage({ prompt: visualizationPrompt, style: "infographic" });
  }

  async generateConceptDiagram(concept: string, complexity: string = "intermediate"): Promise<{ url: string }> {
    const diagramPrompt = `Create a detailed concept diagram explaining "${concept}". 
    Make it ${complexity} level with clear visual connections, labels, and explanatory elements. 
    Use a modern, educational design with clean lines and professional styling.`;
    
    return await this.generateImage({ prompt: diagramPrompt, style: "diagram" });
  }

  async generateTimelineVisualization(events: string[], title: string): Promise<{ url: string }> {
    const timelinePrompt = `Create a horizontal timeline visualization titled "${title}" showing these events: 
    ${events.join(", ")}. Use modern design with clear progression, dates, and visual milestones. 
    Professional color scheme with good contrast.`;
    
    return await this.generateImage({ prompt: timelinePrompt, style: "timeline" });
  }

  async analyzeImage(imageBase64: string): Promise<{ description: string; insights: string[]; tags: string[] }> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this image and provide a detailed description, key insights, and relevant tags. Respond in JSON format: {\"description\": \"...\", \"insights\": [...], \"tags\": [...]}"
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                  detail: "high"
                }
              }
            ]
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1000
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        description: result.description || "No description available",
        insights: result.insights || [],
        tags: result.tags || []
      };
    } catch (error) {
      console.error("Image analysis failed:", error);
      throw new Error("Failed to analyze image");
    }
  }

  async generateSearchResultsCollage(searchResults: any[], query: string): Promise<{ url: string }> {
    const collagePrompt = `Create a visual collage representing search results for "${query}". 
    Include ${searchResults.length} distinct visual elements representing different sources and topics. 
    Modern, clean layout with typography and icons. Professional design suitable for presentations.`;
    
    return await this.generateImage({ prompt: collagePrompt, style: "collage" });
  }

  private enhancePrompt(prompt: string, style: string): string {
    const styleModifiers = {
      realistic: "photorealistic, high detail, professional photography",
      artistic: "artistic, creative, stylized, vibrant colors",
      technical: "technical diagram, clean lines, professional, detailed",
      infographic: "infographic style, data visualization, modern design, clean typography",
      diagram: "educational diagram, clear labels, professional illustration",
      timeline: "timeline visualization, chronological, professional design",
      collage: "visual collage, organized layout, modern design",
      futuristic: "futuristic design, neon colors, cyberpunk aesthetic, holographic elements",
      minimalist: "minimalist design, clean lines, simple colors, elegant composition",
      modern: "modern design, contemporary style, sleek appearance, professional quality",
      abstract: "abstract art, creative interpretation, unique perspective, artistic vision"
    };

    const modifier = styleModifiers[style as keyof typeof styleModifiers] || styleModifiers.realistic;
    return `${prompt}, ${modifier}, high quality, 4k resolution`;
  }

  async generateVideoThumbnail(videoTitle: string, description: string): Promise<{ url: string }> {
    const thumbnailPrompt = `Create an eye-catching video thumbnail for "${videoTitle}". 
    Based on: ${description}. Bold text overlay, engaging visuals, YouTube-style thumbnail design. 
    Bright colors, high contrast, professional design.`;
    
    return await this.generateImage({ prompt: thumbnailPrompt, style: "artistic" });
  }

  async createSearchMindMap(centralTopic: string, relatedTopics: string[]): Promise<{ url: string }> {
    const mindMapPrompt = `Create a mind map with "${centralTopic}" at the center, connected to these related topics: 
    ${relatedTopics.join(", ")}. Modern design with clean connections, varied colors for different branches, 
    professional layout suitable for presentations.`;
    
    return await this.generateImage({ prompt: mindMapPrompt, style: "diagram" });
  }
}

export const imageService = new ImageService();