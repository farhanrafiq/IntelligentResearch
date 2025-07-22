import OpenAI from "openai";
import fs from "fs/promises";
import path from "path";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface UIGenerationOptions {
  description: string;
  type: "component" | "page" | "app" | "mockup";
  framework?: "react" | "vue" | "angular" | "html";
  style?: "minimal" | "modern" | "corporate" | "playful" | "dark";
  includeLogic?: boolean;
}

interface GeneratedUI {
  code: string;
  preview?: string;
  assets?: string[];
  framework: string;
  type: string;
  metadata: any;
}

class UIGenerationService {
  private outputDir = path.join(process.cwd(), "generated-ui");

  constructor() {
    this.ensureOutputDirectory();
  }

  private async ensureOutputDirectory() {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.error("Failed to create UI output directory:", error);
    }
  }

  async generateUI(options: UIGenerationOptions): Promise<GeneratedUI> {
    const {
      description,
      type = "component",
      framework = "react",
      style = "modern",
      includeLogic = true
    } = options;

    try {
      // Generate UI code using GPT-4
      const uiCode = await this.generateUICode(description, type, framework, style, includeLogic);
      
      // Generate preview image if needed
      const preview = await this.generateUIPreview(description, style);
      
      // Generate any required assets (icons, images)
      const assets = await this.generateUIAssets(description, style);

      // Save generated UI
      const savedPath = await this.saveGeneratedUI(uiCode, framework, type);

      return {
        code: uiCode,
        preview,
        assets,
        framework,
        type,
        metadata: {
          description,
          style,
          timestamp: new Date().toISOString(),
          path: savedPath
        }
      };
    } catch (error: any) {
      if (error?.code === 'insufficient_quota' || error?.message?.includes('quota')) {
        // Return a helpful template when quota is exceeded
        const basicTemplate = this.getBasicTemplate(description, type, framework, style);
        return {
          code: basicTemplate,
          preview: undefined,
          assets: [],
          framework,
          type,
          metadata: {
            description,
            style,
            timestamp: new Date().toISOString(),
            path: null,
            note: "Generated with limited API access"
          }
        };
      }
      throw new Error(`UI generation failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async generateUICode(
    description: string, 
    type: string, 
    framework: string, 
    style: string,
    includeLogic: boolean
  ): Promise<string> {
    const frameworkInstructions: Record<string, string> = {
      react: "Generate React component with TypeScript, using functional components and hooks. Include proper types and interfaces.",
      vue: "Generate Vue 3 component with Composition API and TypeScript.",
      angular: "Generate Angular component with TypeScript and proper decorators.",
      html: "Generate semantic HTML5 with embedded CSS and vanilla JavaScript."
    };

    const styleInstructions: Record<string, string> = {
      minimal: "Use clean, minimalist design with lots of whitespace, subtle shadows, and a monochromatic color scheme.",
      modern: "Use modern design with gradients, glass morphism effects, and contemporary color schemes.",
      corporate: "Use professional corporate design with clean lines, business-appropriate colors, and formal typography.",
      playful: "Use fun, colorful design with rounded corners, playful animations, and vibrant colors.",
      dark: "Use dark mode design with dark backgrounds, neon accents, and high contrast elements."
    };

    const prompt = `
Generate a ${type} with the following requirements:
Description: ${description}
Framework: ${framework}
Style: ${style}

${frameworkInstructions[framework] || frameworkInstructions.html}
${styleInstructions[style] || styleInstructions.modern}

${includeLogic ? "Include all necessary event handlers, state management, and business logic." : "Focus on UI structure and styling only."}

Requirements:
1. The code should be production-ready and follow best practices
2. Include responsive design for mobile and desktop
3. Add accessibility features (ARIA labels, semantic HTML)
4. Include hover states and transitions
5. Use CSS-in-JS or styled-components for React, scoped styles for Vue/Angular
6. Add loading states and error handling where appropriate
7. Include TypeScript types for all props and state

Return only the code without markdown code blocks or explanations.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert UI/UX developer who creates beautiful, functional, and accessible user interfaces."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });

    return response.choices[0].message.content || "";
  }

  private async generateUIPreview(description: string, style: string): Promise<string> {
    try {
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: `Modern ${style} UI design mockup for: ${description}. High quality, professional web design, clean interface, ${style} style`,
        n: 1,
        size: "1792x1024",
        quality: "hd"
      });

      return response.data?.[0]?.url || "";
    } catch (error) {
      console.error("Preview generation error:", error);
      return "";
    }
  }

  private async generateUIAssets(description: string, style: string): Promise<string[]> {
    const assets: string[] = [];

    try {
      // Generate icon
      const iconResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: `Simple icon for: ${description}. Minimalist, ${style} style, suitable for web UI`,
        n: 1,
        size: "1024x1024",
        quality: "standard"
      });

      if (iconResponse.data?.[0]?.url) {
        assets.push(iconResponse.data[0].url);
      }

      // Generate background pattern if needed
      if (style === "modern" || style === "playful") {
        const patternResponse = await openai.images.generate({
          model: "dall-e-3",
          prompt: `Abstract geometric pattern background, ${style} style, subtle and suitable for web UI backgrounds`,
          n: 1,
          size: "1024x1024",
          quality: "standard"
        });

        if (patternResponse.data?.[0]?.url) {
          assets.push(patternResponse.data[0].url);
        }
      }

      return assets;
    } catch (error) {
      console.error("Asset generation error:", error);
      return [];
    }
  }

  private async saveGeneratedUI(code: string, framework: string, type: string): Promise<string> {
    const extensions: Record<string, string> = {
      react: "tsx",
      vue: "vue",
      angular: "ts",
      html: "html"
    };

    const filename = `${type}_${Date.now()}.${extensions[framework] || "html"}`;
    const filepath = path.join(this.outputDir, filename);

    await fs.writeFile(filepath, code, "utf-8");
    return filepath;
  }

  async generateFromContext(context: string, requirements?: any): Promise<GeneratedUI> {
    // Analyze context to determine best UI approach
    const analysisPrompt = `
Analyze this context and determine the best UI approach:
Context: ${context}
${requirements ? `Additional Requirements: ${JSON.stringify(requirements)}` : ""}

Determine:
1. What type of UI would be most appropriate (component, page, app, mockup)
2. What style would work best
3. What key features should be included

Respond in JSON format: { "type": "", "style": "", "description": "", "features": [] }
`;

    const analysisResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: analysisPrompt
        }
      ],
      response_format: { type: "json_object" }
    });

    const analysis = JSON.parse(analysisResponse.choices[0].message.content || "{}");

    return this.generateUI({
      description: analysis.description || context,
      type: analysis.type || "component",
      style: analysis.style || "modern",
      framework: requirements?.framework || "react",
      includeLogic: true
    });
  }

  async convertDesignToCode(imageUrl: string, framework: string = "react"): Promise<GeneratedUI> {
    // Analyze design image and convert to code
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert at converting UI designs to ${framework} code. Create pixel-perfect implementations with proper styling and structure.`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Convert this UI design to ${framework} code. Include all styling, layout, and interactive elements visible in the design.`
            },
            {
              type: "image_url",
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      max_tokens: 4000
    });

    const code = response.choices[0].message.content || "";

    return {
      code,
      preview: imageUrl,
      assets: [],
      framework,
      type: "component",
      metadata: {
        source: "design-to-code",
        originalDesign: imageUrl,
        timestamp: new Date().toISOString()
      }
    };
  }

  private getBasicTemplate(description: string, type: string, framework: string, style: string): string {
    if (framework === "react") {
      return `import React from 'react';

const Generated${type.charAt(0).toUpperCase() + type.slice(1)} = () => {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">${description}</h1>
      <div className="space-y-4">
        <p className="text-gray-600">
          This ${type} was generated with limited API access.
          Customize it according to your needs.
        </p>
        ${type === 'form' ? `
        <form className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input type="text" className="w-full px-3 py-2 border rounded-md" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" className="w-full px-3 py-2 border rounded-md" />
          </div>
          <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-md">
            Submit
          </button>
        </form>` : ''}
        ${type === 'dashboard' ? `
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="font-semibold">Total Users</h3>
            <p className="text-2xl">1,234</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="font-semibold">Revenue</h3>
            <p className="text-2xl">$12,345</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow">
            <h3 className="font-semibold">Growth</h3>
            <p className="text-2xl">+23%</p>
          </div>
        </div>` : ''}
      </div>
    </div>
  );
};

export default Generated${type.charAt(0).toUpperCase() + type.slice(1)};`;
    }
    
    return `<!-- ${framework} ${type} template for: ${description} -->
<div class="${style}-style">
  <h1>${description}</h1>
  <p>Template generated with limited API access</p>
</div>`;
  }
}

export const uiGenerationService = new UIGenerationService();