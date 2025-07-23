import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique(),
  password: text("password"),
  email: text("email").unique(),
  name: text("name"),
  googleId: text("google_id").unique(),
  profileImageUrl: text("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const searchQueries = pgTable("search_queries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  query: text("query").notNull(),
  mode: text("mode").notNull().default("research"), // research, summary, eli5
  aiModel: text("ai_model").notNull().default("gpt-4o"),
  thinkingEnabled: boolean("thinking_enabled").default(true),
  searchSources: integer("search_sources").default(10),
  response: text("response"),
  sources: jsonb("sources").$type<SearchSource[]>(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const collaborationRooms = pgTable("collaboration_rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdBy: integer("created_by").notNull(),
  participants: jsonb("participants").$type<number[]>(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  name: true,
  googleId: true,
  profileImageUrl: true,
});

export const insertSearchQuerySchema = createInsertSchema(searchQueries).omit({
  id: true,
  timestamp: true,
});

export const insertCollaborationRoomSchema = createInsertSchema(collaborationRooms).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertSearchQuery = z.infer<typeof insertSearchQuerySchema>;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type InsertCollaborationRoom = z.infer<typeof insertCollaborationRoomSchema>;
export type CollaborationRoom = typeof collaborationRooms.$inferSelect;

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
