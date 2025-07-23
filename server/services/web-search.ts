import type { SearchSource } from "@shared/schema";

export interface WebSearchResult {
  sources: SearchSource[];
  totalResults: number;
  searchTime: number;
}

export class WebSearchService {
  private bingApiKey: string | undefined;
  private serpApiKey: string | undefined;

  constructor() {
    this.bingApiKey = process.env.BING_SEARCH_API_KEY;
    this.serpApiKey = process.env.SERP_API_KEY;
  }

  async search(query: string, maxResults: number = 10): Promise<WebSearchResult> {
    const startTime = Date.now();
    
    try {
      // Try Bing Search first
      if (this.bingApiKey) {
        return await this.searchWithBing(query, maxResults);
      }
      
      // Fallback to SerpAPI
      if (this.serpApiKey) {
        return await this.searchWithSerpAPI(query, maxResults);
      }
      
      // Use built-in web scraping when no API keys are configured
      return await this.searchWithBuiltInScraper(query, maxResults);
    } catch (error) {
      console.error("Web search failed:", error);
      return {
        sources: [],
        totalResults: 0,
        searchTime: Date.now() - startTime
      };
    }
  }

  private async searchWithBuiltInScraper(query: string, maxResults: number): Promise<WebSearchResult> {
    const startTime = Date.now();
    
    try {
      // Use DuckDuckGo HTML search (no API key required)
      const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) {
        throw new Error(`Search request failed: ${response.status}`);
      }

      const html = await response.text();
      const sources: SearchSource[] = [];
      
      // Simple HTML parsing for DuckDuckGo results
      const resultPattern = /<a class="result__a"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>[\s\S]*?<a class="result__snippet"[^>]*>([^<]+)/g;
      let match;
      let count = 0;
      
      while ((match = resultPattern.exec(html)) !== null && count < maxResults) {
        const [, url, title, snippet] = match;
        if (url && title) {
          sources.push({
            title: title.trim(),
            url: url,
            description: snippet?.trim() || '',
            domain: new URL(url).hostname,
            date: new Date().toISOString().split('T')[0]
          });
          count++;
        }
      }

      return {
        sources,
        totalResults: sources.length,
        searchTime: Date.now() - startTime
      };
    } catch (error) {
      console.error("Built-in scraper error:", error);
      // Return empty results instead of throwing
      return {
        sources: [],
        totalResults: 0,
        searchTime: Date.now() - startTime
      };
    }
  }

  private async searchWithBing(query: string, maxResults: number): Promise<WebSearchResult> {
    const startTime = Date.now();
    
    const response = await fetch(`https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}&count=${maxResults}`, {
      headers: {
        'Ocp-Apim-Subscription-Key': this.bingApiKey!,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Bing Search API error: ${response.status}`);
    }

    const data = await response.json();
    const sources: SearchSource[] = (data.webPages?.value || []).map((result: any) => ({
      title: result.name,
      url: result.url,
      description: result.snippet,
      domain: new URL(result.url).hostname,
      date: result.dateLastCrawled?.split('T')[0]
    }));

    return {
      sources,
      totalResults: data.webPages?.totalEstimatedMatches || 0,
      searchTime: Date.now() - startTime
    };
  }

  private async searchWithSerpAPI(query: string, maxResults: number): Promise<WebSearchResult> {
    const startTime = Date.now();
    
    const response = await fetch(`https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&num=${maxResults}&api_key=${this.serpApiKey}`);

    if (!response.ok) {
      throw new Error(`SerpAPI error: ${response.status}`);
    }

    const data = await response.json();
    const sources: SearchSource[] = (data.organic_results || []).map((result: any) => ({
      title: result.title,
      url: result.link,
      description: result.snippet,
      domain: new URL(result.link).hostname,
      date: result.date
    }));

    return {
      sources,
      totalResults: data.search_information?.total_results || 0,
      searchTime: Date.now() - startTime
    };
  }

  async getRecentNews(topic: string, maxResults: number = 5): Promise<SearchSource[]> {
    const newsQuery = `${topic} news recent 2025`;
    const result = await this.search(newsQuery, maxResults);
    return result.sources;
  }

  async getResearchPapers(topic: string, maxResults: number = 5): Promise<SearchSource[]> {
    const researchQuery = `${topic} research paper academic study site:arxiv.org OR site:scholar.google.com`;
    const result = await this.search(researchQuery, maxResults);
    return result.sources;
  }
}

export const webSearchService = new WebSearchService();