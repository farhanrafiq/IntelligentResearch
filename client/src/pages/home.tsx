import { useState } from "react";
import MinimalSearchInterface from "@/components/MinimalSearchInterface";
import ContinuousChatInterface from "@/components/ContinuousChatInterface";
import MinimalResponseArea from "@/components/MinimalResponseArea";
import VoiceSearch from "@/components/VoiceSearch";

interface SearchOptions {
  mode: "research" | "summary" | "eli5" | "normal";
  aiModel: string;
  thinkingEnabled: boolean;
  searchSources: number;
  agentRole: string;
}

export default function Home() {
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>("");
  const [currentOptions, setCurrentOptions] = useState<SearchOptions>({
    mode: "normal",
    aiModel: "qf-core-engine",
    thinkingEnabled: true,
    searchSources: 10,
    agentRole: "researcher"
  });
  const [showResults, setShowResults] = useState(false);
  const [useContinuousChat, setUseContinuousChat] = useState(true); // New continuous chat mode

  const handleSearch = async (query: string, options: SearchOptions, previousContext?: string): Promise<string> => {
    setCurrentQuery(query);
    setCurrentOptions(options);
    
    // Call the API and return the response
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query,
          ...options,
          previousContext // Include context for QF Core Engine
        }),
      });
      
      if (!response.ok) throw new Error("Failed to get response");
      
      const data = await response.json();
      return data.response.content;
    } catch (error) {
      console.error("Search error:", error);
      throw error;
    }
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

  const handleFileUpload = async (file: File): Promise<void> => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("File upload failed");
      }

      const analysis = await response.json();
      
      // Use the file analysis as a search query
      const fileQuery = `Analyze and explain this ${analysis.fileType}: ${analysis.summary}`;
      await handleSearch(fileQuery, currentOptions);
    } catch (error) {
      console.error("File upload error:", error);
      throw error; // Re-throw to handle in the component
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Use continuous chat interface */}
      {useContinuousChat ? (
        <ContinuousChatInterface
          onSearch={handleSearch}
          onVoiceSearch={() => setVoiceSearchOpen(true)}
          onFileUpload={handleFileUpload}
        />
      ) : (
        <>
          {/* Show search interface or results */}
          {!showResults ? (
            <MinimalSearchInterface
              onSearch={handleSearch}
              onVoiceSearch={() => setVoiceSearchOpen(true)}
              onFileUpload={handleFileUpload}
              searchMode={currentOptions.mode}
              setSearchMode={(mode: "research" | "summary" | "eli5" | "normal") => setCurrentOptions({...currentOptions, mode})}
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
        </>
      )}

      {/* Voice Search Modal */}
      <VoiceSearch
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onResult={(query) => {
          if (useContinuousChat) {
            // For continuous chat, we'll need to handle this differently
            // The ContinuousChatInterface will handle the search
            setVoiceSearchOpen(false);
          } else {
            handleSearch(query, currentOptions);
            setVoiceSearchOpen(false);
          }
        }}
      />
    </div>
  );
}