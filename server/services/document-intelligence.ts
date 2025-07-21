import { multiLLMOrchestrator } from "./multi-llm-orchestrator";
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

export interface DocumentAnalysis {
  type: "pdf" | "docx" | "csv" | "json" | "text" | "zip";
  content: string;
  structure: any;
  summary: string;
  keyInsights: string[];
  suggestedTransforms: TransformOption[];
  extractedData?: any;
}

export interface TransformOption {
  id: string;
  name: string;
  description: string;
  outputFormat: string;
  estimatedTime: string;
}

export const AVAILABLE_TRANSFORMS: TransformOption[] = [
  {
    id: "research-to-thread",
    name: "Research Paper → Tweet Thread",
    description: "Convert academic research into engaging Twitter thread with key points",
    outputFormat: "JSON",
    estimatedTime: "30 seconds"
  },
  {
    id: "csv-to-analysis",
    name: "CSV → Graph + Analysis",
    description: "Generate charts and statistical analysis from CSV data",
    outputFormat: "HTML + Charts",
    estimatedTime: "45 seconds"
  },
  {
    id: "doc-to-summary",
    name: "Document → Executive Summary",
    description: "Create professional executive summary with key takeaways",
    outputFormat: "Markdown + PDF",
    estimatedTime: "30 seconds"
  },
  {
    id: "code-to-wireframe",
    name: "Code → UI Wireframe",
    description: "Analyze UI code and generate visual wireframe description",
    outputFormat: "SVG + Description",
    estimatedTime: "60 seconds"
  },
  {
    id: "data-to-report",
    name: "Data → Interactive Report",
    description: "Transform raw data into interactive business report",
    outputFormat: "HTML Dashboard",
    estimatedTime: "90 seconds"
  }
];

export class DocumentIntelligenceService {
  private uploadDir: string;

