import {
  users,
  searchQueries,
  collaborationRooms,
  aiTrainingData,
  userPreferences,
  type User,
  type UpsertUser,
  type InsertUser,
  type SearchQuery,
  type InsertSearchQuery,
  type CollaborationRoom,
  type InsertCollaborationRoom,
  type AiTrainingData,
  type InsertAiTrainingData,
  type UserPreferences,
  type InsertUserPreferences,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserLastLogin(id: string): Promise<void>;
  verifyPassword(username: string, password: string): Promise<User | null>;

  // Search query operations
  createSearchQuery(query: InsertSearchQuery): Promise<SearchQuery>;
  saveSearchQuery(query: InsertSearchQuery): Promise<SearchQuery>;
  getSearchQueriesByUser(userId: string): Promise<SearchQuery[]>;
  getRecentSearchQueries(limit?: number): Promise<SearchQuery[]>;
  getSearchHistory(userId: string, limit?: number, offset?: number): Promise<SearchQuery[]>;
  getSearchQuery(id: number): Promise<SearchQuery | undefined>;
  getSearchById(id: number): Promise<SearchQuery | undefined>;
  updateSearchResponse(id: number, response: string, reasoning?: string[], searchTime?: number, totalSources?: number): Promise<void>;

  // AI Training operations
  createAiTrainingData(data: InsertAiTrainingData): Promise<AiTrainingData>;
  updateTrainingDataFeedback(id: number, feedback: string, rating?: number, suggestions?: string): Promise<void>;
  getPendingTrainingData(): Promise<AiTrainingData[]>;
  markTrainingDataProcessed(id: number): Promise<void>;

  // User preferences operations
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  upsertUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences>;

  // Collaboration room operations
  createCollaborationRoom(room: InsertCollaborationRoom): Promise<CollaborationRoom>;
  getCollaborationRoom(id: number): Promise<CollaborationRoom | undefined>;
  getActiveCollaborationRooms(): Promise<CollaborationRoom[]>;
  getUserCollaborationRooms(userId: number): Promise<CollaborationRoom[]>;
  updateCollaborationRoomParticipants(id: number, participants: string[]): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const userId = nanoid();
    
    const [user] = await db
      .insert(users)
      .values({
        id: userId,
        username: userData.username,
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
      })
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserLastLogin(id: string): Promise<void> {
    await db
      .update(users)
      .set({ lastLogin: new Date() })
      .where(eq(users.id, id));
  }

  async verifyPassword(username: string, password: string): Promise<User | null> {
    const user = await this.getUserByUsername(username);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  // Search query operations
  async createSearchQuery(queryData: InsertSearchQuery): Promise<SearchQuery> {
    const [query] = await db
      .insert(searchQueries)
      .values(queryData)
      .returning();
    return query;
  }

  async getSearchQueriesByUser(userId: string): Promise<SearchQuery[]> {
    return await db
      .select()
      .from(searchQueries)
      .where(eq(searchQueries.userId, userId))
      .orderBy(desc(searchQueries.timestamp));
  }

  async getRecentSearchQueries(limit: number = 10): Promise<SearchQuery[]> {
    return await db
      .select()
      .from(searchQueries)
      .orderBy(desc(searchQueries.timestamp))
      .limit(limit);
  }

  async saveSearchQuery(queryData: InsertSearchQuery): Promise<SearchQuery> {
    return await this.createSearchQuery(queryData);
  }

  async getSearchHistory(userId: string, limit = 50, offset = 0): Promise<SearchQuery[]> {
    return await db
      .select()
      .from(searchQueries)
      .where(eq(searchQueries.userId, userId))
      .orderBy(desc(searchQueries.timestamp))
      .limit(limit)
      .offset(offset);
  }

  async getSearchById(id: number): Promise<SearchQuery | undefined> {
    return await this.getSearchQuery(id);
  }

  async getSearchQuery(id: number): Promise<SearchQuery | undefined> {
    const [query] = await db
      .select()
      .from(searchQueries)
      .where(eq(searchQueries.id, id));
    return query || undefined;
  }

  async updateSearchResponse(id: number, response: string, reasoning?: string[], searchTime?: number, totalSources?: number): Promise<void> {
    await db
      .update(searchQueries)
      .set({ 
        response, 
        reasoning,
        searchTime,
        totalSources 
      })
      .where(eq(searchQueries.id, id));
  }

  // AI Training operations
  async createAiTrainingData(data: InsertAiTrainingData): Promise<AiTrainingData> {
    const [trainingData] = await db
      .insert(aiTrainingData)
      .values(data)
      .returning();
    return trainingData;
  }

  async updateTrainingDataFeedback(id: number, feedback: string, rating?: number, suggestions?: string): Promise<void> {
    await db
      .update(aiTrainingData)
      .set({ 
        userFeedback: feedback,
        userRating: rating,
        improvementSuggestions: suggestions 
      })
      .where(eq(aiTrainingData.id, id));
  }

  async getPendingTrainingData(): Promise<AiTrainingData[]> {
    return await db
      .select()
      .from(aiTrainingData)
      .where(eq(aiTrainingData.trainingStatus, "pending"));
  }

  async markTrainingDataProcessed(id: number): Promise<void> {
    await db
      .update(aiTrainingData)
      .set({ trainingStatus: "processed" })
      .where(eq(aiTrainingData.id, id));
  }

  // User preferences operations
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [prefs] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));
    return prefs || undefined;
  }

  async upsertUserPreferences(preferences: InsertUserPreferences): Promise<UserPreferences> {
    const [prefs] = await db
      .insert(userPreferences)
      .values(preferences)
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          ...preferences,
          updatedAt: new Date(),
        },
      })
      .returning();
    return prefs;
  }

  // Collaboration room operations
  async createCollaborationRoom(roomData: InsertCollaborationRoom): Promise<CollaborationRoom> {
    const [room] = await db
      .insert(collaborationRooms)
      .values(roomData)
      .returning();
    return room;
  }

  async getCollaborationRoom(id: number): Promise<CollaborationRoom | undefined> {
    const [room] = await db
      .select()
      .from(collaborationRooms)
      .where(eq(collaborationRooms.id, id));
    return room || undefined;
  }

  async getActiveCollaborationRooms(): Promise<CollaborationRoom[]> {
    return await db
      .select()
      .from(collaborationRooms)
      .where(eq(collaborationRooms.isActive, true));
  }

  async getUserCollaborationRooms(userId: number): Promise<CollaborationRoom[]> {
    return await db
      .select()
      .from(collaborationRooms)
      .where(eq(collaborationRooms.createdBy, userId.toString()));
  }

  async updateCollaborationRoomParticipants(id: number, participants: string[]): Promise<void> {
    await db
      .update(collaborationRooms)
      .set({ participants })
      .where(eq(collaborationRooms.id, id));
  }
}

export const storage = new DatabaseStorage();