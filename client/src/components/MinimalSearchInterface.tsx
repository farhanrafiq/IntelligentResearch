import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Search, Mic, Settings, Sparkles } from "lucide-react";
import logoPath from "@assets/logo qf_1753103354193.png";

interface MinimalSearchInterfaceProps {
  onSearch: (query: string) => void;
  onVoiceSearch: () => void;
  searchMode: "research" | "summary" | "eli5";
  setSearchMode: (mode: "research" | "summary" | "eli5") => void;
}

export default function MinimalSearchInterface({
  onSearch,
  onVoiceSearch,
  searchMode,
  setSearchMode
}: MinimalSearchInterfaceProps) {
  const [query, setQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setIsTyping(e.target.value.length > 0);
  };

  const modes = [
    { id: "research", label: "Research", icon: "🔍" },
    { id: "summary", label: "Summary", icon: "📋" },
    { id: "eli5", label: "Simple", icon: "💡" }
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white px-4">
      {/* Logo and Title */}
      <div className="mb-16 text-center animate-fade-in">
        <div className="mb-6">
          <img 
            src={logoPath} 
            alt="QuantaFONS" 
            className="w-16 h-16 mx-auto opacity-90"
          />
        </div>
        <h1 className="text-heading-1 mb-2">QuantaFONS AI</h1>
        <p className="text-muted max-w-md mx-auto">
          Ask anything. Get intelligent, comprehensive answers powered by advanced AI.
        </p>
      </div>

      {/* Search Form */}
      <div className="w-full max-w-2xl animate-slide-up">
        <form onSubmit={handleSubmit} className="relative">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={handleInputChange}
              placeholder="Ask QuantaFONS anything..."
              className="w-full pl-12 pr-24 py-4 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:outline-none transition-all duration-200 shadow-sm hover:shadow-md focus:shadow-lg"
            />
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
              <Button
                type="button"
                onClick={onVoiceSearch}
                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                variant="ghost"
              >
                <Mic className="h-5 w-5" />
              </Button>
              {query.trim() && (
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 animate-scale"
                >
                  <Search className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </form>

        {/* Search Modes */}
        <div className="mt-6 flex justify-center">
          <div className="flex items-center space-x-1 bg-gray-100 rounded-xl p-1">
            {modes.map((mode) => (
              <button
                key={mode.id}
                onClick={() => setSearchMode(mode.id as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  searchMode === mode.id
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }`}
              >
                <span className="mr-2">{mode.icon}</span>
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        {!isTyping && (
          <div className="mt-8 animate-fade-in">
            <p className="text-small text-center mb-4">Try asking about:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                "Latest developments in AI technology",
                "How quantum computing works",
                "Best practices for sustainable living",
                "Overview of space exploration missions"
              ].map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setQuery(suggestion);
                    setIsTyping(true);
                  }}
                  className="text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg text-sm text-gray-700 transition-all duration-200 hover:shadow-sm"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Features hint */}
      <div className="mt-16 text-center animate-fade-in">
        <div className="flex items-center justify-center space-x-6 text-small text-gray-400">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4" />
            <span>AI-Powered</span>
          </div>
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4" />
            <span>Real-time Search</span>
          </div>
          <div className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Customizable</span>
          </div>
        </div>
      </div>
    </div>
  );
}