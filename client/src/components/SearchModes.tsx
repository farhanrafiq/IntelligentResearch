import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Microscope, 
  List, 
  Baby, 
  Zap, 
  Brain, 
  Target,
  Clock,
  Users,
  Building,
  Sparkles
} from "lucide-react";

interface SearchModesProps {
  currentMode: "research" | "summary" | "eli5";
  onModeChange: (mode: "research" | "summary" | "eli5") => void;
  intentAnalysis?: any;
}

export default function SearchModes({ currentMode, onModeChange, intentAnalysis }: SearchModesProps) {
  const [hoveredMode, setHoveredMode] = useState<string | null>(null);

  const modes = [
    {
      id: "research",
      title: "Research Mode",
      description: "Deep analysis with comprehensive insights",
      icon: Microscope,
      color: "neon-cyan",
      features: ["Multi-source analysis", "Step-by-step reasoning", "Expert-level depth", "Source verification"],
      bestFor: "Academic research, professional analysis, detailed investigations",
      aiApproach: "Comprehensive multi-perspective analysis with detailed reasoning chains"
    },
    {
      id: "summary",
      title: "Summary Mode", 
      description: "Concise, structured information overview",
      icon: List,
      color: "neon-purple",
      features: ["Key points extraction", "Structured format", "Time-efficient", "Essential insights"],
      bestFor: "Quick updates, executive briefings, time-sensitive information",
      aiApproach: "Distilled key insights with prioritized information hierarchy"
    },
    {
      id: "eli5",
      title: "ELI5 Mode",
      description: "Simple explanations anyone can understand",
      icon: Baby,
      color: "neon-green", 
      features: ["Simple language", "Analogies & examples", "Visual concepts", "Step-by-step learning"],
      bestFor: "Learning new topics, explaining to others, building foundational knowledge",
      aiApproach: "Plain language with relatable examples and progressive concept building"
    }
  ];

  const advancedModes = [
    {
      id: "quantum",
      title: "Quantum Mode",
      description: "Multi-dimensional analysis across parallel contexts",
      icon: Sparkles,
      color: "indigo-400",
      status: "Revolutionary",
      features: ["Parallel processing", "Multi-dimensional insights", "Quantum correlations", "Emergent patterns"]
    },
    {
      id: "collaborative",
      title: "Collaborative Mode", 
      description: "Team-optimized search with shared insights",
      icon: Users,
      color: "pink-400",
      status: "Team Ready",
      features: ["Shared workspaces", "Real-time collaboration", "Team insights", "Collective intelligence"]
    },
    {
      id: "enterprise",
      title: "Enterprise Mode",
      description: "Corporate data integration with compliance",
      icon: Building,
      color: "orange-400", 
      status: "Enterprise",
      features: ["Internal data access", "Compliance checks", "Workflow integration", "Security protocols"]
    }
  ];

  const getModeRecommendation = () => {
    if (!intentAnalysis) return null;
    
    const { complexity, primaryIntent, suggestedMode } = intentAnalysis;
    
    if (suggestedMode !== currentMode) {
      return {
        suggested: suggestedMode,
        reason: `Based on your query complexity (${complexity}) and intent (${primaryIntent}), ${suggestedMode} mode may be more suitable.`
      };
    }
    return null;
  };

  const recommendation = getModeRecommendation();

  return (
    <div className="space-y-6">
      {/* AI Recommendation */}
      {recommendation && (
        <Card className="glass-morphism border border-yellow-400/30 bg-yellow-400/5">
          <CardContent className="pt-4">
            <div className="flex items-start space-x-3">
              <Brain className="h-5 w-5 text-yellow-400 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-yellow-400">AI Recommendation</span>
                  <Badge variant="outline" className="text-xs text-yellow-400 border-yellow-400/30">
                    Smart Suggestion
                  </Badge>
                </div>
                <p className="text-sm text-gray-300">{recommendation.reason}</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onModeChange(recommendation.suggested as any)}
                  className="mt-2 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"
                >
                  Switch to {recommendation.suggested} mode
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Search Modes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {modes.map((mode) => {
          const IconComponent = mode.icon;
          const isActive = currentMode === mode.id;
          const isHovered = hoveredMode === mode.id;
          
          return (
            <Card 
              key={mode.id}
              className={`glass-morphism cursor-pointer transition-all duration-300 ${
                isActive 
                  ? `border-${mode.color} shadow-${mode.color.replace('-', '-').replace('400', '')}-glow scale-105` 
                  : 'border-white/10 hover:border-white/30 hover:scale-102'
              }`}
              onClick={() => onModeChange(mode.id as any)}
              onMouseEnter={() => setHoveredMode(mode.id)}
              onMouseLeave={() => setHoveredMode(null)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-3 mb-2">
                  <div className={`p-2 rounded-lg bg-${mode.color}/20 border border-${mode.color}/30`}>
                    <IconComponent className={`h-5 w-5 text-${mode.color}`} />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-white flex items-center">
                      {mode.title}
                      {isActive && (
                        <Target className="ml-2 h-4 w-4 text-neon-cyan" />
                      )}
                    </CardTitle>
                  </div>
                </div>
                <p className="text-sm text-gray-400">{mode.description}</p>
              </CardHeader>
              
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <div>
                    <h5 className="text-xs font-medium text-gray-300 mb-2">Key Features</h5>
                    <div className="grid grid-cols-2 gap-1">
                      {mode.features.map((feature, index) => (
                        <div key={index} className="flex items-center text-xs text-gray-500">
                          <Zap className={`mr-1 h-2 w-2 text-${mode.color}`} />
                          {feature}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {(isActive || isHovered) && (
                    <div className="animate-in slide-in-from-top-2 duration-200">
                      <div className="pt-3 border-t border-white/10">
                        <h5 className="text-xs font-medium text-gray-300 mb-1">Best For</h5>
                        <p className="text-xs text-gray-500 leading-relaxed">{mode.bestFor}</p>
                      </div>
                      
                      <div className="pt-2">
                        <h5 className="text-xs font-medium text-gray-300 mb-1">AI Approach</h5>
                        <p className="text-xs text-gray-500 leading-relaxed">{mode.aiApproach}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Advanced Modes */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <h3 className="text-lg font-semibold text-gray-200">Advanced Modes</h3>
          <Badge variant="outline" className="text-xs">Coming Soon</Badge>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {advancedModes.map((mode) => {
            const IconComponent = mode.icon;
            
            return (
              <Card 
                key={mode.id}
                className="glass-morphism border-white/10 opacity-75 cursor-not-allowed"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <IconComponent className={`h-5 w-5 text-${mode.color}`} />
                      <CardTitle className="text-sm font-semibold text-white">
                        {mode.title}
                      </CardTitle>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={`text-xs text-${mode.color} border-${mode.color}/30`}
                    >
                      {mode.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400">{mode.description}</p>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-1">
                    {mode.features.map((feature, index) => (
                      <div key={index} className="flex items-center text-xs text-gray-600">
                        <div className={`w-1 h-1 rounded-full bg-${mode.color} mr-2`}></div>
                        {feature}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Mode Performance Metrics */}
      {intentAnalysis && (
        <Card className="glass-morphism border border-blue-500/30 bg-blue-500/5">
          <CardHeader>
            <CardTitle className="text-blue-400 flex items-center text-sm">
              <Clock className="mr-2 h-4 w-4" />
              Current Session Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-bold text-white">{Math.round(intentAnalysis.confidence * 100)}%</div>
                <div className="text-xs text-gray-400">Intent Confidence</div>
              </div>
              <div>
                <div className="text-lg font-bold text-white">{intentAnalysis.complexity}</div>
                <div className="text-xs text-gray-400">Complexity Level</div>
              </div>
              <div>
                <div className="text-lg font-bold text-white">{currentMode}</div>
                <div className="text-xs text-gray-400">Active Mode</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}