  constructor() {
    this.uploadDir = join(process.cwd(), "uploads");
    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async extractText(filePath: string): Promise<string> {
    try {
      const fileExtension = path.extname(filePath).toLowerCase();
      
      switch (fileExtension) {
        case '.pdf':
          return await this.extractPDFContent(filePath);
        case '.docx':
          return await this.extractDOCXContent(filePath);
        case '.txt':
          return readFileSync(filePath, 'utf-8');
        default:
          return `Text extraction not supported for ${fileExtension} files`;
      }
    } catch (error) {
      console.error('Text extraction error:', error);
      return `Failed to extract text from ${filePath}`;
    }
  }

  async analyzeDocument(filePath: string, fileName: string): Promise<DocumentAnalysis> {
    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    const fileType = this.determineFileType(fileExtension || "");

    let content: string;
    let extractedData: any = null;

    try {
      switch (fileType) {
        case "pdf":
          content = await this.extractPDFContent(filePath);
          break;
        case "docx":
          content = await this.extractDOCXContent(filePath);
          break;
        case "csv":
          const csvResult = await this.extractCSVContent(filePath);
          content = csvResult.content;
          extractedData = csvResult.data;
          break;
        case "json":
          const jsonResult = await this.extractJSONContent(filePath);
          content = jsonResult.content;
          extractedData = jsonResult.data;
          break;
        case "zip":
          content = await this.extractZIPContent(filePath);
          break;
        default:
          content = readFileSync(filePath, 'utf-8');
      }

      // Use AI to analyze the document
      const analysis = await this.performAIAnalysis(content, fileType, extractedData);

      return {
        type: fileType,
        content,
        structure: this.analyzeStructure(content, fileType),
        summary: analysis.summary,
        keyInsights: analysis.insights,
        suggestedTransforms: this.getSuggestedTransforms(fileType, content),
        extractedData
      };

    } catch (error) {
      console.error("Document analysis failed:", error);
      throw new Error(`Failed to analyze ${fileType} document: ${error.message}`);
    }
  }

  async transformDocument(
    analysis: DocumentAnalysis, 
    transformId: string
  ): Promise<{output: string, format: string, downloadUrl?: string}> {
    const transform = AVAILABLE_TRANSFORMS.find(t => t.id === transformId);
    if (!transform) {
      throw new Error(`Transform ${transformId} not found`);
    }

    const modelId = multiLLMOrchestrator.selectOptimalModel("writing", "gpt-4o");

    switch (transformId) {
      case "research-to-thread":
        return await this.researchToTwitterThread(analysis, modelId);
      case "csv-to-analysis":
        return await this.csvToAnalysis(analysis, modelId);
      case "doc-to-summary":
        return await this.docToSummary(analysis, modelId);
      case "code-to-wireframe":
        return await this.codeToWireframe(analysis, modelId);
      case "data-to-report":
        return await this.dataToReport(analysis, modelId);
      default:
        throw new Error(`Transform ${transformId} not implemented`);
    }
  }

  private determineFileType(extension: string): "pdf" | "docx" | "csv" | "json" | "text" | "zip" {
    switch (extension) {
      case "pdf": return "pdf";
      case "docx": case "doc": return "docx";
      case "csv": return "csv";
      case "json": return "json";
      case "zip": return "zip";
      default: return "text";
    }
  }

  private async extractPDFContent(filePath: string): Promise<string> {
    // Placeholder for PDF extraction - would use PyMuPDF or similar
    return "PDF content extraction not implemented yet - would use PyMuPDF or pdf-parse";
  }

  private async extractDOCXContent(filePath: string): Promise<string> {
    // Placeholder for DOCX extraction - would use mammoth or similar
    return "DOCX content extraction not implemented yet - would use mammoth.js";
  }

  private async extractCSVContent(filePath: string): Promise<{content: string, data: any[]}> {
    const csvContent = readFileSync(filePath, 'utf-8');
    const lines = csvContent.split('\n');
    const headers = lines[0].split(',');
    const data = lines.slice(1).map(line => {
      const values = line.split(',');
      const row: any = {};
      headers.forEach((header, index) => {
        row[header.trim()] = values[index]?.trim();
      });
      return row;
    });

    return {
      content: `CSV with ${headers.length} columns and ${data.length} rows:\nColumns: ${headers.join(', ')}\n\nSample data:\n${JSON.stringify(data.slice(0, 5), null, 2)}`,
      data
    };
  }

  private async extractJSONContent(filePath: string): Promise<{content: string, data: any}> {
    const jsonContent = readFileSync(filePath, 'utf-8');
    const data = JSON.parse(jsonContent);
    
    return {
      content: `JSON document with structure:\n${JSON.stringify(data, null, 2).substring(0, 1000)}...`,
      data
    };
  }

  private async extractZIPContent(filePath: string): Promise<string> {
    // Placeholder for ZIP extraction - would use yauzl or similar
    return "ZIP content extraction not implemented yet - would extract and analyze contained files";
  }

  private async performAIAnalysis(
    content: string, 
    fileType: string, 
    extractedData?: any
  ): Promise<{summary: string, insights: string[]}> {
    const prompt = `Analyze this ${fileType} document and provide:
1. A concise summary (2-3 sentences)
2. 5 key insights or takeaways
3. Notable patterns or trends if applicable

Document content:
${content.substring(0, 4000)}${content.length > 4000 ? '...' : ''}

${extractedData ? `\nStructured data preview:\n${JSON.stringify(extractedData, null, 2).substring(0, 1000)}` : ''}

Respond in JSON format:
{
  "summary": "...",
  "insights": ["insight1", "insight2", ...]
}`;

    const result = await multiLLMOrchestrator.generateResponse(
      "gpt-4o",
      prompt,
      "You are an expert document analyst. Provide clear, actionable insights."
    );

    try {
      const parsed = JSON.parse(result.content);
      return {
        summary: parsed.summary,
        insights: parsed.insights
      };
    } catch (error) {
      return {
        summary: "Analysis completed - see full response for details",
        insights: ["Document contains valuable information", "Further analysis recommended"]
      };
    }
  }

  private analyzeStructure(content: string, fileType: string): any {
    switch (fileType) {
      case "csv":
        const lines = content.split('\n');
        return {
          rows: lines.length - 1,
          columns: lines[0]?.split(',').length || 0,
          hasHeaders: true
        };
      case "json":
        try {
          const parsed = JSON.parse(content);
          return {
            type: Array.isArray(parsed) ? "array" : "object",
            keys: typeof parsed === "object" ? Object.keys(parsed).length : 0
          };
        } catch {
          return { type: "invalid" };
        }
      default:
        return {
          wordCount: content.split(' ').length,
          lineCount: content.split('\n').length,
          characterCount: content.length
        };
    }
  }

  private getSuggestedTransforms(fileType: string, content: string): TransformOption[] {
    const allTransforms = AVAILABLE_TRANSFORMS;
    
    switch (fileType) {
      case "csv":
        return allTransforms.filter(t => t.id.includes("csv") || t.id.includes("data"));
      case "pdf":
      case "docx":
        return allTransforms.filter(t => t.id.includes("doc") || t.id.includes("research"));
      default:
        return allTransforms.slice(0, 3);
    }
  }

  private async researchToTwitterThread(analysis: DocumentAnalysis, modelId: string) {
    const prompt = `Convert this research document into an engaging Twitter thread (8-12 tweets).

Document Summary: ${analysis.summary}
Key Insights: ${analysis.keyInsights.join('; ')}

Create a JSON array of tweets that:
1. Start with a hook tweet
2. Break down key findings into digestible tweets
3. Include relevant emojis and hashtags
4. End with a call-to-action or question

Format: {"tweets": ["tweet1", "tweet2", ...]}`;

    const result = await multiLLMOrchestrator.generateResponse(modelId, prompt);
    
    return {
      output: result.content,
      format: "JSON",
      downloadUrl: undefined
    };
  }

  private async csvToAnalysis(analysis: DocumentAnalysis, modelId: string) {
    if (!analysis.extractedData) {
      throw new Error("No structured data available for CSV analysis");
    }

    const prompt = `Analyze this CSV data and create a comprehensive analysis with chart recommendations.

Data Summary: ${analysis.summary}
Sample Data: ${JSON.stringify(analysis.extractedData.slice(0, 10), null, 2)}

Provide:
1. Statistical summary
2. Key trends and patterns
3. Chart recommendations (type, x-axis, y-axis)
4. Business insights
5. HTML dashboard code

Format as JSON: {"analysis": "...", "charts": [...], "html": "..."}`;

    const result = await multiLLMOrchestrator.generateResponse(modelId, prompt);
    
    return {
      output: result.content,
      format: "HTML + Analysis",
      downloadUrl: undefined
    };
  }

  private async docToSummary(analysis: DocumentAnalysis, modelId: string) {
    const prompt = `Create a professional executive summary from this document.

Original Summary: ${analysis.summary}
Key Insights: ${analysis.keyInsights.join('\n- ')}

Create a formatted executive summary with:
1. Executive Overview
2. Key Findings
3. Recommendations
4. Next Steps

Format in clean Markdown.`;

    const result = await multiLLMOrchestrator.generateResponse(modelId, prompt);
    
    return {
      output: result.content,
      format: "Markdown",
      downloadUrl: undefined
    };
  }

  private async codeToWireframe(analysis: DocumentAnalysis, modelId: string) {
    const prompt = `Analyze this code and create a detailed UI wireframe description.

Code Content: ${analysis.content.substring(0, 2000)}

Provide:
1. Component hierarchy
2. Layout structure
3. Visual wireframe description
4. UI/UX recommendations
5. SVG wireframe code if possible

Format as detailed description with visual layout.`;

    const result = await multiLLMOrchestrator.generateResponse(modelId, prompt);
    
    return {
      output: result.content,
      format: "Description + SVG",
      downloadUrl: undefined
    };
  }

  private async dataToReport(analysis: DocumentAnalysis, modelId: string) {
    const prompt = `Create an interactive business report from this data.

Data Analysis: ${analysis.summary}
Key Insights: ${analysis.keyInsights.join('\n- ')}

Create an HTML dashboard with:
1. Executive summary
2. Key metrics
3. Interactive visualizations (Chart.js)
4. Actionable recommendations

Provide complete HTML code with inline CSS and JavaScript.`;

    const result = await multiLLMOrchestrator.generateResponse(modelId, prompt);
    
    return {
      output: result.content,
      format: "HTML Dashboard",
      downloadUrl: undefined
    };
  }
}

export const documentIntelligenceService = new DocumentIntelligenceService();