import { useState } from "react";
import { Search, Mic, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AIModelSelector from "./AIModelSelector";
import RoleSelector from "./RoleSelector";
import UserProfile from "./UserProfile";
import logoUrl from "@assets/logo qf_1753103354193.png";

interface MinimalSearchInterfaceProps {
  onSearch: (query: string, options: SearchOptions) => void;
  onVoiceSearch: () => void;
  searchMode: "research" | "summary" | "eli5";
  setSearchMode: (mode: "research" | "summary" | "eli5") => void;
}

interface SearchOptions {
  mode: "research" | "summary" | "eli5";
  aiModel: string;
  thinkingEnabled: boolean;
  searchSources: number;
  agentRole: string;
}

export default function MinimalSearchInterface({
  onSearch,
  onVoiceSearch,
  searchMode,
  setSearchMode
}: MinimalSearchInterfaceProps) {
  const [query, setQuery] = useState("");
  const [aiModel, setAiModel] = useState("gpt-4o");
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [searchSources, setSearchSources] = useState(10);
  const [agentRole, setAgentRole] = useState("researcher");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim(), {
        mode: searchMode,
        aiModel,
        thinkingEnabled,
        searchSources,
        agentRole
      });
    }
  };

  const getModeDescription = (mode: string) => {
    switch (mode) {
      case "research":
        return "Comprehensive analysis with multiple perspectives and detailed citations";
      case "summary":
        return "Concise overview focusing on key points and actionable insights";
      case "eli5":
        return "Simple explanations using analogies and everyday language";
      default:
        return "";
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header with User Profile */}
      <div className="w-full border-b border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="QuantaFONS AI" className="h-8 w-8 object-contain" />
            <div>
              <h1 className="text-xl font-semibold text-gray-900">QuantaFONS AI</h1>
              <p className="text-sm text-gray-600">Revolutionary AI Research Assistant</p>
            </div>
          </div>
          <UserProfile />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-4xl space-y-8">
          {/* Logo and Title */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <img 
                src={logoUrl} 
                alt="QuantaFONS AI" 
                className="h-16 w-16 object-contain"
              />
              <h1 className="text-4xl font-light text-gray-800">
                QuantaFONS AI
              </h1>
            </div>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Revolutionary AI Research Assistant with unmatched capabilities
            </p>
          </div>

          {/* Search Card */}
          <Card className="w-full shadow-sm border border-gray-100">
            <CardContent className="p-6 space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Main Search Input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <Input
                    type="text"
                    placeholder="Ask anything... QuantaFONS AI will research, analyze, and provide unmatched insights"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-10 pr-20 h-14 text-lg border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={onVoiceSearch}
                      className="h-10 w-10 p-0"
                    >
                      <Mic className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAdvanced(!showAdvanced)}
                      className="h-10 w-10 p-0"
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Search Mode Selection */}
                <div className="flex gap-2">
                  {["research", "summary", "eli5"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSearchMode(mode as any)}
                      className={`flex-1 py-3 px-4 text-sm font-medium capitalize rounded-lg transition-colors ${
                        searchMode === mode
                          ? "bg-gray-900 text-white"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                {/* AI Model Selection (Compact) */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AIModelSelector
                      selectedModel={aiModel}
                      onModelChange={setAiModel}
                      thinkingEnabled={thinkingEnabled}
                      onThinkingToggle={setThinkingEnabled}
                      compact={true}
                    />
                    <RoleSelector
                      selectedRole={agentRole}
                      onRoleChange={setAgentRole}
                      compact={true}
                    />
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      {searchSources} sources
                    </Badge>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className="w-full h-12 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="h-5 w-5" />
                  Search with QuantaFONS AI
                </button>
              </form>

              {/* Advanced Options */}
              {showAdvanced && (
                <div className="pt-4 border-t space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <AIModelSelector
                      selectedModel={aiModel}
                      onModelChange={setAiModel}
                      thinkingEnabled={thinkingEnabled}
                      onThinkingToggle={setThinkingEnabled}
                      compact={false}
                    />
                    <RoleSelector
                      selectedRole={agentRole}
                      onRoleChange={setAgentRole}
                      compact={false}
                    />
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <label className="text-sm font-medium">Search Sources:</label>
                    <Select value={searchSources.toString()} onValueChange={(value) => setSearchSources(parseInt(value))}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 sources</SelectItem>
                        <SelectItem value="10">10 sources</SelectItem>
                        <SelectItem value="15">15 sources</SelectItem>
                        <SelectItem value="20">20 sources</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mode Description */}
          <div className="text-center">
            <p className="text-sm text-gray-500 max-w-2xl mx-auto">
              {getModeDescription(searchMode)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}