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
      
      throw new Error("No search API keys configured");
    } catch (error) {
      console.error("Web search failed:", error);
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