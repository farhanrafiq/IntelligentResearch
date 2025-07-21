import { useState } from "react";
import MinimalSearchInterface from "@/components/MinimalSearchInterface";
import MinimalResponseArea from "@/components/MinimalResponseArea";
import VoiceSearch from "@/components/VoiceSearch";

export default function Home() {
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>("");
  const [searchMode, setSearchMode] = useState<"research" | "summary" | "eli5">("research");
  const [aiModel, setAiModel] = useState<"gpt-4o" | "claude" | "deepseek">("gpt-4o");
  const [showResults, setShowResults] = useState(false);

  const handleSearch = (query: string) => {
    setCurrentQuery(query);
    setShowResults(true);
  };

  const handleBackToSearch = () => {
    setShowResults(false);
    setCurrentQuery("");
  };

  const handleNewSearch = (query: string) => {
    setCurrentQuery(query);
    // Results page will automatically update with new query
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Show search interface or results */}
      {!showResults ? (
        <MinimalSearchInterface
          onSearch={handleSearch}
          onVoiceSearch={() => setVoiceSearchOpen(true)}
          searchMode={searchMode}
          setSearchMode={setSearchMode}
        />
      ) : (
        <MinimalResponseArea
          query={currentQuery}
          searchMode={searchMode}
          aiModel={aiModel}
          onBack={handleBackToSearch}
          onNewSearch={handleNewSearch}
        />
      )}

      {/* Voice Search Modal */}
      <VoiceSearch
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onResult={(query) => {
          handleSearch(query);
          setVoiceSearchOpen(false);
        }}
      />
    </div>
  );
}