import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { apiRequest } from "@/lib/queryClient";
import { downloadPDF } from "@/lib/pdf-utils";
import { useToast } from "@/hooks/use-toast";
import IntentPrediction from "@/components/IntentPrediction";
import { Copy, Download, Bookmark, ExternalLink, Bot, Lightbulb, Image, Video } from "lucide-react";
import type { AIResponse, SearchSource } from "@shared/schema";
import type { IntentAnalysis, SearchPrediction } from "@shared/intent-schema";

interface ResponseAreaProps {
  query: string;
  searchMode: "research" | "summary" | "eli5";
  aiModel: "gpt-4o" | "claude" | "deepseek";
  onNewSearch?: (query: string) => void;
}

export default function ResponseArea({ query, searchMode, aiModel, onNewSearch }: ResponseAreaProps) {
  const [searchResponse, setSearchResponse] = useState<AIResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [intentAnalysis, setIntentAnalysis] = useState<IntentAnalysis | null>(null);
  const [searchPrediction, setSearchPrediction] = useState<SearchPrediction | null>(null);
  const [generatedImage, setGeneratedImage] = useState<any>(null);
  const { toast } = useToast();

  const { data: history } = useQuery({
    queryKey: ['/api/history'],
    enabled: !query, // Only fetch when no active search
  });

  useEffect(() => {
    if (query) {
      handleSearch();
    }
  }, [query, searchMode, aiModel]);

  const handleSearch = async () => {
    setIsSearching(true);
    setSearchResponse(null);
    setIntentAnalysis(null);
    setSearchPrediction(null);
    setGeneratedImage(null);

    try {
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const response = await apiRequest("POST", "/api/ask", {
        query,
        mode: searchMode,
        aiModel,
        sessionId,
        userId: 1 // Mock user ID for demo
      });

      const data = await response.json();
      setSearchResponse(data.response);
      setIntentAnalysis(data.intentAnalysis);
      setSearchPrediction(data.searchPrediction);
      setGeneratedImage(data.generatedImage);
    } catch (error) {
      toast({
        title: "Search Failed",
        description: error instanceof Error ? error.message : "An error occurred during search",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleCopy = async () => {
    if (searchResponse) {
      await navigator.clipboard.writeText(searchResponse.content);
      toast({
        title: "Copied to clipboard",
        description: "Response has been copied to your clipboard",
      });
    }
  };

  const handleDownloadPDF = () => {
    if (searchResponse && query) {
      downloadPDF({
        query,
        response: searchResponse.content,
        sources: searchResponse.sources,
        mode: searchMode,
        model: aiModel,
      });
    }
  };

  const handleBookmark = () => {
    // TODO: Implement bookmark functionality
    toast({
      title: "Bookmarked",
      description: "Response has been saved to your bookmarks",
    });
  };

  if (!query && !searchResponse) {
    return (
      <div className="flex-1 p-6 overflow-y-auto scrollbar-hidden">
        <div className="max-w-4xl mx-auto">
          <WelcomeState />
        </div>
      </div>
    );
  }

  if (isSearching) {
    return (
      <div className="flex-1 p-6 overflow-y-auto scrollbar-hidden">
        <div className="max-w-4xl mx-auto">
          <LoadingState />
        </div>
      </div>
    );
  }

  if (searchResponse) {
    return (
      <div className="flex-1 p-6 overflow-y-auto scrollbar-hidden">
        <div className="max-w-4xl mx-auto space-y-6">
          <IntentPrediction
            intentAnalysis={intentAnalysis}
            searchPrediction={searchPrediction}
            onSuggestedSearch={onNewSearch || (() => {})}
          />
          <ResponseDisplay
            query={query}
            response={searchResponse}
            searchMode={searchMode}
            generatedImage={generatedImage}
            onCopy={handleCopy}
            onDownload={handleDownloadPDF}
            onBookmark={handleBookmark}
          />
        </div>
      </div>
    );
  }

  return null;
}

function WelcomeState() {
  return (
    <div className="text-center py-16">
      <div className="relative mx-auto w-32 h-32 mb-8">
        <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-neon-cyan/20 to-neon-purple/20 animate-float"></div>
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-neon-cyan/20 to-neon-purple/20 animate-pulse"></div>
      </div>
      
      <h2 className="text-3xl font-bold mb-4 neon-text">Welcome to QuantaFONS AI</h2>
<p className="text-gray-400 text-lg mb-8">
        Revolutionary real-time search platform with AI intent prediction, collaborative rooms, voice search, AR/VR interface, and enterprise automation
      </p>
      
      <div className="grid md:grid-cols-3 gap-6 mt-12">
        <div className="glass-morphism rounded-xl p-6 hover:shadow-neon transition-all duration-300 group">
          <Bot className="mx-auto text-3xl text-neon-cyan mb-4 group-hover:animate-pulse h-8 w-8" />
          <h3 className="font-semibold mb-2">AI-Powered Analysis</h3>
          <p className="text-gray-400 text-sm">Advanced reasoning with multiple AI models for comprehensive insights.</p>
        </div>
        
        <div className="glass-morphism rounded-xl p-6 hover:shadow-purple-glow transition-all duration-300 group">
          <ExternalLink className="mx-auto text-3xl text-neon-purple mb-4 group-hover:animate-pulse h-8 w-8" />
          <h3 className="font-semibold mb-2">Verified Sources</h3>
          <p className="text-gray-400 text-sm">Real-time web search with credible source citations and links.</p>
        </div>
        
        <div className="glass-morphism rounded-xl p-6 hover:shadow-green-glow transition-all duration-300 group">
          <Bookmark className="mx-auto text-3xl text-neon-green mb-4 group-hover:animate-pulse h-8 w-8" />
          <h3 className="font-semibold mb-2">Smart History</h3>
          <p className="text-gray-400 text-sm">Intelligent search history with context-aware suggestions.</p>
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="glass-morphism rounded-xl p-8">
      <div className="flex items-center space-x-4">
        <LoadingSpinner />
        <div>
          <p className="font-medium">Analyzing your question...</p>
          <p className="text-sm text-gray-400">Searching the web for relevant information</p>
        </div>
      </div>
      
      <div className="mt-6 space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 bg-neon-cyan rounded-full shadow-neon"></div>
          <span className="text-sm">Web search completed</span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 border-2 border-neon-purple rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-400">Processing with AI model...</span>
        </div>
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 border-2 border-gray-500 rounded-full"></div>
          <span className="text-sm text-gray-500">Formatting response</span>
        </div>
      </div>
    </div>
  );
}

function ResponseDisplay({ 
  query, 
  response, 
  searchMode, 
  generatedImage,
  onCopy, 
  onDownload, 
  onBookmark 
}: {
  query: string;
  response: AIResponse;
  searchMode: string;
  generatedImage?: any;
  onCopy: () => void;
  onDownload: () => void;
  onBookmark: () => void;
}) {
  const getModeColor = (mode: string) => {
    switch (mode) {
      case "research": return "neon-cyan";
      case "summary": return "neon-purple";
      case "eli5": return "neon-green";
      default: return "neon-cyan";
    }
  };

  const followUpQuestions = [
    "How do quantum computers work?",
    "Quantum vs classical computing comparison",
    "Investment opportunities in quantum tech"
  ];

  return (
    <div className="glass-morphism rounded-xl p-6 border border-neon-cyan/30">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Bot className="text-neon-cyan h-5 w-5" />
          <span className="font-semibold">QuantaFONS AI Response</span>
          <span className={`px-2 py-1 text-xs bg-${getModeColor(searchMode)}/20 text-${getModeColor(searchMode)} rounded-full`}>
            {searchMode.charAt(0).toUpperCase() + searchMode.slice(1)} Mode
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCopy}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Copy className="h-4 w-4 text-gray-400 hover:text-white" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDownload}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Download className="h-4 w-4 text-gray-400 hover:text-white" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onBookmark}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Bookmark className="h-4 w-4 text-gray-400 hover:text-neon-purple" />
          </Button>
        </div>
      </div>
      
      {/* Answer Content */}
      <div className="prose prose-invert max-w-none">
        <div className="text-gray-300 leading-relaxed whitespace-pre-wrap">
          {response.content}
        </div>
        
        {response.reasoning && response.reasoning.length > 0 && (
          <div className="mt-6 p-4 glass-morphism rounded-lg border border-neon-green/30">
            <h4 className="text-sm font-medium text-neon-green mb-2 flex items-center">
              <Lightbulb className="mr-2 h-4 w-4" />
              Agent Reasoning Breakdown
            </h4>
            <div className="space-y-2 text-sm text-gray-400">
              {response.reasoning.map((step, index) => (
                <div key={index}>
                  {index + 1}. <strong>{step}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Generated Visual Content */}
        {generatedImage && (
          <div className="mt-6 p-4 glass-morphism rounded-lg border border-yellow-500/30">
            <h4 className="text-sm font-medium text-yellow-400 mb-3 flex items-center">
              <Image className="mr-2 h-4 w-4" />
              AI-Generated Visualization
            </h4>
            <div className="relative">
              <img 
                src={generatedImage.url} 
                alt="AI Generated Content"
                className="w-full rounded-lg border border-white/10"
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2 bg-black/50 hover:bg-black/70"
                onClick={() => window.open(generatedImage.url, '_blank')}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>
            {generatedImage.revisedPrompt && (
              <p className="text-xs text-gray-400 mt-2">
                Enhanced prompt: {generatedImage.revisedPrompt}
              </p>
            )}
          </div>
        )}
      </div>
      
      {/* Source Citations */}
      {response.sources && response.sources.length > 0 && (
        <div className="mt-6 pt-6 border-t border-white/10">
          <h4 className="text-sm font-semibold text-gray-300 mb-3 flex items-center">
            <ExternalLink className="mr-2 h-4 w-4 text-neon-purple" />
            Sources & Citations
          </h4>
          <div className="grid gap-3">
            {response.sources.map((source, index) => (
              <a
                key={index}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-3 glass-morphism rounded-lg hover:border-neon-purple hover:shadow-purple-glow transition-all duration-300 group"
              >
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-lg flex items-center justify-center text-white text-xs font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-medium text-white group-hover:text-neon-purple transition-colors">
                      {source.title}
                    </h5>
                    <p className="text-sm text-gray-400 mt-1">{source.description}</p>
                    <div className="flex items-center space-x-4 mt-2">
                      <span className="text-xs text-neon-cyan">{source.domain}</span>
                      {source.date && (
                        <span className="text-xs text-gray-500">{source.date}</span>
                      )}
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
      
      {/* Follow-up Suggestions */}
      <div className="mt-6 pt-6 border-t border-white/10">
        <h4 className="text-sm font-semibold text-gray-300 mb-3">Related Questions</h4>
        <div className="flex flex-wrap gap-2">
          {followUpQuestions.map((question) => (
            <Button
              key={question}
              variant="ghost"
              size="sm"
              className="px-3 py-2 text-sm glass-morphism rounded-lg hover:border-neon-green hover:text-neon-green transition-all duration-300"
            >
              {question}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
