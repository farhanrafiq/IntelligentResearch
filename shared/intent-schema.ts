import { z } from "zod";

// Intent detection and search prediction schemas
export const intentAnalysisSchema = z.object({
  primaryIntent: z.enum([
    "research",
    "factual_lookup", 
    "comparison",
    "explanation",
    "tutorial",
    "news",
    "analysis",
    "creative",
    "troubleshooting",
    "enterprise_data"
  ]),
  confidence: z.number().min(0).max(1),
  secondaryIntents: z.array(z.string()),
  suggestedMode: z.enum(["research", "summary", "eli5"]),
  suggestedSources: z.array(z.string()),
  contextualKeywords: z.array(z.string()),
  complexity: z.enum(["simple", "intermediate", "advanced", "expert"]),
  timeRelevance: z.enum(["realtime", "recent", "historical", "timeless"]),
  language: z.string(),
  searchPatterns: z.array(z.string())
});

export const searchPredictionSchema = z.object({
  nextLikelyQueries: z.array(z.string()),
  relatedTopics: z.array(z.string()),
  followUpQuestions: z.array(z.string()),
  domainSpecificQueries: z.array(z.string()),
  userJourney: z.enum(["beginning", "exploring", "deep_diving", "concluding"])
});

export const userPatternSchema = z.object({
  sessionId: z.string(),
  userId: z.number().optional(),
  searchHistory: z.array(z.string()),
  preferredModes: z.array(z.string()),
  commonTopics: z.array(z.string()),
  averageSessionLength: z.number(),
  searchFrequency: z.string(),
  expertiseLevel: z.enum(["novice", "intermediate", "expert"]),
  preferredComplexity: z.string(),
  interactionPatterns: z.record(z.any())
});

export const enterpriseIntegrationSchema = z.object({
  dataSource: z.enum([
    "confluence",
    "sharepoint", 
    "slack",
    "notion",
    "jira",
    "github",
    "google_drive",
    "dropbox",
    "custom_api"
  ]),
  permissions: z.array(z.string()),
  searchScope: z.array(z.string()),
  filterCriteria: z.record(z.any()),
  authToken: z.string()
});

export const arVrInterfaceSchema = z.object({
  deviceType: z.enum(["ar_headset", "vr_headset", "mobile_ar", "web_ar"]),
  spatialQuery: z.object({
    position: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    orientation: z.object({ x: z.number(), y: z.number(), z: z.number(), w: z.number() }),
    gesture: z.string().optional(),
    voiceCommand: z.string().optional()
  }),
  visualMode: z.enum(["3d_nodes", "holographic_display", "spatial_web", "immersive_timeline"]),
  interactionMode: z.enum(["gaze", "gesture", "voice", "controller"]),
  environmentContext: z.string()
});

export const automationWorkflowSchema = z.object({
  workflowId: z.string(),
  triggerType: z.enum(["scheduled", "webhook", "keyword_mention", "data_change", "user_action"]),
  searchQuery: z.string(),
  automatedActions: z.array(z.object({
    type: z.enum(["email_summary", "slack_notification", "data_export", "report_generation", "api_call"]),
    parameters: z.record(z.any())
  })),
  schedule: z.string().optional(),
  recipients: z.array(z.string()),
  filters: z.record(z.any()).optional()
});

export type IntentAnalysis = z.infer<typeof intentAnalysisSchema>;
export type SearchPrediction = z.infer<typeof searchPredictionSchema>;
export type UserPattern = z.infer<typeof userPatternSchema>;
export type EnterpriseIntegration = z.infer<typeof enterpriseIntegrationSchema>;
export type ArVrInterface = z.infer<typeof arVrInterfaceSchema>;
export type AutomationWorkflow = z.infer<typeof automationWorkflowSchema>;