import { useState } from "react";
import { Search, Mic, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AIModelSelector from "./AIModelSelector";
import RoleSelector from "./RoleSelector";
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
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-4xl space-y-8">
        {/* Logo and Title */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <img 
              src={logoUrl} 
              alt="OmniMind OS" 
              className="h-16 w-16 object-contain"
            />
            <h1 className="text-4xl font-light text-gray-800">
              OmniMind OS
            </h1>
          </div>
          <p className="text-lg text-gray-600">
            Revolutionary AI research assistant with unmatched capabilities
          </p>
        </div>

        {/* Search Form */}
        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-6 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Main Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  type="text"
                  placeholder="Ask anything... OmniMind OS will research, analyze, and provide unmatched insights"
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
              <div className="flex gap-3">
                {["research", "summary", "eli5"].map((mode) => (
                  <Button
                    key={mode}
                    type="button"
                    variant={searchMode === mode ? "default" : "outline"}
                    onClick={() => setSearchMode(mode as any)}
                    className="flex-1 h-12 relative"
                  >
                    <div className="text-center">
                      <div className="font-medium capitalize">{mode}</div>
                      {searchMode === mode && (
                        <div className="text-xs mt-1 opacity-80">
                          {getModeDescription(mode).slice(0, 50)}...
                        </div>
                      )}
                    </div>
                  </Button>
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
              <Button
                type="submit"
                disabled={!query.trim()}
                className="w-full h-12 text-lg"
              >
                <Search className="h-5 w-5 mr-2" />
                Search with AI
              </Button>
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
  );
}