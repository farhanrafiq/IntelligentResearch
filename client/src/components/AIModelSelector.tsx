import { useState, useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Brain, Zap, Eye, Globe, Clock, Settings, Shield, Sparkles, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface AIModel {
  id: string;
  name: string;
  provider: string;
  version: string;
  capabilities: string[];
  contextWindow: number;
  available: boolean;
}

interface AIModelData {
  all: AIModel[];
  byProvider: Record<string, AIModel[]>;
  total: number;
}

interface AIModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  thinkingEnabled: boolean;
  onThinkingToggle: (enabled: boolean) => void;
  compact?: boolean;
}

const CAPABILITY_ICONS = {
  text: <Brain className="h-3 w-3" />,
  vision: <Eye className="h-3 w-3" />,
  reasoning: <Brain className="h-3 w-3" />,
  fast: <Zap className="h-3 w-3" />,
  "web-search": <Globe className="h-3 w-3" />,
  "real-time": <Clock className="h-3 w-3" />,
  multimodal: <Eye className="h-3 w-3" />,
  local: <Settings className="h-3 w-3" />,
  "no-api": <Shield className="h-3 w-3" />,
  "self-training": <Sparkles className="h-3 w-3" />,
  "fact-extraction": <FileText className="h-3 w-3" />,
};

const PROVIDER_COLORS = {
  OpenAI: "bg-green-100 text-green-800",
  Anthropic: "bg-orange-100 text-orange-800", 
  Google: "bg-blue-100 text-blue-800",
  xAI: "bg-purple-100 text-purple-800",
  Perplexity: "bg-teal-100 text-teal-800",
  QuantaFONS: "bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800",
  "Q-FONS": "bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800",
  DeepSeek: "bg-indigo-100 text-indigo-800"
};

export default function AIModelSelector({
  selectedModel,
  onModelChange,
  thinkingEnabled,
  onThinkingToggle,
  compact = false
}: AIModelSelectorProps) {
  const [selectedProvider, setSelectedProvider] = useState<string>("all");

  const { data: modelsData, isLoading } = useQuery<AIModelData>({
    queryKey: ['/api/models'],
  });

  const filteredModels = modelsData ? (
    selectedProvider === "all" 
      ? modelsData.all 
      : modelsData.byProvider[selectedProvider] || []
  ) : [];

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-4">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading AI models...</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <Select value={selectedModel} onValueChange={onModelChange}>
          <SelectTrigger className="w-[150px] sm:w-[200px]">
            <SelectValue placeholder="Select AI model" />
          </SelectTrigger>
          <SelectContent>
            {filteredModels.map((model) => (
              <SelectItem key={model.id} value={model.id}>
                <div className="flex items-center gap-2">
                  <Badge className={PROVIDER_COLORS[model.provider as keyof typeof PROVIDER_COLORS]}>
                    {model.provider}
                  </Badge>
                  <span>{model.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <button
          onClick={() => onThinkingToggle(!thinkingEnabled)}
          className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2 ${
            thinkingEnabled
              ? "bg-gray-900 text-white"
              : "bg-gray-50 text-gray-700 hover:bg-gray-100"
          }`}
        >
          <Brain className="h-4 w-4" />
          Thinking
        </button>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          AI Model Selection
        </CardTitle>
        <CardDescription>
          Choose from {modelsData?.total || 0} available AI models with advanced capabilities
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedProvider} onValueChange={setSelectedProvider} className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-7">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="QuantaFONS">QF Core</TabsTrigger>
            <TabsTrigger value="OpenAI">OpenAI</TabsTrigger>
            <TabsTrigger value="Anthropic" className="hidden sm:inline-flex">Claude</TabsTrigger>
            <TabsTrigger value="Google" className="hidden sm:inline-flex">Gemini</TabsTrigger>
            <TabsTrigger value="xAI" className="hidden sm:inline-flex">Grok</TabsTrigger>
            <TabsTrigger value="Perplexity" className="hidden sm:inline-flex">Perplexity</TabsTrigger>
          </TabsList>

          <TabsContent value={selectedProvider} className="mt-4">
            <div className="grid gap-3 max-h-[400px] overflow-y-auto">
              {filteredModels.map((model) => (
                <div
                  key={model.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedModel === model.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => onModelChange(model.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{model.name}</h3>
                      <Badge className={PROVIDER_COLORS[model.provider as keyof typeof PROVIDER_COLORS]}>
                        {model.provider}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        v{model.version}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-500">
                      {(model.contextWindow / 1000).toLocaleString()}K context
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-1">
                    {model.capabilities.map((capability) => (
                      <Badge key={capability} variant="secondary" className="text-xs flex items-center gap-1">
                        {CAPABILITY_ICONS[capability as keyof typeof CAPABILITY_ICONS]}
                        {capability}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-6 pt-4 border-t">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Thinking Mode</h4>
              <p className="text-sm text-gray-500">
                Enable AI to show its reasoning process step-by-step
              </p>
            </div>
            <button
              onClick={() => onThinkingToggle(!thinkingEnabled)}
              className={`px-4 py-2 font-medium rounded-lg transition-colors flex items-center gap-2 ${
                thinkingEnabled
                  ? "bg-gray-900 text-white"
                  : "bg-gray-50 text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Brain className="h-4 w-4" />
              {thinkingEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}