import { useState } from "react";
import MinimalSearchInterface from "@/components/MinimalSearchInterface";
import MinimalResponseArea from "@/components/MinimalResponseArea";
import VoiceSearch from "@/components/VoiceSearch";

interface SearchOptions {
  mode: "research" | "summary" | "eli5";
  aiModel: string;
  thinkingEnabled: boolean;
  searchSources: number;
  agentRole: string;
}

export default function Home() {
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>("");
  const [currentOptions, setCurrentOptions] = useState<SearchOptions>({
    mode: "research",
    aiModel: "gpt-4o",
    thinkingEnabled: true,
    searchSources: 10,
    agentRole: "researcher"
  });
  const [showResults, setShowResults] = useState(false);

  const handleSearch = (query: string, options: SearchOptions) => {
    setCurrentQuery(query);
    setCurrentOptions(options);
    setShowResults(true);
  };

  const handleBackToSearch = () => {
    setShowResults(false);
    setCurrentQuery("");
  };

  const handleNewSearch = (query: string, options: SearchOptions) => {
    setCurrentQuery(query);
    setCurrentOptions(options);
    // Results page will automatically update with new query
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Show search interface or results */}
      {!showResults ? (
        <MinimalSearchInterface
          onSearch={handleSearch}
          onVoiceSearch={() => setVoiceSearchOpen(true)}
          searchMode={currentOptions.mode}
          setSearchMode={(mode) => setCurrentOptions({...currentOptions, mode})}
        />
      ) : (
        <MinimalResponseArea
          query={currentQuery}
          searchMode={currentOptions.mode}
          aiModel={currentOptions.aiModel}
          onBack={handleBackToSearch}
          onNewSearch={handleNewSearch}
        />
      )}

      {/* Voice Search Modal */}
      <VoiceSearch
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onResult={(query) => {
          handleSearch(query, currentOptions);
          setVoiceSearchOpen(false);
        }}
      />
    </div>
  );
}