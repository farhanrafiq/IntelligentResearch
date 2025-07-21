import { SearchSource } from "@shared/schema";

export class SearchService {
  private searchApiKey: string;

  constructor() {
    this.searchApiKey = process.env.BING_SEARCH_API_KEY || process.env.SERP_API_KEY || "";
  }

  async searchWeb(query: string, count: number = 3): Promise<SearchSource[]> {
    if (!this.searchApiKey) {
      throw new Error("Search API key not configured");
    }

    try {
      // Try Bing Search API first
      if (process.env.BING_SEARCH_API_KEY) {
        return await this.searchWithBing(query, count);
      }
      
      // Fallback to SerpAPI
      if (process.env.SERP_API_KEY) {
        return await this.searchWithSerpAPI(query, count);
      }

      throw new Error("No search API configured");
    } catch (error) {
      console.error("Search failed:", error);
      throw new Error("Failed to search the web");
    }
  }

  private async searchWithBing(query: string, count: number): Promise<SearchSource[]> {
    const response = await fetch(`https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}&count=${count}`, {
      headers: {
        'Ocp-Apim-Subscription-Key': this.searchApiKey,
      },
    });

    if (!response.ok) {
      throw new Error(`Bing API error: ${response.status}`);
    }

    const data = await response.json();
    
    return (data.webPages?.value || []).map((result: any) => ({
      title: result.name,
      url: result.url,
      description: result.snippet,
      domain: new URL(result.url).hostname,
      date: result.dateLastCrawled ? new Date(result.dateLastCrawled).toLocaleDateString() : undefined,
    }));
  }

  private async searchWithSerpAPI(query: string, count: number): Promise<SearchSource[]> {
    const response = await fetch(`https://serpapi.com/search.json?q=${encodeURIComponent(query)}&num=${count}&api_key=${this.searchApiKey}`);

    if (!response.ok) {
      throw new Error(`SerpAPI error: ${response.status}`);
    }

    const data = await response.json();
    
    return (data.organic_results || []).map((result: any) => ({
      title: result.title,
      url: result.link,
      description: result.snippet,
      domain: new URL(result.link).hostname,
      date: result.date,
    }));
  }
}

export const searchService = new SearchService();
