import { useState, useRef, useEffect } from "react";
import { Search, Mic, Settings, Sparkles, Upload, History, X, ChevronRight, Copy, LogIn, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import AIModelSelector from "./AIModelSelector";
import RoleSelector from "./RoleSelector";
import ExportOptions from "./ExportOptions";
import logoUrl from "@assets/logo qf_1753103354193.png";
import ReactMarkdown from "react-markdown";
import { TrainingStatus } from "./TrainingStatus";

interface SearchOptions {
  mode: "research" | "summary" | "eli5" | "normal";
  aiModel: string;
  thinkingEnabled: boolean;
  searchSources: number;
  agentRole: string;
}

interface ChatMessage {
  id: string;
  query: string;
  response: string;
  mode: string;
  timestamp: Date;
  isLoading?: boolean;
  sources?: any[];
  model?: string;
  conversationHistory?: Array<{query: string, response: string}>;
  thinkingProcess?: string;
  thinkingEnabled?: boolean;
}

interface ContinuousChatInterfaceProps {
  onSearch: (query: string, options: SearchOptions, previousContext?: string) => Promise<string>;
  onVoiceSearch: () => void;
  onFileUpload?: (file: File) => void;
}

export default function ContinuousChatInterface({
  onSearch,
  onVoiceSearch,
  onFileUpload
}: ContinuousChatInterfaceProps) {
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"research" | "summary" | "eli5" | "normal">("normal");
  const [aiModel, setAiModel] = useState("qf-core-engine");
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [searchSources, setSearchSources] = useState(10);
  const [agentRole, setAgentRole] = useState("researcher");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conversationHistory, setConversationHistory] = useState<Array<{query: string, response: string}>>([]);
  const [uploadingFile, setUploadingFile] = useState<{ file: File; progress: number } | null>(null);
  const [historySearchQuery, setHistorySearchQuery] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  useEffect(() => {
    // Load chat history from localStorage but don't display it in the main chat
    const savedHistory = localStorage.getItem('quantafons-chat-history');
    if (savedHistory) {
      const parsed = JSON.parse(savedHistory);
      const allMessages = parsed.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
      // Store history but keep current chat empty
      localStorage.setItem('quantafons-chat-history-all', JSON.stringify(allMessages));
    }
    // Always start with empty chat messages for a fresh session
    setChatMessages([]);
  }, []);

  useEffect(() => {
    // Save chat history to localStorage
    if (chatMessages.length > 0) {
      // Save current chat session
      localStorage.setItem('quantafons-chat-history', JSON.stringify(chatMessages));
      
      // Update all history with conversation context
      const existingHistory = localStorage.getItem('quantafons-chat-history-all');
      const allHistory = existingHistory ? JSON.parse(existingHistory) : [];
      
      // Only save the last message of each conversation to history
      const lastMessage = chatMessages[chatMessages.length - 1];
      if (lastMessage && lastMessage.response && !lastMessage.isLoading) {
        // Enrich the message with full conversation history
        const enrichedMessage = {
          ...lastMessage,
          conversationHistory: conversationHistory
        };
        
        // Check if this message is already in history
        const existingIndex = allHistory.findIndex((h: any) => h.id === lastMessage.id);
        if (existingIndex >= 0) {
          allHistory[existingIndex] = enrichedMessage;
        } else {
          allHistory.push(enrichedMessage);
        }
        
        localStorage.setItem('quantafons-chat-history-all', JSON.stringify(allHistory));
      }
    }
  }, [chatMessages, conversationHistory]);

  useEffect(() => {
    // Scroll to bottom when new messages are added
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const newMessageId = Date.now().toString();
    const newMessage: ChatMessage = {
      id: newMessageId,
      query: query.trim(),
      response: "",
      mode: searchMode,
      timestamp: new Date(),
      isLoading: true,
      thinkingEnabled
    };

    setChatMessages(prev => [...prev, newMessage]);
    setQuery("");

    // Build context from recent conversation
    const recentContext = conversationHistory.slice(-3).map(h => 
      `Previous Q: ${h.query}\nPrevious A: ${h.response.substring(0, 200)}...`
    ).join('\n\n');

    try {
      // Get the full response from API
      const apiResponse = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: query.trim(),
          mode: searchMode,
          aiModel,
          thinkingEnabled,
          searchSources,
          agentRole,
          previousContext: recentContext
        }),
      });
      
      if (!apiResponse.ok) throw new Error("Failed to get response");
      
      const data = await apiResponse.json();
      const fullResponse = data.response.content;
      
      // Extract thinking process if enabled
      let thinkingProcess = "";
      let finalResponse = fullResponse;
      
      if (thinkingEnabled && fullResponse.includes("Let me think about this...")) {
        const thinkingStart = fullResponse.indexOf("Let me think about this...");
        const finalAnswerPatterns = [
          /\n\n(Final answer|Based on|According to|The answer|In conclusion|To summarize|Now,|So,)/i,
          /\n\n[A-Z]/,  // Any paragraph starting with capital letter after thinking
          /\n\n\*\*/,   // Bold text starting new paragraph
        ];
        
        let finalAnswerIndex = -1;
        for (const pattern of finalAnswerPatterns) {
          const match = fullResponse.substring(thinkingStart).search(pattern);
          if (match > 0) {
            finalAnswerIndex = thinkingStart + match;
            break;
          }
        }
        
        if (finalAnswerIndex > thinkingStart) {
          thinkingProcess = fullResponse.substring(thinkingStart, finalAnswerIndex).trim();
          finalResponse = fullResponse.substring(finalAnswerIndex).trim();
        }
      }

      const updatedMessage = {
        ...chatMessages.find(msg => msg.id === newMessageId)!,
        response: finalResponse,
        thinkingProcess,
        isLoading: false,
        conversationHistory: [...conversationHistory, { query: query.trim(), response: finalResponse }],
        sources: data.response.sources
      };

      setChatMessages(prev => prev.map(msg => 
        msg.id === newMessageId 
          ? updatedMessage
          : msg
      ));

      // Update conversation history for context
      setConversationHistory(prev => [...prev, { query: query.trim(), response: finalResponse }].slice(-5));
    } catch (error) {
      setChatMessages(prev => prev.map(msg => 
        msg.id === newMessageId 
          ? { ...msg, response: "An error occurred. Please try again.", isLoading: false }
          : msg
      ));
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
        toast({
          title: "Upload Failed",
          description: "Failed to upload file. Please try again.",
          variant: "destructive",
        });
      }
    }
    // Reset the input
    if (e.target) {
      e.target.value = '';
    }
  };

  const clearHistory = () => {
    setChatMessages([]);
    setConversationHistory([]);
    localStorage.removeItem('quantafons-chat-history');
    localStorage.removeItem('quantafons-chat-history-all');
    toast({
      title: "History Cleared",
      description: "Your search history has been cleared",
    });
  };

  // Load all history for the history panel
  const getAllHistoryMessages = (): ChatMessage[] => {
    const allHistory = localStorage.getItem('quantafons-chat-history-all');
    if (allHistory) {
      return JSON.parse(allHistory).map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
    }
    // Fall back to current chat history if no saved history exists
    const currentHistory = localStorage.getItem('quantafons-chat-history');
    if (currentHistory) {
      return JSON.parse(currentHistory).map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
    }
    return [];
  };

  const loadHistoryItem = (message: ChatMessage) => {
    // Load the entire conversation history
    if (message.conversationHistory) {
      const messages = message.conversationHistory.map((item, index) => ({
        id: `restored-${Date.now()}-${index}`,
        query: item.query,
        response: item.response,
        mode: message.mode,
        timestamp: new Date(),
        model: message.model
      }));
      setChatMessages(messages);
      setConversationHistory(message.conversationHistory);
    } else {
      // For old history items without full conversation
      setChatMessages([{
        id: `restored-${Date.now()}`,
        query: message.query,
        response: message.response,
        mode: message.mode,
        timestamp: new Date(),
        model: message.model
      }]);
      setConversationHistory([{ query: message.query, response: message.response }]);
    }
    
    setSearchMode(message.mode as any);
    setShowHistory(false);
    setQuery("");
    
    // Scroll to bottom after loading
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const getModeStyle = (mode: string) => {
    switch (mode) {
      case "eli5": return "bg-green-100 text-green-800";
      case "summary": return "bg-blue-100 text-blue-800";
      case "research": return "bg-purple-100 text-purple-800";
      case "normal": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-hidden">
      {/* Header with History Button */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2"
          >
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">History</span>
          </Button>
          
          <div className="flex items-center gap-3">
            <img 
              src={logoUrl} 
              alt="QuantaFONS AI" 
              className="h-8 w-8 object-contain"
            />
            <h1 className="text-lg sm:text-xl font-light text-gray-800 hidden sm:block">QuantaFONS AI</h1>
          </div>
          
          {/* Login/Logout Button */}
          <div className="flex items-center">
            {authLoading ? (
              <div className="w-9 h-9" /> 
            ) : isAuthenticated ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => window.location.href = "/api/logout"}
                title="Log out"
                className="relative"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => window.location.href = "/api/login"}
                title="Log in"
                className="relative"
              >
                <LogIn className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* History Panel */}
      {showHistory && (
        <div className="fixed top-16 left-0 w-full sm:w-80 h-[calc(100vh-4rem)] bg-white border-r shadow-lg z-40">
          <div className="p-4 border-b space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Search History</h2>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={clearHistory}>
                  Clear
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowHistory(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search history..."
                value={historySearchQuery}
                onChange={(e) => setHistorySearchQuery(e.target.value)}
                className="pl-9 pr-3 h-9"
              />
            </div>
          </div>
          <ScrollArea className="h-[calc(100%-7rem)]">
            <div className="p-4 space-y-3">
              {(() => {
                const allHistoryMessages = getAllHistoryMessages();
                const filteredMessages = historySearchQuery.trim()
                  ? allHistoryMessages.filter(msg => 
                      msg.query.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                      msg.response.toLowerCase().includes(historySearchQuery.toLowerCase())
                    )
                  : allHistoryMessages;

                if (filteredMessages.length === 0) {
                  return (
                    <p className="text-gray-500 text-sm">
                      {historySearchQuery ? 'No matching searches found' : 'No search history yet'}
                    </p>
                  );
                }

                return filteredMessages.map((msg) => (
                  <Card 
                    key={msg.id} 
                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => loadHistoryItem(msg)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium line-clamp-2">{msg.query}</p>
                        <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="secondary" className={`text-xs ${getModeStyle(msg.mode)}`}>
                          {msg.mode}
                        </Badge>
                        {msg.conversationHistory && msg.conversationHistory.length > 1 && (
                          <Badge variant="outline" className="text-xs">
                            {msg.conversationHistory.length} messages
                          </Badge>
                        )}
                        <span className="text-xs text-gray-500">
                          {msg.timestamp.toLocaleDateString()}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              })()}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 mt-16 mb-44 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
            {/* Training Status */}
            <TrainingStatus />
            
            {chatMessages.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-light text-gray-700 mb-2">
                  Welcome to QuantaFONS AI
                </h2>
                <p className="text-gray-500">
                  Start a conversation with the most advanced AI research assistant
                </p>
              </div>
            ) : (
              chatMessages.map((message) => (
                <div key={message.id} className="space-y-4">
                  {/* User Query */}
                  <div className="flex justify-end">
                    <Card className="max-w-[85%] sm:max-w-[80%] bg-gray-900 text-white overflow-hidden">
                      <CardContent className="p-3 sm:p-4">
                        <p className="break-words whitespace-pre-wrap">{message.query}</p>
                        <Badge variant="secondary" className={`mt-2 ${getModeStyle(message.mode)}`}>
                          {message.mode}
                        </Badge>
                      </CardContent>
                    </Card>
                  </div>
                  
                  {/* AI Response */}
                  <div className="flex justify-start">
                    <Card className="max-w-[85%] sm:max-w-[80%] bg-gray-50 overflow-hidden">
                      <CardContent className="p-3 sm:p-4">
                        {message.isLoading ? (
                          <div className="flex items-center gap-2">
                            <div className="animate-pulse">Thinking...</div>
                            <Sparkles className="h-4 w-4 animate-spin" />
                          </div>
                        ) : (
                          <div>
                            {/* Show thinking process if available */}
                            {message.thinkingProcess && message.thinkingEnabled && (
                              <div className="mb-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                                <div className="flex items-start gap-2 mb-2">
                                  <Sparkles className="h-3 w-3 text-blue-600 mt-0.5 flex-shrink-0" />
                                  <p className="text-xs text-blue-700 font-medium">AI Thinking Process:</p>
                                </div>
                                <div className="text-xs text-blue-600/80 italic leading-relaxed whitespace-pre-wrap font-mono">
                                  {message.thinkingProcess}
                                </div>
                              </div>
                            )}
                            <div className="prose prose-sm max-w-none overflow-x-auto [&>*]:break-words [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_code]:break-words [&_p]:break-words [&_li]:break-words">
                              <ReactMarkdown>{message.response}</ReactMarkdown>
                            </div>
                            {/* Action buttons */}
                            <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  navigator.clipboard.writeText(message.response);
                                  toast({
                                    title: "Copied!",
                                    description: "Response copied to clipboard",
                                  });
                                }}
                                className="text-xs"
                              >
                                <Copy className="h-3 w-3 mr-1" />
                                Copy
                              </Button>
                              <ExportOptions
                                title={message.query}
                                content={message.response}
                                sources={message.sources}
                                metadata={{ mode: message.mode, model: message.model }}
                              />
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>
        </ScrollArea>
      </div>

      {/* Fixed Search Bar at Bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
        <div className="max-w-4xl mx-auto p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Search Modes */}
            <div className="flex gap-2 justify-center">
              {["normal", "research", "summary", "eli5"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSearchMode(mode as any)}
                  className={`px-3 sm:px-4 py-2 text-sm font-medium capitalize rounded-lg transition-colors ${
                    searchMode === mode
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* File Upload Thumbnail */}
            {uploadingFile && (
              <div className="mb-3 bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center gap-3">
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

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                ref={inputRef}
                type="text"
                placeholder={uploadingFile ? "Add context to your file..." : "Ask anything..."}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 pr-40 sm:pr-44 h-12 text-base sm:text-lg border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  disabled={!query.trim()}
                  className="h-9 w-9 sm:h-8 sm:w-8 p-0 hover:bg-gray-100"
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
                  className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                  title="Upload file"
                >
                  <Upload className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onVoiceSearch}
                  className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                >
                  <Mic className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="h-9 w-9 sm:h-8 sm:w-8 p-0"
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

            {/* Model & Settings (Compact) */}
            {!showAdvanced && (
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <AIModelSelector
                    selectedModel={aiModel}
                    onModelChange={setAiModel}
                    thinkingEnabled={thinkingEnabled}
                    onThinkingToggle={setThinkingEnabled}
                    compact={true}
                  />
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    {searchSources} sources
                  </Badge>
                </div>
              </div>
            )}

            {/* Advanced Options */}
            {showAdvanced && (
              <div className="pt-3 border-t">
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
                <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <div className="flex items-center gap-3">
                    <label className="text-sm">Sources:</label>
                    <Select value={searchSources.toString()} onValueChange={(v) => setSearchSources(parseInt(v))}>
                      <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="15">15</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}