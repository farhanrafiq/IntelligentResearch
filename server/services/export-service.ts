import { writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { multiLLMOrchestrator } from "./multi-llm-orchestrator";

export interface ExportOptions {
  format: "markdown" | "pdf" | "blog" | "carousel" | "json" | "html";
  title: string;
  content: string;
  sources?: any[];
  metadata?: any;
}

export interface ExportResult {
  filePath?: string;
  downloadUrl: string;
  format: string;
  size: number;
  filename: string;
  content?: string;
}

export class ExportService {
  private exportDir: string;

  constructor() {
    this.exportDir = join(process.cwd(), "exports");
    if (!existsSync(this.exportDir)) {
      mkdirSync(this.exportDir, { recursive: true });
    }
  }

  async exportContent(options: ExportOptions): Promise<ExportResult> {
    const timestamp = Date.now();
    const fileName = `${options.title.replace(/[^a-zA-Z0-9]/g, '-')}-${timestamp}`;

    switch (options.format) {
      case "markdown":
        return await this.exportMarkdown(options, fileName);
      case "pdf":
        return await this.exportPDF(options, fileName);
      case "blog":
        return await this.exportBlogPost(options, fileName);
      case "carousel":
        return await this.exportCarousel(options, fileName);
      case "json":
        return await this.exportJSON(options, fileName);
      case "html":
        return await this.exportHTML(options, fileName);
      default:
        throw new Error(`Export format ${options.format} not supported`);
    }
  }

  private async exportMarkdown(options: ExportOptions, fileName: string): Promise<ExportResult> {
    // Create plain text format instead of markdown with links
    let textContent = `${options.title}\n${'='.repeat(options.title.length)}\n\n`;
    textContent += `${options.content}\n\n`;

    if (options.sources && options.sources.length > 0) {
      textContent += `SOURCES\n-------\n\n`;
      options.sources.forEach((source, index) => {
        textContent += `${index + 1}. ${source.title}\n`;
        textContent += `   URL: ${source.url}\n`;
        if (source.domain) {
          textContent += `   Domain: ${source.domain}\n`;
        }
        if (source.description) {
          textContent += `   Description: ${source.description}\n`;
        }
        textContent += '\n';
      });
    }

    if (options.metadata) {
      textContent += `METADATA\n--------\n\n`;
      textContent += `Generated: ${new Date().toISOString()}\n`;
      textContent += `Model: ${options.metadata.model || 'Unknown'}\n`;
      textContent += `Mode: ${options.metadata.mode || 'Unknown'}\n`;
    }

    // Save as .txt file instead of .md
    const filePath = join(this.exportDir, `${fileName}.txt`);
    writeFileSync(filePath, textContent);

    // Convert to base64 data URL for direct download
    const base64Content = Buffer.from(textContent, 'utf8').toString('base64');
    const dataUrl = `data:text/plain;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "text",
      size: Buffer.byteLength(textContent, 'utf8'),
      filename: `${fileName}.txt`,
      content: textContent
    };
  }

  private async exportPDF(options: ExportOptions, fileName: string): Promise<ExportResult> {
    // Generate HTML first, then convert to PDF
    const html = await this.generateHTMLForPDF(options);
    
    // In a real implementation, this would use puppeteer or similar to generate PDF
    // For now, we'll save as HTML with PDF-like styling
    const filePath = join(this.exportDir, `${fileName}.html`);
    writeFileSync(filePath, html);

    // Convert to base64 data URL for direct download
    const base64Content = Buffer.from(html, 'utf8').toString('base64');
    const dataUrl = `data:text/html;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "pdf-html",
      size: Buffer.byteLength(html, 'utf8'),
      filename: `${fileName}.pdf`,
      content: html
    };
  }

  private async exportBlogPost(options: ExportOptions, fileName: string): Promise<ExportResult> {
    let blogContent = options.content;
    
    try {
      const prompt = `Convert this content into an engaging blog post format:

Title: ${options.title}
Content: ${options.content}

Transform it into:
1. Catchy headline
2. Introduction with hook
3. Well-structured body with subheadings
4. Conclusion with call-to-action
5. SEO-friendly format

Keep the factual content but make it more engaging and readable.`;

      const result = await multiLLMOrchestrator.generateResponse(
        "gpt-4o",
        prompt,
        "You are an expert content writer. Create engaging, SEO-optimized blog posts."
      );
      blogContent = result.content;
    } catch (error) {
      console.error("Failed to enhance blog content with AI:", error);
      // Use original content if AI enhancement fails
    }

    let blogPost = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${options.title}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1 { color: #2d3748; border-bottom: 3px solid #4299e1; padding-bottom: 10px; }
        h2 { color: #4a5568; margin-top: 30px; }
        p { color: #718096; margin-bottom: 20px; }
        .meta { background: #f7fafc; padding: 15px; border-radius: 8px; margin: 20px 0; }
    </style>
</head>
<body>
    <h1>${options.title}</h1>
    ${blogContent}
    
    <div class="meta">
        <p><strong>Generated by QuantaFONS AI</strong> - ${new Date().toLocaleDateString()}</p>
    </div>
</body>
</html>`;

    const filePath = join(this.exportDir, `${fileName}-blog.html`);
    writeFileSync(filePath, blogPost);

    // Convert to base64 data URL for direct download
    const base64Content = Buffer.from(blogPost, 'utf8').toString('base64');
    const dataUrl = `data:text/html;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "blog",
      size: Buffer.byteLength(blogPost, 'utf8'),
      filename: `${fileName}-blog.html`,
      content: blogPost
    };
  }

  private async exportCarousel(options: ExportOptions, fileName: string): Promise<ExportResult> {
    const prompt = `Convert this content into Instagram carousel slides (JSON format for Canva):

Title: ${options.title}
Content: ${options.content}

Create 6-8 slides with:
1. Title slide with main topic
2. Key points (one per slide)
3. Statistics or quotes if available
4. Call-to-action slide

Format as JSON array with slide objects containing 'title', 'content', and 'design_notes'.`;

    const result = await multiLLMOrchestrator.generateResponse(
      "gpt-4o",
      prompt,
      "You are a social media content expert. Create engaging carousel content."
    );

    const carouselData = {
      title: options.title,
      slides: result.content,
      metadata: {
        generated: new Date().toISOString(),
        format: "instagram_carousel",
        recommended_size: "1080x1080",
        platform: "canva_import"
      }
    };

    const filePath = join(this.exportDir, `${fileName}-carousel.json`);
    writeFileSync(filePath, JSON.stringify(carouselData, null, 2));

    // Convert to base64 data URL for direct download
    const jsonString = JSON.stringify(carouselData, null, 2);
    const base64Content = Buffer.from(jsonString, 'utf8').toString('base64');
    const dataUrl = `data:application/json;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "carousel",
      size: Buffer.byteLength(jsonString, 'utf8'),
      filename: `${fileName}-carousel.json`,
      content: jsonString
    };
  }

  private async exportJSON(options: ExportOptions, fileName: string): Promise<ExportResult> {
    const jsonData = {
      title: options.title,
      content: options.content,
      sources: options.sources || [],
      metadata: {
        ...options.metadata,
        exported: new Date().toISOString(),
        format: "json",
        version: "1.0"
      }
    };

    const filePath = join(this.exportDir, `${fileName}.json`);
    writeFileSync(filePath, JSON.stringify(jsonData, null, 2));

    // Convert to base64 data URL for direct download
    const jsonString = JSON.stringify(jsonData, null, 2);
    const base64Content = Buffer.from(jsonString, 'utf8').toString('base64');
    const dataUrl = `data:application/json;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "json",
      size: Buffer.byteLength(jsonString, 'utf8'),
      filename: `${fileName}.json`,
      content: jsonString
    };
  }

  private async exportHTML(options: ExportOptions, fileName: string): Promise<ExportResult> {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${options.title}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            max-width: 1000px;
            margin: 0 auto;
            padding: 20px;
            color: #2d3748;
        }
        .header {
            border-bottom: 3px solid #4299e1;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        h1 { color: #2d3748; margin: 0; }
        .content {
            white-space: pre-wrap;
            margin-bottom: 40px;
        }
        .sources {
            background: #f7fafc;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .source-item {
            margin-bottom: 15px;
            padding: 10px;
            background: white;
            border-radius: 6px;
            border-left: 4px solid #4299e1;
        }
        .metadata {
            background: #edf2f7;
            padding: 15px;
            border-radius: 8px;
            font-size: 14px;
            color: #4a5568;
        }
        a { color: #4299e1; text-decoration: none; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="header">
        <h1>${options.title}</h1>
        <p>Generated by OmniMind OS - ${new Date().toLocaleDateString()}</p>
    </div>
    
    <div class="content">
        ${options.content}
    </div>
    
    ${options.sources && options.sources.length > 0 ? `
    <div class="sources">
        <h2>Sources</h2>
        ${options.sources.map((source, index) => `
        <div class="source-item">
            <strong>${index + 1}. <a href="${source.url}" target="_blank">${source.title}</a></strong>
            <br><small>${source.domain}</small>
            ${source.description ? `<p>${source.description}</p>` : ''}
        </div>
        `).join('')}
    </div>
    ` : ''}
    
    ${options.metadata ? `
    <div class="metadata">
        <h3>Export Information</h3>
        <p><strong>Model:</strong> ${options.metadata.model || 'Unknown'}</p>
        <p><strong>Mode:</strong> ${options.metadata.mode || 'Unknown'}</p>
        <p><strong>Generated:</strong> ${new Date().toISOString()}</p>
    </div>
    ` : ''}
</body>
</html>`;

    const filePath = join(this.exportDir, `${fileName}.html`);
    writeFileSync(filePath, html);

    // Convert to base64 data URL for direct download
    const base64Content = Buffer.from(html, 'utf8').toString('base64');
    const dataUrl = `data:text/html;base64,${base64Content}`;

    return {
      filePath,
      downloadUrl: dataUrl,
      format: "html",
      size: Buffer.byteLength(html, 'utf8'),
      filename: `${fileName}.html`,
      content: html
    };
  }

  private async generateHTMLForPDF(options: ExportOptions): Promise<string> {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${options.title}</title>
    <style>
        @page { margin: 1in; }
        body { 
            font-family: Georgia, serif; 
            line-height: 1.6; 
            color: #333;
            font-size: 12pt;
        }
        h1 { 
            color: #2c3e50; 
            border-bottom: 2px solid #3498db; 
            padding-bottom: 10px;
            page-break-after: avoid;
        }
        h2 { 
            color: #34495e; 
            margin-top: 25px;
            page-break-after: avoid;
        }
        p { margin-bottom: 12pt; }
        .sources { 
            page-break-inside: avoid;
            margin-top: 30px;
        }
        .source { 
            margin-bottom: 10px;
            padding-left: 20px;
        }
        .metadata {
            border-top: 1px solid #bdc3c7;
            padding-top: 20px;
            margin-top: 30px;
            font-size: 10pt;
            color: #7f8c8d;
        }
    </style>
</head>
<body>
    <h1>${options.title}</h1>
    
    <div class="content">
        ${options.content.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}
    </div>
    
    ${options.sources && options.sources.length > 0 ? `
    <div class="sources">
        <h2>References</h2>
        ${options.sources.map((source, index) => `
        <div class="source">
            ${index + 1}. ${source.title}. <em>${source.domain}</em>. 
            Available at: ${source.url}
        </div>
        `).join('')}
    </div>
    ` : ''}
    
    <div class="metadata">
        <p>Generated by QuantaFONS AI on ${new Date().toLocaleDateString()}</p>
    </div>
</body>
</html>`;
  }

  getAllExports(): string[] {
    // This would return a list of all exported files
    return [];
  }
}

export const exportService = new ExportService();