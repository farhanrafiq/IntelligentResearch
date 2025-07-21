import { ArVrInterface } from "@shared/intent-schema";
import { SearchSource, AIResponse } from "@shared/schema";

export class ArVrService {
  private activeSessions: Map<string, ArVrSession> = new Map();

  async createArVrSession(sessionId: string, deviceType: ArVrInterface['deviceType']): Promise<ArVrSession> {
    const session: ArVrSession = {
      sessionId,
      deviceType,
      spatialNodes: [],
      activeQuery: null,
      environmentContext: "neutral",
      interactionMode: "gaze",
      visualMode: "3d_nodes",
      createdAt: new Date()
    };

    this.activeSessions.set(sessionId, session);
    return session;
  }

  async processSpatialQuery(sessionId: string, arInterface: ArVrInterface): Promise<SpatialSearchResult> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error("AR/VR session not found");
    }

    // Process spatial query based on position, orientation, and gestures
    const spatialContext = this.analyzeSpatialContext(arInterface.spatialQuery);
    const enhancedQuery = await this.enhanceQueryWithSpatialContext(
      arInterface.spatialQuery.voiceCommand || "",
      spatialContext
    );

    return {
      enhancedQuery,
      spatialNodes: this.generateSpatialNodes(enhancedQuery, arInterface),
      interactionSuggestions: this.generateInteractionSuggestions(arInterface),
      visualLayout: this.calculateOptimalLayout(arInterface)
    };
  }

  async renderHolographicResponse(response: AIResponse, arInterface: ArVrInterface): Promise<HolographicDisplay> {
    return {
      mainContent: {
        text: response.content,
        position: { x: 0, y: 1.5, z: -2 },
        scale: { x: 1, y: 1, z: 0.1 },
        opacity: 0.9
      },
      sourceNodes: response.sources.map((source, index) => ({
        id: `source_${index}`,
        title: source.title,
        url: source.url,
        position: this.calculateSourcePosition(index, response.sources.length),
        connectionLine: true,
        interactionArea: {
          type: "sphere",
          radius: 0.3
        }
      })),
      reasoningVisualization: response.reasoning ? {
        type: "flow_diagram",
        nodes: response.reasoning.map((step, index) => ({
          id: `step_${index}`,
          content: step,
          position: this.calculateReasoningPosition(index, response.reasoning!.length),
          connections: index < response.reasoning!.length - 1 ? [`step_${index + 1}`] : []
        }))
      } : undefined,
      environmentEffects: {
        ambientColor: this.getAmbientColorForMode(response.mode),
        particleEffects: response.mode === "research" ? "data_stream" : "gentle_glow",
        soundscape: "soft_technological"
      }
    };
  }

  async createImmersiveTimeline(searchHistory: string[], sessionId: string): Promise<TimelineVisualization> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error("AR/VR session not found");
    }

    return {
      timelineNodes: searchHistory.map((query, index) => ({
        id: `timeline_${index}`,
        query,
        position: this.calculateTimelinePosition(index, searchHistory.length),
        timestamp: new Date(Date.now() - (searchHistory.length - index) * 300000), // 5 min intervals
        visualStyle: "holographic_card",
        interactionRadius: 0.5
      })),
      timelineFlow: {
        startPosition: { x: -5, y: 0, z: 0 },
        endPosition: { x: 5, y: 0, z: 0 },
        curveIntensity: 0.3,
        animationSpeed: 2.0
      },
      navigationControls: {
        type: "gesture_based",
        gestures: ["swipe_left", "swipe_right", "pinch_zoom", "air_tap"]
      }
    };
  }

  async processGestureInteraction(sessionId: string, gesture: string, position: any): Promise<GestureResponse> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error("AR/VR session not found");
    }

    switch (gesture) {
      case "air_tap":
        return this.handleAirTap(position, session);
      case "pinch_zoom":
        return this.handlePinchZoom(position, session);
      case "swipe":
        return this.handleSwipe(position, session);
      case "voice_command":
        return this.handleVoiceCommand(position, session);
      default:
        return { action: "none", feedback: "Gesture not recognized" };
    }
  }

  private analyzeSpatialContext(spatialQuery: ArVrInterface['spatialQuery']): SpatialContext {
    const { position, orientation } = spatialQuery;
    
    return {
      userHeight: position.y,
      lookDirection: this.calculateLookDirection(orientation),
      proximityZone: this.calculateProximityZone(position),
      environmentalContext: this.analyzeEnvironmentalContext(position)
    };
  }

  private async enhanceQueryWithSpatialContext(query: string, context: SpatialContext): Promise<string> {
    if (!query) return query;
    
    let enhancedQuery = query;
    
    // Add spatial context hints
    if (context.proximityZone === "close") {
      enhancedQuery += " (detailed information)";
    } else if (context.proximityZone === "far") {
      enhancedQuery += " (overview)";
    }
    
    return enhancedQuery;
  }

  private generateSpatialNodes(query: string, arInterface: ArVrInterface): SpatialNode[] {
    const baseNodes: SpatialNode[] = [
      {
        id: "main_query",
        type: "query_center",
        content: query,
        position: { x: 0, y: 1.5, z: -1.5 },
        scale: { x: 2, y: 1, z: 0.1 },
        color: "#00D2FF",
        interactionType: "expandable"
      }
    ];

    // Generate surrounding context nodes
    const contextNodes = this.generateContextNodes(query, arInterface);
    
    return [...baseNodes, ...contextNodes];
  }

  private generateContextNodes(query: string, arInterface: ArVrInterface): SpatialNode[] {
    const keywords = query.split(' ').filter(word => word.length > 3);
    
    return keywords.slice(0, 6).map((keyword, index) => {
      const angle = (index / 6) * Math.PI * 2;
      const radius = 3;
      
      return {
        id: `context_${index}`,
        type: "context_node",
        content: keyword,
        position: {
          x: Math.cos(angle) * radius,
          y: 1.5,
          z: Math.sin(angle) * radius - 1.5
        },
        scale: { x: 1, y: 0.5, z: 0.05 },
        color: "#8A2BE2",
        interactionType: "clickable"
      };
    });
  }

  private generateInteractionSuggestions(arInterface: ArVrInterface): InteractionSuggestion[] {
    const suggestions: InteractionSuggestion[] = [
      {
        type: "gesture",
        instruction: "Air tap to select",
        visualCue: "hand_pointer",
        position: { x: 0, y: 2.5, z: -1 }
      },
      {
        type: "voice",
        instruction: "Say 'expand' for more details",
        visualCue: "microphone_icon",
        position: { x: 1, y: 2.5, z: -1 }
      }
    ];

    if (arInterface.deviceType === "vr_headset") {
      suggestions.push({
        type: "controller",
        instruction: "Use trigger to grab and move",
        visualCue: "controller_icon",
        position: { x: -1, y: 2.5, z: -1 }
      });
    }

    return suggestions;
  }

  private calculateOptimalLayout(arInterface: ArVrInterface): VisualLayout {
    return {
      primaryContentArea: {
        center: { x: 0, y: 1.5, z: -2 },
        dimensions: { width: 4, height: 2.5, depth: 0.1 }
      },
      secondaryContentArea: {
        center: { x: 0, y: 0.5, z: -3 },
        dimensions: { width: 6, height: 1.5, depth: 0.1 }
      },
      navigationZone: {
        center: { x: 0, y: 3, z: -1 },
        dimensions: { width: 2, height: 0.5, depth: 0.1 }
      },
      interactionZones: [
        { center: { x: -2, y: 1.5, z: -1.5 }, radius: 0.5 },
        { center: { x: 2, y: 1.5, z: -1.5 }, radius: 0.5 }
      ]
    };
  }

  private calculateSourcePosition(index: number, total: number): { x: number; y: number; z: number } {
    const angle = (index / total) * Math.PI * 2;
    const radius = 2.5;
    
    return {
      x: Math.cos(angle) * radius,
      y: 1.5 + Math.sin(index * 0.5) * 0.3,
      z: Math.sin(angle) * radius - 2
    };
  }

  private calculateReasoningPosition(index: number, total: number): { x: number; y: number; z: number } {
    return {
      x: (index - total / 2) * 1.5,
      y: 0.5,
      z: -2.5
    };
  }

  private calculateTimelinePosition(index: number, total: number): { x: number; y: number; z: number } {
    const progress = index / (total - 1);
    const x = (progress - 0.5) * 10; // Spread across 10 units
    const y = 1.5 + Math.sin(progress * Math.PI) * 0.5; // Slight curve
    
    return { x, y, z: -2 };
  }

  private getAmbientColorForMode(mode: string): string {
    switch (mode) {
      case "research": return "#00D2FF";
      case "summary": return "#8A2BE2";
      case "eli5": return "#00FF7F";
      default: return "#00D2FF";
    }
  }

  private calculateLookDirection(orientation: { x: number; y: number; z: number; w: number }): string {
    // Simplified quaternion to direction calculation
    const forward = {
      x: 2 * (orientation.x * orientation.z + orientation.w * orientation.y),
      y: 2 * (orientation.y * orientation.z - orientation.w * orientation.x),
      z: 1 - 2 * (orientation.x * orientation.x + orientation.y * orientation.y)
    };
    
    if (forward.y > 0.5) return "up";
    if (forward.y < -0.5) return "down";
    if (forward.x > 0.5) return "right";
    if (forward.x < -0.5) return "left";
    return "forward";
  }

  private calculateProximityZone(position: { x: number; y: number; z: number }): string {
    const distance = Math.sqrt(position.x * position.x + position.z * position.z);
    if (distance < 1) return "close";
    if (distance < 3) return "medium";
    return "far";
  }

  private analyzeEnvironmentalContext(position: { x: number; y: number; z: number }): string {
    if (position.y > 2) return "elevated";
    if (position.y < 1) return "ground_level";
    return "standing";
  }

  private async handleAirTap(position: any, session: ArVrSession): Promise<GestureResponse> {
    return {
      action: "select",
      feedback: "Item selected",
      visualFeedback: "highlight_pulse",
      audioFeedback: "soft_click"
    };
  }

  private async handlePinchZoom(position: any, session: ArVrSession): Promise<GestureResponse> {
    return {
      action: "zoom",
      feedback: "Content zoomed",
      visualFeedback: "scale_animation",
      audioFeedback: "zoom_sound"
    };
  }

  private async handleSwipe(position: any, session: ArVrSession): Promise<GestureResponse> {
    return {
      action: "navigate",
      feedback: "Navigating content",
      visualFeedback: "slide_transition",
      audioFeedback: "swipe_sound"
    };
  }

  private async handleVoiceCommand(position: any, session: ArVrSession): Promise<GestureResponse> {
    return {
      action: "voice_process",
      feedback: "Processing voice command",
      visualFeedback: "voice_indicator",
      audioFeedback: "acknowledgment_tone"
    };
  }

  getActiveSession(sessionId: string): ArVrSession | undefined {
    return this.activeSessions.get(sessionId);
  }

  getAllActiveSessions(): ArVrSession[] {
    return Array.from(this.activeSessions.values());
  }
}

