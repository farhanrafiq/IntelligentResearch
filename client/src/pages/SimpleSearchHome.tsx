import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Mic, History, BookOpen, Sparkles, Globe, BarChart3, Brain } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import quantaFonsLogo from "@assets/logo qf_1753142366223.png";
import ReactMarkdown from "react-markdown";

interface SearchSource {
  title: string;
  url: string;
  description: string;
  domain: string;
  date?: string;
}

interface SearchResult {
  query: string;
  response: string;
  sources: SearchSource[];
  reasoning?: string[];
  metadata: {
    model: string;
    mode: string;
    searchTime: number;
    sourceCount: number;
    timestamp: string;
  };
}

export default function SimpleSearchHome() {
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"research" | "summary" | "eli5">("research");
  const [currentResult, setCurrentResult] = useState<SearchResult | null>(null);
  const [isListening, setIsListening] = useState(false);
  const queryClient = useQueryClient();

  // Quick suggestions like Perplexity
  const quickSuggestions = [
    { icon: BookOpen, label: "Parenting", color: "bg-blue-100 text-blue-800" },
    { icon: Sparkles, label: "Perplexity 101", color: "bg-purple-100 text-purple-800" },
    { icon: Globe, label: "Health", color: "bg-green-100 text-green-800" },
    { icon: BarChart3, label: "Fact Check", color: "bg-orange-100 text-orange-800" },
    { icon: Brain, label: "Analyze", color: "bg-pink-100 text-pink-800" },
  ];

  // Search mutation
  const searchMutation = useMutation({
    mutationFn: async (searchData: {
      query: string;
      mode: string;
      aiModel: string;
      thinkingEnabled: boolean;
      searchSources: number;
      agentRole: string;
    }) => {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(searchData),
      });
      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }
      return await response.json();
    },
    onSuccess: (response) => {
      setCurrentResult(response.data);
    },
    onError: (error) => {
      console.error("Search error:", error);
    },
  });

  const handleSearch = (searchQuery?: string) => {
    const finalQuery = searchQuery || query;
    if (finalQuery.trim()) {
      searchMutation.mutate({
        query: finalQuery.trim(),
        mode: searchMode,
        aiModel: "gpt-4o",
        thinkingEnabled: true,
        searchSources: 3,
        agentRole: "researcher",
      });
    }
  };

  const handleVoiceSearch = () => {
    if (!isListening && 'webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        handleSearch(transcript);
      };

      recognition.start();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    handleSearch(suggestion);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <img src={quantaFonsLogo} alt="QuantaFONS" className="h-8 w-8" />
              <span className="text-xl font-bold text-gray-900">QuantaFONS</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <History className="h-4 w-4 mr-2" />
                Library
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {!currentResult ? (
          // Landing state - similar to Perplexity
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <div className="flex justify-center">
                <img src={quantaFonsLogo} alt="QuantaFONS" className="h-16 w-16" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900">Where knowledge begins</h1>
            </div>

            {/* Main search bar */}
            <div className="max-w-2xl mx-auto">
              <div className="relative">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  placeholder="Ask anything..."
                  className="pr-20 h-14 text-lg border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                  <Button
                    onClick={handleVoiceSearch}
                    variant="ghost"
                    size="sm"
                    className={isListening ? "text-red-500" : "text-gray-400"}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button
                    onClick={() => handleSearch()}
                    disabled={!query.trim() || searchMutation.isPending}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Search modes */}
              <div className="flex justify-center space-x-2 mt-4">
                <Tabs value={searchMode} onValueChange={(value) => setSearchMode(value as typeof searchMode)}>
                  <TabsList className="grid w-full grid-cols-3 max-w-md">
                    <TabsTrigger value="research">Research</TabsTrigger>
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="eli5">Simple</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>

            {/* Quick suggestions */}
            <div className="space-y-4">
              <div className="flex flex-wrap justify-center gap-3">
                {quickSuggestions.map((suggestion) => (
                  <Badge
                    key={suggestion.label}
                    variant="secondary"
                    className={`${suggestion.color} px-3 py-2 cursor-pointer hover:opacity-80 transition-opacity`}
                    onClick={() => handleSuggestionClick(suggestion.label)}
                  >
                    <suggestion.icon className="h-3 w-3 mr-1" />
                    {suggestion.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        ) : (
          // Results view
          <div className="space-y-6">
            {/* Query display */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-xl font-semibold mb-2">{currentResult.query}</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{currentResult.metadata.mode} mode</span>
                <span>•</span>
                <span>{currentResult.metadata.sourceCount} sources</span>
                <span>•</span>
                <span>{currentResult.metadata.searchTime}ms</span>
                <span>•</span>
                <span>{new Date(currentResult.metadata.timestamp).toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main response */}
              <div className="lg:col-span-2">
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">AI Response</h3>
                  </div>
                  
                  {searchMutation.isPending ? (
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
                      <ReactMarkdown>
                        {currentResult.response}
                      </ReactMarkdown>
                    </div>
                  )}
                </Card>
              </div>

              {/* Sources sidebar */}
              <div className="lg:col-span-1">
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Sources</h3>
                  <div className="space-y-4">
                    {currentResult.sources.map((source, index) => (
                      <div key={index} className="border-l-4 border-blue-500 pl-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 line-clamp-2"
                            >
                              [{index + 1}] {source.title}
                            </a>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                              {source.description}
                            </p>
                            <div className="flex items-center mt-2 text-xs text-gray-400">
                              <span>{source.domain}</span>
                              {source.date && (
                                <>
                                  <span className="mx-1">•</span>
                                  <span>{new Date(source.date).toLocaleDateString()}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* New search */}
                <Card className="p-4 mt-4">
                  <h4 className="font-medium mb-3">Ask a follow-up</h4>
                  <div className="relative">
                    <Input
                      placeholder="Follow up question..."
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          const input = e.target as HTMLInputElement;
                          handleSearch(input.value);
                          input.value = "";
                        }
                      }}
                      className="pr-10"
                    />
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  </div>
                </Card>
              </div>
            </div>

            {/* Reset button */}
            <div className="text-center">
              <Button
                onClick={() => {
                  setCurrentResult(null);
                  setQuery("");
                }}
                variant="outline"
              >
                New Search
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Error handling */}
      {searchMutation.error && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg max-w-md">
          <div className="font-medium">Search Error</div>
          <div className="text-sm mt-1">
            {searchMutation.error instanceof Error ? searchMutation.error.message : "An error occurred"}
          </div>
        </div>
      )}
    </div>
  );
}