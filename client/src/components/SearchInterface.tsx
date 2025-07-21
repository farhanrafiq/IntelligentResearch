import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Microscope, List, Baby, Mic, Send } from "lucide-react";

interface SearchInterfaceProps {
  searchMode: "research" | "summary" | "eli5";
  setSearchMode: (mode: "research" | "summary" | "eli5") => void;
  onVoiceSearch: () => void;
  onSearch: (query: string) => void;
}

export default function SearchInterface({ 
  searchMode, 
  setSearchMode, 
  onVoiceSearch, 
  onSearch 
}: SearchInterfaceProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const suggestions = [
    "Latest AI breakthroughs",
    "Climate solutions 2024", 
    "Web development trends"
  ];

  return (
    <div className="p-6 border-b border-white/10 glass-morphism">
      <div className="max-w-4xl mx-auto">
        {/* Mode Selection */}
        <div className="flex items-center space-x-4 mb-6">
          <Button
            variant={searchMode === "research" ? "default" : "ghost"}
            onClick={() => setSearchMode("research")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "research" 
                ? "border border-neon-cyan text-neon-cyan shadow-neon" 
                : "hover:border-neon-cyan hover:text-neon-cyan"
            }`}
          >
            <Microscope className="mr-2 h-4 w-4" />
            Research
          </Button>
          
          <Button
            variant={searchMode === "summary" ? "default" : "ghost"}
            onClick={() => setSearchMode("summary")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "summary" 
                ? "border border-neon-purple text-neon-purple shadow-purple-glow" 
                : "hover:border-neon-purple hover:text-neon-purple"
            }`}
          >
            <List className="mr-2 h-4 w-4" />
            Summary
          </Button>
          
          <Button
            variant={searchMode === "eli5" ? "default" : "ghost"}
            onClick={() => setSearchMode("eli5")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "eli5" 
                ? "border border-neon-green text-neon-green shadow-green-glow" 
                : "hover:border-neon-green hover:text-neon-green"
            }`}
          >
            <Baby className="mr-2 h-4 w-4" />
            ELI5
          </Button>
          
          <Button
            variant="ghost"
            onClick={onVoiceSearch}
            className="px-4 py-2 rounded-lg glass-morphism hover:border-yellow-400 hover:text-yellow-400 transition-all duration-300"
          >
            <Mic className="mr-2 h-4 w-4" />
            Voice
          </Button>
        </div>
        
        {/* Search Input */}
        <form onSubmit={handleSubmit} className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 rounded-xl blur-xl opacity-60 animate-glow"></div>
          <div className="relative glass-morphism rounded-xl border border-neon-cyan/50 shadow-neon">
            <div className="flex items-center p-4">
              <Search className="text-neon-cyan text-lg mr-4" />
              <Input
                type="text"
                placeholder="Ask me anything... (e.g., 'Explain quantum computing in simple terms')"
                className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none text-lg border-none focus:ring-0"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Button
                type="submit"
                className="ml-4 px-6 py-2 bg-gradient-to-r from-neon-cyan to-neon-purple rounded-lg hover:shadow-neon-lg transition-all duration-300 font-medium"
              >
                <Send className="mr-2 h-4 w-4" />
                Ask
              </Button>
            </div>
          </div>
        </form>
        
        {/* Quick Suggestions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="text-sm text-gray-400">Try asking:</span>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              variant="ghost"
              size="sm"
              onClick={() => setQuery(suggestion)}
              className="px-3 py-1 text-sm glass-morphism rounded-full hover:border-neon-cyan hover:text-neon-cyan transition-all duration-300"
            >
              {suggestion}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
