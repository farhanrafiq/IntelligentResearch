import { useState } from "react";
import SearchInterface from "@/components/SearchInterface";
import ResponseArea from "@/components/ResponseArea";
import Sidebar from "@/components/Sidebar";
import VoiceSearch from "@/components/VoiceSearch";
import AdvancedFeatures from "@/components/AdvancedFeatures";
import SearchModes from "@/components/SearchModes";
import { useWebSocket } from "@/hooks/use-websocket";
import { Button } from "@/components/ui/button";
import { Menu, Settings, User, Palette, Layers, Bot } from "lucide-react";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>("");
  const [searchMode, setSearchMode] = useState<"research" | "summary" | "eli5">("research");
  const [aiModel, setAiModel] = useState<"gpt-4o" | "claude" | "deepseek">("gpt-4o");
  const [showAdvancedFeatures, setShowAdvancedFeatures] = useState(false);
  const [showSearchModes, setShowSearchModes] = useState(false);
  const [activeFeature, setActiveFeature] = useState<string | null>(null);
  
  const { isConnected, sendMessage } = useWebSocket();

  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-x-hidden">
      {/* Background Elements */}
      <div className="fixed inset-0 z-0">
        {/* Futuristic grid pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" fill="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#00D2FF" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)"/>
          </svg>
        </div>
        
        {/* Animated background elements */}
        <div className="absolute top-20 left-10 w-2 h-2 bg-neon-cyan rounded-full animate-pulse"></div>
        <div className="absolute top-40 right-20 w-1 h-1 bg-neon-purple rounded-full animate-pulse"></div>
        <div className="absolute bottom-32 left-1/4 w-1.5 h-1.5 bg-neon-green rounded-full animate-pulse"></div>
        <div className="absolute top-1/2 right-1/3 w-1 h-1 bg-neon-cyan rounded-full animate-pulse"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 glass-morphism">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-neon-cyan to-neon-purple rounded-lg flex items-center justify-center shadow-neon">
                <span className="text-white text-lg font-bold">🧠</span>
              </div>
              <h1 className="text-xl font-bold neon-text">QuantaFONS AI</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSearchModes(!showSearchModes)}
                className={`p-2 rounded-lg glass-morphism transition-all duration-300 ${
                  showSearchModes ? 'shadow-purple-glow border-neon-purple' : 'hover:shadow-purple-glow'
                }`}
              >
                <Bot className="h-4 w-4 text-gray-300 hover:text-neon-purple" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAdvancedFeatures(!showAdvancedFeatures)}
                className={`p-2 rounded-lg glass-morphism transition-all duration-300 ${
                  showAdvancedFeatures ? 'shadow-cyan-glow border-neon-cyan' : 'hover:shadow-cyan-glow'
                }`}
              >
                <Layers className="h-4 w-4 text-gray-300 hover:text-neon-cyan" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="p-2 rounded-lg glass-morphism hover:shadow-purple-glow transition-all duration-300"
              >
                <Palette className="h-4 w-4 text-gray-300 hover:text-neon-purple" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="p-2 rounded-lg glass-morphism hover:shadow-neon transition-all duration-300"
              >
                <Settings className="h-4 w-4 text-gray-300 hover:text-neon-cyan" />
              </Button>
              
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-neon-green to-neon-cyan flex items-center justify-center cursor-pointer hover:shadow-green-glow transition-all duration-300">
                <User className="h-4 w-4 text-white" />
              </div>
            </div>

          </div>
        </div>
      </header>

      <div className="flex min-h-screen relative z-10">
        {/* Sidebar */}
        <Sidebar 
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          searchMode={searchMode}
          setSearchMode={setSearchMode}
          aiModel={aiModel}
          setAiModel={setAiModel}
        />

        {/* Advanced Features Panel */}
        {showAdvancedFeatures && (
          <div className="border-b border-white/10 p-6 bg-slate-900/30">
            <AdvancedFeatures onFeatureSelect={setActiveFeature} />
          </div>
        )}

        {/* Search Modes Panel */}
        {showSearchModes && (
          <div className="border-b border-white/10 p-6 bg-slate-900/30">
            <SearchModes 
              currentMode={searchMode}
              onModeChange={setSearchMode}
            />
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 flex flex-col">
          <SearchInterface 
            searchMode={searchMode}
            setSearchMode={setSearchMode}
            onVoiceSearch={() => setVoiceSearchOpen(true)}
            onSearch={setCurrentQuery}
          />
          
          <ResponseArea 
            query={currentQuery}
            searchMode={searchMode}
            aiModel={aiModel}
            onNewSearch={setCurrentQuery}
          />
        </main>
      </div>

      {/* Mobile Controls */}
      <Button
        className="fixed bottom-6 left-6 w-12 h-12 bg-gradient-to-r from-neon-cyan to-neon-purple rounded-full shadow-neon-lg lg:hidden z-50"
        onClick={() => setSidebarOpen(true)}
      >
        <Menu className="h-6 w-6 text-white" />
      </Button>

      {/* Voice Search Modal */}
      <VoiceSearch
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onResult={setCurrentQuery}
      />
    </div>
  );
}
