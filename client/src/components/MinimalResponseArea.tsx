import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Copy, 
  Download, 
  ExternalLink, 
  Brain, 
  Clock,
  CheckCircle,
  AlertCircle,
  Lightbulb
} from "lucide-react";
import logoPath from "@assets/logo qf_1753103354193.png";
import type { AIResponse, SearchSource } from "@shared/schema";
import type { IntentAnalysis, SearchPrediction } from "@shared/intent-schema";

interface MinimalResponseAreaProps {
  query: string;
  searchMode: "research" | "summary" | "eli5";
  aiModel: "gpt-4o" | "claude" | "deepseek";
  onBack: () => void;
  onNewSearch: (query: string) => void;
}

export default function MinimalResponseArea({
  query,
  searchMode,
  aiModel,
  onBack,
  onNewSearch
}: MinimalResponseAreaProps) {
  const [response, setResponse] = useState<AIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [intentAnalysis, setIntentAnalysis] = useState<IntentAnalysis | null>(null);
  const [searchPrediction, setSearchPrediction] = useState<SearchPrediction | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const { toast } = useToast();

  useEffect(() => {
    if (query) {
      handleSearch();
    }
  }, [query, searchMode, aiModel]);

  const handleSearch = async () => {
    setIsLoading(true);
    setResponse(null);
    setLoadingStep("Analyzing query...");

    try {
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      setLoadingStep("Searching sources...");
      
      const searchResponse = await apiRequest("POST", "/api/ask", {
        query,
        mode: searchMode,
        aiModel,
        sessionId,
        userId: 1
      });

      const data = await searchResponse.json();
      setResponse(data.response);
      setIntentAnalysis(data.intentAnalysis);
      setSearchPrediction(data.searchPrediction);
    } catch (error) {
      toast({
        title: "Search Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  const handleCopy = () => {
    if (response) {
      navigator.clipboard.writeText(response.content);
      toast({
        title: "Copied to clipboard",
        description: "Response has been copied to your clipboard",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <Button onClick={onBack} variant="ghost" className="text-gray-600">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <img src={logoPath} alt="QuantaFONS" className="w-6 h-6" />
          </div>
        </div>

        {/* Loading State */}
        <div className="flex-1 flex items-center justify-center px-6">
          <div className="text-center max-w-md">
            <div className="w-12 h-12 mx-auto mb-6">
              <div className="w-full h-full border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
            <h2 className="text-heading-2 mb-2">Processing your query</h2>
            <p className="text-muted mb-6">"{query}"</p>
            <div className="flex items-center justify-center space-x-2 text-blue-600">
              <Clock className="h-4 w-4" />
              <span className="text-sm">{loadingStep}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-heading-2 mb-2">No response received</h2>
          <p className="text-muted mb-6">Please try your search again</p>
          <Button onClick={onBack} className="btn-primary">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
        <div className="flex items-center justify-between">
          <Button onClick={onBack} variant="ghost" className="text-gray-600">
            <ArrowLeft className="h-4 w-4 mr-2" />
            New Search
          </Button>
          <img src={logoPath} alt="QuantaFONS" className="w-6 h-6" />
          <div className="flex items-center space-x-2">
            <Button onClick={handleCopy} variant="ghost" size="sm">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Query Display */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 mb-3">
            <Brain className="h-5 w-5 text-blue-600" />
            <span className="text-small text-blue-600 font-medium">
              {searchMode.toUpperCase()} MODE
            </span>
          </div>
          <h1 className="text-heading-1 mb-2">{query}</h1>
          {intentAnalysis && (
            <div className="flex items-center space-x-4 text-small text-gray-500">
              <span>Intent: {intentAnalysis.primaryIntent}</span>
              <span>Confidence: {Math.round(intentAnalysis.confidence * 100)}%</span>
              <span>Complexity: {intentAnalysis.complexity}</span>
            </div>
          )}
        </div>

        {/* AI Response */}
        <div className="minimal-card p-8 mb-8">
          <div className="flex items-center space-x-2 mb-6">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="text-sm font-medium text-gray-900">AI Response</span>
          </div>
          
          <div className="prose prose-gray max-w-none">
            <div className="text-body leading-relaxed whitespace-pre-wrap">
              {response.content}
            </div>
          </div>

          {/* Reasoning */}
          {response.reasoning && response.reasoning.length > 0 && (
            <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center space-x-2 mb-4">
                <Lightbulb className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">AI Reasoning</span>
              </div>
              <div className="space-y-3">
                {response.reasoning.map((step, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
                      {index + 1}
                    </div>
                    <p className="text-sm text-blue-900 leading-relaxed">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sources */}
        {response.sources && response.sources.length > 0 && (
          <div className="minimal-card p-6 mb-8">
            <h3 className="text-heading-3 mb-4">Sources</h3>
            <div className="grid gap-4">
              {response.sources.map((source, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 mb-1">{source.title}</h4>
                      <p className="text-sm text-gray-600 mb-2">{source.description}</p>
                      <div className="flex items-center space-x-3 text-xs text-gray-500">
                        <span>{source.domain}</span>
                        {source.date && <span>{new Date(source.date).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => window.open(source.url, '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Smart Suggestions */}
        {searchPrediction && searchPrediction.nextLikelyQueries.length > 0 && (
          <div className="minimal-card p-6">
            <h3 className="text-heading-3 mb-4">Continue exploring</h3>
            <div className="grid gap-3">
              {searchPrediction.nextLikelyQueries.slice(0, 3).map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => onNewSearch(suggestion)}
                  className="text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-blue-300 transition-all duration-200 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-body group-hover:text-blue-600">{suggestion}</span>
                    <ArrowLeft className="h-4 w-4 text-gray-400 group-hover:text-blue-600 transform rotate-180" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}