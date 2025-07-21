import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Brain, ChevronDown, ChevronRight, Lightbulb, Search, Zap } from "lucide-react";

interface ThinkingDisplayProps {
  thinkingProcess?: string;
  isThinking?: boolean;
  query?: string;
}

export default function ThinkingDisplay({ 
  thinkingProcess, 
  isThinking = false,
  query 
}: ThinkingDisplayProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (isThinking) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
              <Brain className="h-4 w-4 text-blue-600 animate-pulse" />
            </div>
            <div>
              <h3 className="font-medium text-blue-900">AI is thinking...</h3>
              <p className="text-sm text-blue-700">
                Analyzing your query and searching for the best information
              </p>
            </div>
          </div>
          
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Search className="h-3 w-3" />
              <span>Searching web sources...</span>
              <div className="ml-auto">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Lightbulb className="h-3 w-3" />
              <span>Analyzing context and reasoning...</span>
              <div className="ml-auto">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse animation-delay-200"></div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Zap className="h-3 w-3" />
              <span>Generating comprehensive response...</span>
              <div className="ml-auto">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse animation-delay-400"></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!thinkingProcess) {
    return null;
  }

  return (
    <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
      <Card className="border-purple-200 bg-purple-50">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-purple-100 transition-colors">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Brain className="h-4 w-4 text-purple-600" />
              <span>AI Thinking Process</span>
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-purple-600" />
              ) : (
                <ChevronRight className="h-4 w-4 text-purple-600" />
              )}
              <div className="ml-auto">
                <Button variant="ghost" size="sm" className="text-xs">
                  {isExpanded ? "Hide" : "Show"} Reasoning
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="pt-0">
            <div className="bg-white p-4 rounded-lg border border-purple-200">
              <div className="prose prose-sm max-w-none">
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                  {thinkingProcess}
                </div>
              </div>
            </div>
            
            <div className="mt-3 text-xs text-purple-600 italic">
              This shows how the AI reasoned through your query: "{query}"
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}