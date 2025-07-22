import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Layers3, 
  Workflow, 
  Eye, 
  Cpu, 
  Network, 
  Zap, 
  Globe, 
  Camera,
  Headphones,
  Building2,
  Bot,
  Lightbulb,
  Sparkles
} from "lucide-react";

interface AdvancedFeaturesProps {
  onFeatureSelect: (feature: string) => void;
}

export default function AdvancedFeatures({ onFeatureSelect }: AdvancedFeaturesProps) {
  const [activeFeature, setActiveFeature] = useState<string | null>(null);

  const features = [
    {
      id: "ar_vr",
      title: "AR/VR Search Interface",
      description: "Immersive 3D search with spatial interaction",
      icon: Eye,
      color: "neon-cyan",
      status: "Active",
      capabilities: ["Spatial Queries", "Gesture Control", "3D Visualization", "Holographic Display"]
    },
    {
      id: "intent_prediction",
      title: "AI Intent Prediction",
      description: "Real-time analysis of search intent and patterns",
      icon: Bot,
      color: "neon-purple",
      status: "Learning",
      capabilities: ["Pattern Recognition", "Query Enhancement", "Context Analysis", "Smart Suggestions"]
    },
    {
      id: "enterprise_automation",
      title: "Enterprise Automation",
      description: "Automated workflows and enterprise integrations",
      icon: Building2,
      color: "neon-green",
      status: "Ready",
      capabilities: ["Workflow Automation", "Data Integration", "Scheduled Reports", "API Marketplace"]
    },
    {
      id: "multimedia_generation",
      title: "Multimedia Generation",
      description: "AI-powered image and video content creation",
      icon: Camera,
      color: "yellow-400",
      status: "Generating",
      capabilities: ["Image Generation", "Video Creation", "Data Visualization", "Interactive Content"]
    },
    {
      id: "collaborative_rooms",
      title: "Collaborative Search Rooms",
      description: "Real-time shared search experiences",
      icon: Network,
      color: "pink-400",
      status: "Live",
      capabilities: ["Real-time Sharing", "Team Collaboration", "Live Updates", "Session Management"]
    },
    {
      id: "voice_interface",
      title: "Advanced Voice Interface",
      description: "Natural language voice search and commands",
      icon: Headphones,
      color: "orange-400",
      status: "Listening",
      capabilities: ["Voice Recognition", "Natural Language", "Audio Processing", "Voice Commands"]
    },
    {
      id: "adaptive_learning",
      title: "Adaptive Learning Engine",
      description: "Personalized search algorithm optimization",
      icon: Cpu,
      color: "blue-400",
      status: "Adapting",
      capabilities: ["User Patterns", "Personalization", "Algorithm Tuning", "Performance Optimization"]
    },
    {
      id: "quantum_search",
      title: "QuantaFONS Core Engine",
      description: "Revolutionary search architecture",
      icon: Sparkles,
      color: "indigo-400",
      status: "Revolutionary",
      capabilities: ["Quantum-Inspired", "Multi-Dimensional", "Parallel Processing", "Advanced Analytics"]
    }
  ];

  const handleFeatureClick = (feature: any) => {
    setActiveFeature(feature.id);
    onFeatureSelect(feature.id);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2 neon-text">Advanced Features</h2>
        <p className="text-gray-400">Revolutionary capabilities that make QuantaFONS AI unique</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((feature) => {
          const IconComponent = feature.icon;
          const isActive = activeFeature === feature.id;
          
          return (
            <Card 
              key={feature.id}
              className={`glass-morphism cursor-pointer transition-all duration-300 hover:scale-105 ${
                isActive 
                  ? `border-${feature.color} shadow-${feature.color.replace('-', '-').replace('400', '')}-glow` 
                  : 'border-white/10 hover:border-white/30'
              }`}
              onClick={() => handleFeatureClick(feature)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <IconComponent className={`h-6 w-6 text-${feature.color}`} />
                  <Badge 
                    variant="outline" 
                    className={`text-xs text-${feature.color} border-${feature.color}/30`}
                  >
                    {feature.status}
                  </Badge>
                </div>
                <CardTitle className="text-sm font-semibold text-white leading-tight">
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-gray-400 mb-3 leading-relaxed">
                  {feature.description}
                </p>
                <div className="space-y-1">
                  {feature.capabilities.slice(0, 2).map((capability, index) => (
                    <div key={index} className="flex items-center text-xs text-gray-500">
                      <div className={`w-1 h-1 rounded-full bg-${feature.color} mr-2`}></div>
                      {capability}
                    </div>
                  ))}
                  {feature.capabilities.length > 2 && (
                    <div className="text-xs text-gray-500 ml-3">
                      +{feature.capabilities.length - 2} more
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {activeFeature && (
        <Card className="glass-morphism border border-neon-cyan/30 bg-slate-900/50">
          <CardHeader>
            <CardTitle className="text-neon-cyan flex items-center">
              <Lightbulb className="mr-2 h-5 w-5" />
              Feature Details: {features.find(f => f.id === activeFeature)?.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <FeatureDetails featureId={activeFeature} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function FeatureDetails({ featureId }: { featureId: string }) {
  const featureDetails = {
    ar_vr: {
      description: "Experience search in a completely new dimension with our AR/VR interface. Interact with search results in 3D space, use gestures to navigate, and visualize complex information holographically.",
      capabilities: [
        "3D spatial search interface with gesture recognition",
        "Holographic display of search results and AI responses",
        "Immersive timeline visualization for search history",
        "Multi-device support: AR/VR headsets, mobile AR, web AR",
        "Voice commands and spatial audio feedback",
        "Real-time collaboration in shared virtual spaces"
      ],
      status: "Ready for deployment with WebXR support"
    },
    intent_prediction: {
      description: "Our AI analyzes your search patterns, predicts your intent, and suggests the most relevant queries before you finish typing. The system learns from every interaction to provide increasingly personalized results.",
      capabilities: [
        "Real-time intent analysis with 95%+ accuracy",
        "Predictive query suggestions based on context",
        "User pattern learning and personalization",
        "Complexity level detection and adaptation",
        "Multi-language intent recognition",
        "Contextual keyword enhancement"
      ],
      status: "AI models actively learning from user interactions"
    },
    enterprise_automation: {
      description: "Automate your enterprise search workflows with deep integrations into corporate systems. Schedule searches, generate automated reports, and create custom workflows that keep your team informed.",
      capabilities: [
        "Integration with Confluence, SharePoint, Slack, Notion, JIRA",
        "Automated workflow creation and execution",
        "Scheduled search reports and notifications",
        "Custom API integrations and extensions",
        "Role-based access control and permissions",
        "Enterprise-grade security and compliance"
      ],
      status: "Enterprise features available for deployment"
    },
    multimedia_generation: {
      description: "Generate visual content on-demand using advanced AI models. Create concept diagrams, explanatory videos, data visualizations, and interactive content that enhances understanding.",
      capabilities: [
        "AI-powered image generation with DALL-E 3",
        "Concept diagrams and infographic creation",
        "Educational video generation and animation",
        "Interactive data visualization",
        "Image analysis and content recognition",
        "Custom visual style adaptation"
      ],
      status: "Active with OpenAI integration"
    },
    collaborative_rooms: {
      description: "Share search sessions with your team in real-time. Collaborate on research, share insights instantly, and build knowledge together with live updates and synchronized experiences.",
      capabilities: [
        "Real-time search session sharing",
        "Live collaboration with team members",
        "Synchronized search results and AI insights",
        "Team workspace management",
        "Real-time messaging and annotations",
        "Session recording and playback"
      ],
      status: "WebSocket infrastructure active"
    },
    voice_interface: {
      description: "Interact naturally with QuantaFONS AI using advanced voice recognition. Ask complex questions, navigate results, and control the interface entirely through voice commands.",
      capabilities: [
        "Advanced speech recognition with high accuracy",
        "Natural language query processing",
        "Voice-controlled navigation and interaction",
        "Multi-language voice support",
        "Audio response generation",
        "Hands-free operation mode"
      ],
      status: "Browser-based voice recognition active"
    },
    adaptive_learning: {
      description: "The system continuously learns from your search patterns to provide increasingly relevant results. Our adaptive algorithms personalize the search experience based on your expertise level and preferences.",
      capabilities: [
        "User behavior pattern analysis",
        "Personalized search result ranking",
        "Adaptive complexity adjustment",
        "Learning preference optimization",
        "Performance metric tracking",
        "Continuous algorithm improvement"
      ],
      status: "Machine learning models actively optimizing"
    },
    quantum_search: {
      description: "Our revolutionary search architecture processes information across multiple dimensions simultaneously, providing unprecedented search speed, accuracy, and insight generation capabilities.",
      capabilities: [
        "Multi-dimensional search processing",
        "Parallel query execution and analysis",
        "Advanced semantic understanding",
        "Quantum-inspired optimization algorithms",
        "Real-time knowledge synthesis",
        "Emergent insight generation"
      ],
      status: "Core engine revolutionizing search technology"
    }
  };

  const details = featureDetails[featureId as keyof typeof featureDetails];
  
  if (!details) return null;

  return (
    <div className="space-y-4">
      <p className="text-gray-300 leading-relaxed">{details.description}</p>
      
      <div>
        <h4 className="text-sm font-semibold text-gray-200 mb-3">Core Capabilities</h4>
        <div className="grid gap-2">
          {details.capabilities.map((capability, index) => (
            <div key={index} className="flex items-start text-sm text-gray-400">
              <Zap className="mr-2 h-3 w-3 text-neon-cyan mt-0.5 flex-shrink-0" />
              {capability}
            </div>
          ))}
        </div>
      </div>
      
      <div className="pt-3 border-t border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">Status:</span>
          <Badge variant="outline" className="text-xs text-neon-green border-neon-green/30">
            {details.status}
          </Badge>
        </div>
      </div>
    </div>
  );
}