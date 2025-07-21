import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, Target, Lightbulb, Zap, TrendingUp } from "lucide-react";
import type { IntentAnalysis, SearchPrediction } from "@shared/intent-schema";

interface IntentPredictionProps {
  intentAnalysis: IntentAnalysis | null;
  searchPrediction: SearchPrediction | null;
  onSuggestedSearch: (query: string) => void;
}

export default function IntentPrediction({ 
  intentAnalysis, 
  searchPrediction, 
  onSuggestedSearch 
}: IntentPredictionProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (intentAnalysis || searchPrediction) {
      setIsVisible(true);
    }
  }, [intentAnalysis, searchPrediction]);

  if (!isVisible || (!intentAnalysis && !searchPrediction)) {
    return null;
  }

  const getIntentColor = (intent: string) => {
    const colors = {
      research: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      factual_lookup: "bg-green-500/20 text-green-400 border-green-500/30",
      comparison: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      explanation: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      tutorial: "bg-pink-500/20 text-pink-400 border-pink-500/30",
      news: "bg-red-500/20 text-red-400 border-red-500/30",
      analysis: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
      creative: "bg-orange-500/20 text-orange-400 border-orange-500/30",
      troubleshooting: "bg-teal-500/20 text-teal-400 border-teal-500/30",
      enterprise_data: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
    };
    return colors[intent as keyof typeof colors] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
  };

  const getComplexityIcon = (complexity: string) => {
    switch (complexity) {
      case "simple": return "🟢";
      case "intermediate": return "🟡";
      case "advanced": return "🟠";
      case "expert": return "🔴";
      default: return "⚪";
    }
  };

  return (
    <div className="space-y-4 mb-6">
      {intentAnalysis && (
        <Card className="glass-morphism border border-neon-cyan/30 bg-slate-900/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-lg text-neon-cyan">
              <Brain className="mr-2 h-5 w-5" />
              AI Intent Analysis
              <Badge variant="outline" className="ml-2 text-xs">
                {Math.round(intentAnalysis.confidence * 100)}% confidence
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Primary Intent</h4>
                <Badge className={getIntentColor(intentAnalysis.primaryIntent)}>
                  <Target className="mr-1 h-3 w-3" />
                  {intentAnalysis.primaryIntent.replace('_', ' ')}
                </Badge>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Complexity Level</h4>
                <Badge variant="outline" className="text-gray-300">
                  {getComplexityIcon(intentAnalysis.complexity)} {intentAnalysis.complexity}
                </Badge>
              </div>
            </div>

            {intentAnalysis.contextualKeywords.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Key Concepts</h4>
                <div className="flex flex-wrap gap-1">
                  {intentAnalysis.contextualKeywords.slice(0, 6).map((keyword, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-2">Suggested Mode</h4>
              <Badge className="bg-neon-purple/20 text-neon-purple border-neon-purple/30">
                <Zap className="mr-1 h-3 w-3" />
                {intentAnalysis.suggestedMode}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {searchPrediction && (
        <Card className="glass-morphism border border-neon-purple/30 bg-slate-900/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-lg text-neon-purple">
              <TrendingUp className="mr-2 h-5 w-5" />
              Smart Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {searchPrediction.nextLikelyQueries.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2 flex items-center">
                  <Lightbulb className="mr-1 h-4 w-4 text-yellow-400" />
                  Next Likely Searches
                </h4>
                <div className="space-y-2">
                  {searchPrediction.nextLikelyQueries.slice(0, 3).map((query, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      onClick={() => onSuggestedSearch(query)}
                      className="w-full justify-start text-left p-3 h-auto glass-morphism hover:border-neon-purple hover:text-neon-purple transition-all duration-300"
                    >
                      <div className="flex items-center w-full">
                        <span className="flex-1 text-sm">{query}</span>
                        <Badge variant="outline" className="ml-2 text-xs">
                          AI Suggested
                        </Badge>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {searchPrediction.relatedTopics.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Related Topics</h4>
                <div className="flex flex-wrap gap-1">
                  {searchPrediction.relatedTopics.slice(0, 5).map((topic, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      onClick={() => onSuggestedSearch(topic)}
                      className="text-xs p-1 px-2 h-auto glass-morphism hover:border-neon-green hover:text-neon-green"
                    >
                      {topic}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {searchPrediction.followUpQuestions.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-2">Follow-up Questions</h4>
                <div className="space-y-1">
                  {searchPrediction.followUpQuestions.slice(0, 2).map((question, index) => (
                    <Button
                      key={index}
                      variant="ghost"
                      size="sm"
                      onClick={() => onSuggestedSearch(question)}
                      className="w-full justify-start text-left text-xs p-2 h-auto text-gray-400 hover:text-neon-cyan transition-colors"
                    >
                      ❓ {question}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>User Journey: {searchPrediction.userJourney}</span>
                <Badge variant="outline" className="text-xs">
                  Learning Active
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}