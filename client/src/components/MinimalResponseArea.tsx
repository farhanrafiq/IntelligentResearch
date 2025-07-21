import { useState, useEffect } from "react";
import { ArrowLeft, Copy, Share, BookOpen, ExternalLink, Clock, Zap, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import ThinkingDisplay from "./ThinkingDisplay";
import AIModelSelector from "./AIModelSelector";
import ExportOptions from "./ExportOptions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import logoUrl from "@assets/logo qf_1753103354193.png";

interface Source {
  title: string;
  url: string;
  description: string;
  domain: string;
  date?: string;
}

interface AIResponse {
  content: string;
  reasoning: string[];
  sources: Source[];
  model: string;
  thinkingProcess?: string;
}

interface SearchResponse {
  queryId: number;
  response: AIResponse;
  searchTime: number;
  totalSources: number;
}

interface MinimalResponseAreaProps {
  query: string;
  searchMode: "research" | "summary" | "eli5";
  aiModel: string;
  onBack: () => void;
  onNewSearch: (query: string, options: any) => void;
}

export default function MinimalResponseArea({
  query: initialQuery,
  searchMode: initialMode,
  aiModel: initialModel,
  onBack,
  onNewSearch
}: MinimalResponseAreaProps) {
  const [newQuery, setNewQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchMode, setSearchMode] = useState(initialMode);
  const [aiModel, setAiModel] = useState(initialModel);
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [currentQuery, setCurrentQuery] = useState(initialQuery);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const searchMutation = useMutation({
    mutationFn: async (searchData: any) => {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(searchData),
      });
      
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setResponse(data);
      setIsLoading(false);
    },
    onError: (error) => {
      console.error('Search error:', error);
      toast({
        title: "Search Failed",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    },
  });

  useEffect(() => {
    const performSearch = () => {
      setIsLoading(true);
      searchMutation.mutate({
        query: currentQuery,
        mode: searchMode,
        aiModel,
        thinkingEnabled,
        searchSources: 10
      });
    };

    performSearch();
  }, [currentQuery, searchMode, aiModel, thinkingEnabled]);

  const handleNewSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (newQuery.trim()) {
      setCurrentQuery(newQuery.trim());
      setNewQuery("");
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: "Response copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const formatContent = (content: string) => {
    // Simple formatting for citations and structure
    return content
      .split('\n\n')
      .map((paragraph, index) => (
        <p key={index} className="mb-4 leading-relaxed">
          {paragraph}
        </p>
      ));
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={onBack} 
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2">
                <img src={logoUrl} alt="QuantaFONS AI" className="h-8 w-8" />
                <h1 className="text-xl font-light text-gray-800">QuantaFONS AI</h1>
              </div>
            </div>
            
            {/* New Search Form */}
            <form onSubmit={handleNewSearch} className="flex items-center gap-2 flex-1 max-w-md mx-4">
              <Input
                type="text"
                placeholder="Ask a follow-up question..."
                value={newQuery}
                onChange={(e) => setNewQuery(e.target.value)}
                className="h-10"
              />
              <button 
                type="submit" 
                disabled={!newQuery.trim()} 
                className="px-3 py-2 bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-50 rounded-lg transition-colors font-medium text-sm"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2">
              <AIModelSelector
                selectedModel={aiModel}
                onModelChange={setAiModel}
                thinkingEnabled={thinkingEnabled}
                onThinkingToggle={setThinkingEnabled}
                compact={true}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Query Display */}
            <div className="space-y-2">
              <h2 className="text-2xl font-medium text-gray-900">{currentQuery}</h2>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="capitalize">{searchMode}</Badge>
                <Badge variant="outline">{aiModel}</Badge>
                {thinkingEnabled && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Brain className="h-3 w-3" />
                    Thinking Mode
                  </Badge>
                )}
              </div>
            </div>

            {/* Thinking Process */}
            {(isLoading || response?.response.thinkingProcess) && (
              <ThinkingDisplay
                thinkingProcess={response?.response.thinkingProcess}
                isThinking={isLoading}
                query={currentQuery}
              />
            )}

            {/* AI Response */}
            {response && (
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">AI Response</CardTitle>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(response.response.content)}
                        className="px-3 py-2 bg-gray-50 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </button>
                      <ExportOptions
                        title={currentQuery}
                        content={response.response.content}
                        sources={response.response.sources}
                        metadata={{
                          model: aiModel,
                          mode: searchMode,
                          thinkingEnabled,
                          searchTime: response.searchTime
                        }}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-gray max-w-none">
                    {formatContent(response.response.content)}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Search Stats */}
            {response && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{response.searchTime}ms search time</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        <span>{response.response.sources.length} sources analyzed</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        <span>{response.totalSources.toLocaleString()} total results</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Search Mode Selector */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Response Mode</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {["research", "summary", "eli5"].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setSearchMode(mode as any)}
                    className={`w-full py-2 px-3 text-sm font-medium capitalize rounded-lg transition-colors text-left ${
                      searchMode === mode
                        ? "bg-gray-900 text-white"
                        : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* Sources */}
            {response && response.response.sources.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sources</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {response.response.sources.map((source, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                          {index + 1}
                        </span>
                        <div className="flex-1 space-y-1">
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 line-clamp-2 flex items-center gap-1"
                          >
                            {source.title}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {source.description}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>{source.domain}</span>
                            {source.date && (
                              <>
                                <span>•</span>
                                <span>{source.date}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      {index < response.response.sources.length - 1 && (
                        <Separator className="my-2" />
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Reasoning */}
            {response && response.response.reasoning.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">AI Reasoning</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {response.response.reasoning.map((reason, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded mt-0.5">
                          {index + 1}
                        </span>
                        <span className="text-gray-700">{reason}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}