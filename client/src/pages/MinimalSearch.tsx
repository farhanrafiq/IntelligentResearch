import { useState } from "react";
import quantaFonsLogo from "@assets/logo qf_1753142366223.png";

export default function MinimalSearch() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: query.trim(),
          mode: "research",
          aiModel: "gpt-4o",
          thinkingEnabled: true,
          searchSources: 3,
          agentRole: "researcher",
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setResult(data);
      } else {
        console.error("Search failed:", response.statusText);
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-6">
            <img src={quantaFonsLogo} alt="QuantaFONS" className="h-8 w-8" />
            <span className="text-xl font-bold text-gray-900">QuantaFONS AI</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {!result ? (
          // Landing state
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <div className="flex justify-center">
                <img src={quantaFonsLogo} alt="QuantaFONS" className="h-16 w-16" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900">Where knowledge begins</h1>
              <p className="text-lg text-gray-600">Ask anything and get comprehensive AI-powered answers</p>
            </div>

            {/* Search bar */}
            <div className="max-w-2xl mx-auto">
              <div className="relative">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  placeholder="Ask anything..."
                  className="w-full h-14 px-4 pr-16 text-lg border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                <button
                  onClick={handleSearch}
                  disabled={!query.trim() || loading}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "..." : "Search"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Results view
          <div className="space-y-6">
            {/* Query display */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-xl font-semibold mb-2">{result.data?.query || query}</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main response */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                  <h3 className="text-lg font-semibold mb-4">AI Response</h3>
                  
                  {loading ? (
                    <div className="space-y-3">
                      <div className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded w-full mt-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-2/3 mt-2"></div>
                      </div>
                      <div className="text-sm text-blue-600">
                        🔍 Searching the web and analyzing results...
                      </div>
                    </div>
                  ) : (
                    <div className="prose max-w-none">
                      <p className="whitespace-pre-wrap">
                        {result.data?.response || result.message || "No response available"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Sources sidebar */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                  <h3 className="text-lg font-semibold mb-4">Sources</h3>
                  <div className="space-y-4">
                    {result.data?.sources?.map((source: any, index: number) => (
                      <div key={index} className="border-l-4 border-blue-500 pl-4">
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-blue-600 hover:text-blue-800"
                        >
                          [{index + 1}] {source.title}
                        </a>
                        <p className="text-xs text-gray-500 mt-1">
                          {source.description}
                        </p>
                        <div className="text-xs text-gray-400 mt-1">
                          {source.domain}
                        </div>
                      </div>
                    )) || (
                      <p className="text-sm text-gray-500">No sources available</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Reset button */}
            <div className="text-center">
              <button
                onClick={() => {
                  setResult(null);
                  setQuery("");
                }}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                New Search
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}