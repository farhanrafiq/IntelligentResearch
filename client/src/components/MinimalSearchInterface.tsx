import { useState, useRef } from "react";
import { Search, Mic, Settings, Sparkles, Upload, X } from "lucide-react";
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
  onFileUpload?: (file: File) => void;
  searchMode: "research" | "summary" | "eli5" | "normal";
  setSearchMode: (mode: "research" | "summary" | "eli5" | "normal") => void;
}

interface SearchOptions {
  mode: "research" | "summary" | "eli5" | "normal";
  aiModel: string;
  thinkingEnabled: boolean;
  searchSources: number;
  agentRole: string;
}

export default function MinimalSearchInterface({
  onSearch,
  onVoiceSearch,
  onFileUpload,
  searchMode,
  setSearchMode
}: MinimalSearchInterfaceProps) {
  const [query, setQuery] = useState("");
  const [aiModel, setAiModel] = useState("qf-core-engine");
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [searchSources, setSearchSources] = useState(10);
  const [agentRole, setAgentRole] = useState("researcher");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uploadingFile, setUploadingFile] = useState<{ file: File; progress: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [actualSearchMode, setActualSearchMode] = useState<"research" | "summary" | "eli5" | "normal">("normal");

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

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onFileUpload) {
      // Set uploading state with file info
      setUploadingFile({ file, progress: 0 });
      
      try {
        // Call the upload function
        await onFileUpload(file);
        
        // Clear the uploading state after successful upload
        setTimeout(() => {
          setUploadingFile(null);
        }, 1000);
      } catch (error) {
        console.error("File upload error:", error);
        setUploadingFile(null);
      }
    }
    // Reset the input
    if (e.target) {
      e.target.value = '';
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
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 sm:p-6 relative">
      {/* Google Login Button */}
      <div className="absolute top-4 right-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.location.href = '/api/auth/google'}
          className="p-2"
          title="Sign in with Google"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        </Button>
      </div>
      
      <div className="w-full max-w-4xl space-y-8">
        {/* Logo and Title */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <img 
              src={logoUrl} 
              alt="QuantaFONS AI" 
              className="h-12 w-12 sm:h-16 sm:w-16 object-contain"
            />
            <h1 className="text-2xl sm:text-4xl font-light text-gray-800">
              QuantaFONS AI
            </h1>
          </div>
          <p className="text-base sm:text-lg text-gray-600">
            Revolutionary AI research assistant with unmatched capabilities
          </p>
        </div>

        {/* Search Form */}
        <Card className="shadow-sm border-gray-200">
          <CardContent className="p-6 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* File Upload Thumbnail */}
              {uploadingFile && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center gap-3">
                  <div className="flex-shrink-0">
                    {uploadingFile.file.type.startsWith('image/') ? (
                      <img 
                        src={URL.createObjectURL(uploadingFile.file)} 
                        alt="Upload preview" 
                        className="h-12 w-12 object-cover rounded"
                      />
                    ) : (
                      <div className="h-12 w-12 bg-gray-200 rounded flex items-center justify-center">
                        <Upload className="h-6 w-6 text-gray-500" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {uploadingFile.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(uploadingFile.file.size / 1024 / 1024).toFixed(2)} MB • Uploading...
                    </p>
                    <div className="mt-1 w-full bg-gray-200 rounded-full h-1">
                      <div 
                        className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                        style={{ width: `${uploadingFile.progress}%` }}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setUploadingFile(null)}
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* Main Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  type="text"
                  placeholder={uploadingFile ? "Add context to your file..." : "Ask anything..."}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-10 pr-36 h-12 sm:h-14 text-base sm:text-lg border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    disabled={!query.trim()}
                    className="h-9 w-9 sm:h-10 sm:w-10 p-0 hover:bg-gray-100"
                    title="Search"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                  <div className="w-px h-6 bg-gray-200" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 w-9 sm:h-10 sm:w-10 p-0"
                    title="Upload any file for AI interpretation"
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onVoiceSearch}
                    className="h-9 w-9 sm:h-10 sm:w-10 p-0"
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="h-9 w-9 sm:h-10 sm:w-10 p-0"
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="*/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {/* Search Mode Selection */}
              <div className="flex gap-2">
                {["research", "summary", "eli5"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSearchMode(searchMode === mode ? "normal" as any : mode as any)}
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
              {searchMode === "normal" && (
                <p className="text-xs text-gray-500 text-center">Normal mode - Click a button above for specialized responses</p>
              )}

              {/* AI Model Selection (Compact) */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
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
                
                <div className="flex items-center gap-2 self-end sm:self-center">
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
                className="w-full h-12 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <Search className="h-5 w-5" />
                Search with AI
              </button>
            </form>

            {/* Advanced Options */}
            {showAdvanced && (
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-2 sticky top-0 bg-white pb-2">
                  <h3 className="text-sm font-medium text-gray-700">Advanced Settings</h3>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => setShowAdvanced(false)}
                    className="h-8 px-3 text-xs bg-gray-900 hover:bg-gray-800 text-white"
                  >
                    <X className="h-3 w-3 mr-1" />
                    Back
                  </Button>
                </div>
                <div className="max-h-96 overflow-y-auto space-y-4 pr-1">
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