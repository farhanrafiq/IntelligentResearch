import OpenAI from "openai";
import fs from "fs/promises";
import path from "path";
import { PDFDocument } from "pdf-lib";
import mammoth from "mammoth";
import xlsx from "xlsx";
import csvParser from "csv-parser";
import { Readable } from "stream";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface FileAnalysis {
  type: string;
  content: string;
  metadata: {
    fileName: string;
    fileSize: number;
    mimeType: string;
    pageCount?: number;
    wordCount?: number;
    hasImages?: boolean;
    tables?: any[];
    [key: string]: any;
  };
  summary: string;
  keyPoints: string[];
  entities: {
    people?: string[];
    organizations?: string[];
    locations?: string[];
    dates?: string[];
    amounts?: string[];
  };
  suggestions: string[];
}

class FileInterpreterService {
  private uploadDir = path.join(process.cwd(), "uploads");
  
  constructor() {
    this.ensureUploadDirectory();
  }

  private async ensureUploadDirectory() {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
    } catch (error) {
      console.error("Failed to create upload directory:", error);
    }
  }

  async interpretFile(filePath: string, mimeType: string): Promise<FileAnalysis> {
    const fileName = path.basename(filePath);
    const stats = await fs.stat(filePath);
    
    let content = "";
    let metadata: any = {
      fileName,
      fileSize: stats.size,
      mimeType
    };

    try {
      // Extract content based on file type
      if (mimeType.includes("pdf")) {
        const result = await this.extractPDFContent(filePath);
        content = result.text;
        metadata = { ...metadata, ...result.metadata };
      } else if (mimeType.includes("word") || mimeType.includes("document")) {
        const result = await this.extractWordContent(filePath);
        content = result.text;
        metadata = { ...metadata, ...result.metadata };
      } else if (mimeType.includes("sheet") || mimeType.includes("excel")) {
        const result = await this.extractSpreadsheetContent(filePath);
        content = result.text;
        metadata = { ...metadata, ...result.metadata };
      } else if (mimeType.includes("csv")) {
        const result = await this.extractCSVContent(filePath);
        content = result.text;
        metadata = { ...metadata, ...result.metadata };
      } else if (mimeType.includes("image")) {
        const result = await this.analyzeImage(filePath);
        content = result.description;
        metadata = { ...metadata, ...result.metadata };
      } else if (mimeType.includes("text") || mimeType.includes("json") || mimeType.includes("xml")) {
        content = await fs.readFile(filePath, "utf-8");
        metadata.wordCount = content.split(/\s+/).length;
      } else {
        // Try to read as text
        try {
          content = await fs.readFile(filePath, "utf-8");
        } catch {
          content = "Binary file - unable to extract text content";
        }
      }

      // Analyze content with AI
      const analysis = await this.analyzeContent(content, metadata);
      
      return {
        type: this.determineFileType(mimeType),
        content: content.substring(0, 10000), // Limit content length
        metadata,
        ...analysis
      };
    } catch (error) {
      throw new Error(`File interpretation failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private determineFileType(mimeType: string): string {
    if (mimeType.includes("pdf")) return "document";
    if (mimeType.includes("word") || mimeType.includes("document")) return "document";
    if (mimeType.includes("sheet") || mimeType.includes("excel")) return "spreadsheet";
    if (mimeType.includes("csv")) return "data";
    if (mimeType.includes("image")) return "image";
    if (mimeType.includes("video")) return "video";
    if (mimeType.includes("audio")) return "audio";
    if (mimeType.includes("text")) return "text";
    if (mimeType.includes("json")) return "data";
    if (mimeType.includes("xml")) return "data";
    return "unknown";
  }

  private async extractPDFContent(filePath: string): Promise<{ text: string; metadata: any }> {
    try {
      const pdfBuffer = await fs.readFile(filePath);
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      
      const pageCount = pdfDoc.getPageCount();
      let text = "";
      
      // Note: pdf-lib doesn't have text extraction built-in
      // In production, you'd use a library like pdf-parse or pdfjs-dist
      // For now, we'll return metadata only
      
      return {
        text: `PDF document with ${pageCount} pages. Text extraction requires additional processing.`,
        metadata: {
          pageCount,
          hasImages: true, // Assume PDFs might have images
          encrypted: pdfDoc.isEncrypted
        }
      };
    } catch (error) {
      throw new Error(`PDF extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async extractWordContent(filePath: string): Promise<{ text: string; metadata: any }> {
    try {
      const buffer = await fs.readFile(filePath);
      const result = await mammoth.extractRawText({ buffer });
      
      const text = result.value;
      const wordCount = text.split(/\s+/).length;
      
      return {
        text,
        metadata: {
          wordCount,
          hasImages: false // mammoth doesn't extract images
        }
      };
    } catch (error) {
      throw new Error(`Word document extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async extractSpreadsheetContent(filePath: string): Promise<{ text: string; metadata: any }> {
    try {
      const workbook = xlsx.readFile(filePath);
      const sheetNames = workbook.SheetNames;
      let content = "";
      const tables: any[] = [];
      
      for (const sheetName of sheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);
        
        tables.push({
          name: sheetName,
          rows: data.length,
          columns: data.length > 0 ? Object.keys(data[0] as object).length : 0,
          data: data.slice(0, 10) // First 10 rows for preview
        });
        
        content += `Sheet: ${sheetName}\n`;
        content += xlsx.utils.sheet_to_csv(sheet) + "\n\n";
      }
      
      return {
        text: content,
        metadata: {
          sheetCount: sheetNames.length,
          tables
        }
      };
    } catch (error) {
      throw new Error(`Spreadsheet extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async extractCSVContent(filePath: string): Promise<{ text: string; metadata: any }> {
    return new Promise((resolve, reject) => {
      const rows: any[] = [];
      let headers: string[] = [];
      
      fs.readFile(filePath, "utf-8")
        .then(content => {
          const stream = Readable.from(content);
          
          stream
            .pipe(csvParser())
            .on("headers", (h: string[]) => {
              headers = h;
            })
            .on("data", (data: any) => {
              rows.push(data);
            })
            .on("end", () => {
              const text = `CSV with ${rows.length} rows and ${headers.length} columns\n` +
                         `Headers: ${headers.join(", ")}\n` +
                         `Sample data: ${JSON.stringify(rows.slice(0, 5), null, 2)}`;
              
              resolve({
                text,
                metadata: {
                  rowCount: rows.length,
                  columnCount: headers.length,
                  headers,
                  sampleData: rows.slice(0, 10)
                }
              });
            })
            .on("error", reject);
        })
        .catch(reject);
    });
  }

  private async analyzeImage(filePath: string): Promise<{ description: string; metadata: any }> {
    try {
      const imageBuffer = await fs.readFile(filePath);
      const base64Image = imageBuffer.toString("base64");
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this image in detail. Describe what you see, identify any text, objects, people, or notable elements."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        max_tokens: 1000
      });
      
      return {
        description: response.choices[0].message.content || "",
        metadata: {
          hasText: response.choices[0].message.content?.includes("text") || false,
          fileSize: imageBuffer.length
        }
      };
    } catch (error: any) {
      if (error?.code === 'insufficient_quota' || error?.message?.includes('quota')) {
        return {
          description: "AI analysis temporarily unavailable. This appears to be an image file.",
          metadata: {
            hasText: false,
            note: "Full AI analysis requires OpenAI API access"
          }
        };
      }
      throw new Error(`Image analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async analyzeContent(content: string, metadata: any): Promise<{
    summary: string;
    keyPoints: string[];
    entities: any;
    suggestions: string[];
  }> {
    const prompt = `
Analyze the following content and provide:
1. A concise summary (2-3 sentences)
2. Key points (3-5 bullet points)
3. Extracted entities (people, organizations, locations, dates, amounts)
4. Suggestions for what the user might want to do with this content

Content type: ${metadata.mimeType}
File name: ${metadata.fileName}
${metadata.wordCount ? `Word count: ${metadata.wordCount}` : ""}

Content:
${content.substring(0, 5000)}

Respond in JSON format with keys: summary, keyPoints, entities, suggestions
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert document analyst. Analyze content and extract key information."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      return JSON.parse(response.choices[0].message.content || "{}");
    } catch (error: any) {
      // Fallback analysis when AI is unavailable
      if (error?.code === 'insufficient_quota' || error?.message?.includes('quota')) {
        return {
          summary: "AI analysis temporarily unavailable. Document uploaded successfully.",
          keyPoints: ["File type: " + metadata.mimeType, "File size: " + metadata.fileSize + " bytes", "AI features limited due to API quota"],
          entities: {},
          suggestions: ["View full content", "Search within document", "Try again later when API quota is available"]
        };
      }
      // Other errors - still provide basic analysis
      return {
        summary: "Document uploaded successfully. Content analysis in progress.",
        keyPoints: ["File type: " + metadata.mimeType, "File size: " + metadata.fileSize + " bytes"],
        entities: {},
        suggestions: ["View full content", "Search within document", "Export to different format"]
      };
    }
  }

  async compareFiles(filePaths: string[]): Promise<{
    similarities: string[];
    differences: string[];
    recommendation: string;
  }> {
    const analyses = await Promise.all(
      filePaths.map(fp => this.interpretFile(fp, "application/octet-stream"))
    );

    const prompt = `
Compare these ${filePaths.length} files and identify:
1. Key similarities
2. Major differences
3. Recommendation for the user

${analyses.map((a, i) => `
File ${i + 1}: ${a.metadata.fileName}
Type: ${a.type}
Summary: ${a.summary}
Key points: ${a.keyPoints.join(", ")}
`).join("\n")}

Respond in JSON format with keys: similarities, differences, recommendation
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" }
    });

    return JSON.parse(response.choices[0].message.content || "{}");
  }
}

export const fileInterpreterService = new FileInterpreterService();