// Type definitions for AR/VR functionality
interface ArVrSession {
  sessionId: string;
  deviceType: ArVrInterface['deviceType'];
  spatialNodes: SpatialNode[];
  activeQuery: string | null;
  environmentContext: string;
  interactionMode: string;
  visualMode: string;
  createdAt: Date;
}

interface SpatialSearchResult {
  enhancedQuery: string;
  spatialNodes: SpatialNode[];
  interactionSuggestions: InteractionSuggestion[];
  visualLayout: VisualLayout;
}

interface SpatialNode {
  id: string;
  type: string;
  content: string;
  position: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  color: string;
  interactionType: string;
}

interface HolographicDisplay {
  mainContent: {
    text: string;
    position: { x: number; y: number; z: number };
    scale: { x: number; y: number; z: number };
    opacity: number;
  };
  sourceNodes: Array<{
    id: string;
    title: string;
    url: string;
    position: { x: number; y: number; z: number };
    connectionLine: boolean;
    interactionArea: {
      type: string;
      radius: number;
    };
  }>;
  reasoningVisualization?: {
    type: string;
    nodes: Array<{
      id: string;
      content: string;
      position: { x: number; y: number; z: number };
      connections: string[];
    }>;
  };
  environmentEffects: {
    ambientColor: string;
    particleEffects: string;
    soundscape: string;
  };
}

