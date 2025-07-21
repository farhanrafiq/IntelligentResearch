import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enhanced user table with authentication and profile information
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isActive: boolean("is_active").default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const searchQueries = pgTable("search_queries", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  query: text("query").notNull(),
  mode: text("mode").notNull().default("research"), // research, summary, eli5
  aiModel: text("ai_model").notNull().default("gpt-4o"),
  thinkingEnabled: boolean("thinking_enabled").default(true),
  searchSources: integer("search_sources").default(10),
  response: text("response"),
  sources: jsonb("sources").$type<SearchSource[]>(),
  reasoning: jsonb("reasoning").$type<string[]>(),
  searchTime: integer("search_time"), // in milliseconds
  totalSources: integer("total_sources"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// AI training data table to store user interactions for model improvement
export const aiTrainingData = pgTable("ai_training_data", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  queryId: integer("query_id"),
  originalQuery: text("original_query").notNull(),
  aiResponse: text("ai_response").notNull(),
  userFeedback: text("user_feedback"), // positive, negative, neutral
  userRating: integer("user_rating"), // 1-5 stars
  improvementSuggestions: text("improvement_suggestions"),
  contextData: jsonb("context_data").$type<Record<string, any>>(),
  modelVersion: text("model_version"),
  trainingStatus: text("training_status").default("pending"), // pending, processed, included
  createdAt: timestamp("created_at").defaultNow(),
});

// User preferences and customization
export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique(),
  defaultSearchMode: text("default_search_mode").default("research"),
  preferredAiModel: text("preferred_ai_model").default("gpt-4o"),
  thinkingEnabledByDefault: boolean("thinking_enabled_by_default").default(true),
  defaultSearchSources: integer("default_search_sources").default(10),
  uiTheme: text("ui_theme").default("light"), // light, dark
  notificationSettings: jsonb("notification_settings").$type<Record<string, boolean>>(),
  privacySettings: jsonb("privacy_settings").$type<Record<string, boolean>>(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const collaborationRooms = pgTable("collaboration_rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdBy: varchar("created_by").notNull(),
  participants: jsonb("participants").$type<string[]>(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Authentication schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  firstName: true,
  lastName: true,
});

export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

// Other schemas
export const insertSearchQuerySchema = createInsertSchema(searchQueries).omit({
  id: true,
  timestamp: true,
});

export const insertCollaborationRoomSchema = createInsertSchema(collaborationRooms).omit({
  id: true,
  createdAt: true,
});

export const insertAiTrainingDataSchema = createInsertSchema(aiTrainingData).omit({
  id: true,
  createdAt: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  updatedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type Login = z.infer<typeof loginSchema>;
export type Register = z.infer<typeof registerSchema>;
export type InsertSearchQuery = z.infer<typeof insertSearchQuerySchema>;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type InsertCollaborationRoom = z.infer<typeof insertCollaborationRoomSchema>;
export type CollaborationRoom = typeof collaborationRooms.$inferSelect;
export type InsertAiTrainingData = z.infer<typeof insertAiTrainingDataSchema>;
export type AiTrainingData = typeof aiTrainingData.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type UserPreferences = typeof userPreferences.$inferSelect;

export interface SearchSource {
  title: string;
  url: string;
  description: string;
  domain: string;
  date?: string;
}

export interface AIResponse {
  content: string;
  reasoning?: string[];
  sources: SearchSource[];
  model: string;
  mode: string;
}

export interface WebSocketMessage {
  type: 'search_start' | 'search_progress' | 'search_complete' | 'collaboration_join' | 'collaboration_leave' | 'collaboration_update';
  data: any;
  userId?: number;
  roomId?: string;
}
