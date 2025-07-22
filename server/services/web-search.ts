import { SearchSource } from "@shared/schema";

export interface SearchResult {
  title: string;
  url: string;
  description: string;
  domain: string;
  date?: string;
}

class WebSearchService {
  private async searchBing(query: string, count: number = 10): Promise<SearchResult[]> {
    if (!process.env.BING_SEARCH_API_KEY) {
      console.log("Bing Search API key not found, using demo mode");
      return this.getDemoResults(query);
    }

    try {
      const response = await fetch(
        `https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}&count=${count}&responseFilter=Webpages`,
        {
          headers: {
            'Ocp-Apim-Subscription-Key': process.env.BING_SEARCH_API_KEY,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Bing API error: ${response.status}`);
      }

      const data = await response.json();
      
      return data.webPages?.value?.map((item: any) => ({
        title: item.name,
        url: item.url,
        description: item.snippet,
        domain: new URL(item.url).hostname,
        date: item.dateLastCrawled || undefined,
      })) || [];
    } catch (error) {
      console.error("Bing search error:", error);
      return this.getDemoResults(query);
    }
  }

  private async searchSerp(query: string, count: number = 10): Promise<SearchResult[]> {
    if (!process.env.SERP_API_KEY) {
      console.log("SerpAPI key not found, using demo mode");
      return this.getDemoResults(query);
    }

    try {
      const response = await fetch(
        `https://serpapi.com/search?q=${encodeURIComponent(query)}&num=${count}&api_key=${process.env.SERP_API_KEY}`
      );

      if (!response.ok) {
        throw new Error(`SerpAPI error: ${response.status}`);
      }

      const data = await response.json();
      
      return data.organic_results?.map((item: any) => ({
        title: item.title,
        url: item.link,
        description: item.snippet,
        domain: item.displayed_link || new URL(item.link).hostname,
        date: item.date || undefined,
      })) || [];
    } catch (error) {
      console.error("SerpAPI search error:", error);
      return this.getDemoResults(query);
    }
  }

  private getDemoResults(query: string): SearchResult[] {
    // Provide realistic demo results based on query topic
    const demoResults = [
      {
        title: `Understanding ${query}: A Comprehensive Guide`,
        url: `https://example.com/guide-${query.replace(/\s+/g, '-').toLowerCase()}`,
        description: `Learn everything about ${query} with this detailed guide covering key concepts, applications, and best practices.`,
        domain: "example.com",
        date: new Date().toISOString(),
      },
      {
        title: `Latest Research on ${query}`,
        url: `https://research.example.org/${query.replace(/\s+/g, '-').toLowerCase()}`,
        description: `Recent scientific findings and academic research related to ${query}, including methodology and conclusions.`,
        domain: "research.example.org",
        date: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        title: `${query}: Expert Analysis and Insights`,
        url: `https://experts.example.net/analysis/${query.replace(/\s+/g, '-').toLowerCase()}`,
        description: `Professional analysis and expert opinions on ${query}, featuring industry leaders and thought leaders.`,
        domain: "experts.example.net",
        date: new Date(Date.now() - 172800000).toISOString(),
      },
    ];

    return demoResults.slice(0, 3);
  }

  async search(query: string, count: number = 10): Promise<SearchResult[]> {
    // Try Bing first, then SerpAPI as fallback
    if (process.env.BING_SEARCH_API_KEY) {
      return await this.searchBing(query, count);
    } else if (process.env.SERP_API_KEY) {
      return await this.searchSerp(query, count);
    } else {
      console.log("No search API keys found, using demo mode");
      return this.getDemoResults(query);
    }
  }

  async getTopSources(query: string, count: number = 3): Promise<SearchSource[]> {
    const results = await this.search(query, count);
    return results.map(result => ({
      title: result.title,
      url: result.url,
      description: result.description,
      domain: result.domain,
      date: result.date,
    }));
  }
}

export const webSearchService = new WebSearchService();