interface TimelineVisualization {
  timelineNodes: Array<{
    id: string;
    query: string;
    position: { x: number; y: number; z: number };
    timestamp: Date;
    visualStyle: string;
    interactionRadius: number;
  }>;
  timelineFlow: {
    startPosition: { x: number; y: number; z: number };
    endPosition: { x: number; y: number; z: number };
    curveIntensity: number;
    animationSpeed: number;
  };
  navigationControls: {
    type: string;
    gestures: string[];
  };
}

interface SpatialContext {
  userHeight: number;
  lookDirection: string;
  proximityZone: string;
  environmentalContext: string;
}

interface InteractionSuggestion {
  type: string;
  instruction: string;
  visualCue: string;
  position: { x: number; y: number; z: number };
}

interface VisualLayout {
  primaryContentArea: {
    center: { x: number; y: number; z: number };
    dimensions: { width: number; height: number; depth: number };
  };
  secondaryContentArea: {
    center: { x: number; y: number; z: number };
    dimensions: { width: number; height: number; depth: number };
  };
  navigationZone: {
    center: { x: number; y: number; z: number };
    dimensions: { width: number; height: number; depth: number };
  };
  interactionZones: Array<{
    center: { x: number; y: number; z: number };
    radius: number;
  }>;
}

interface GestureResponse {
  action: string;
  feedback: string;
  visualFeedback?: string;
  audioFeedback?: string;
}

export const arVrService = new ArVrService();