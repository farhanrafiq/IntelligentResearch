import { 
  users, 
  searchQueries, 
  collaborationRooms,
  type User, 
  type InsertUser, 
  type SearchQuery, 
  type InsertSearchQuery,
  type CollaborationRoom,
  type InsertCollaborationRoom,
  type SearchSource
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Search query operations
  createSearchQuery(query: InsertSearchQuery): Promise<SearchQuery>;
  getSearchHistory(userId?: number, limit?: number): Promise<SearchQuery[]>;
  getSearchQuery(id: number): Promise<SearchQuery | undefined>;
  updateSearchQuery(id: number, updates: Partial<SearchQuery>): Promise<SearchQuery | undefined>;

  // Collaboration operations
  createCollaborationRoom(room: InsertCollaborationRoom): Promise<CollaborationRoom>;
  getCollaborationRoom(id: number): Promise<CollaborationRoom | undefined>;
  updateCollaborationRoom(id: number, updates: Partial<CollaborationRoom>): Promise<CollaborationRoom | undefined>;
  getUserCollaborationRooms(userId: number): Promise<CollaborationRoom[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createSearchQuery(insertQuery: InsertSearchQuery): Promise<SearchQuery> {
    const queryData = {
      ...insertQuery,
      sources: insertQuery.sources as any // Type assertion for JSON column
    };
    const [query] = await db
      .insert(searchQueries)
      .values(queryData)
      .returning();
    return query;
  }

  async getSearchHistory(userId?: number, limit: number = 50): Promise<SearchQuery[]> {
    const baseQuery = db.select().from(searchQueries);
    
    if (userId) {
      const results = await baseQuery
        .where(eq(searchQueries.userId, userId))
        .orderBy(searchQueries.timestamp)
        .limit(limit);
      return results;
    }
    
    const results = await baseQuery
      .orderBy(searchQueries.timestamp)
      .limit(limit);
    
    return results;
  }

  async getSearchQuery(id: number): Promise<SearchQuery | undefined> {
    const [query] = await db.select().from(searchQueries).where(eq(searchQueries.id, id));
    return query || undefined;
  }

  async updateSearchQuery(id: number, updates: Partial<SearchQuery>): Promise<SearchQuery | undefined> {
    const [updated] = await db
      .update(searchQueries)
      .set(updates)
      .where(eq(searchQueries.id, id))
      .returning();
    return updated || undefined;
  }

  async createCollaborationRoom(insertRoom: InsertCollaborationRoom): Promise<CollaborationRoom> {
    const roomData = {
      ...insertRoom,
      participants: insertRoom.participants as any // Type assertion for JSON column
    };
    const [room] = await db
      .insert(collaborationRooms)
      .values(roomData)
      .returning();
    return room;
  }

  async getCollaborationRoom(id: number): Promise<CollaborationRoom | undefined> {
    const [room] = await db.select().from(collaborationRooms).where(eq(collaborationRooms.id, id));
    return room || undefined;
  }

  async updateCollaborationRoom(id: number, updates: Partial<CollaborationRoom>): Promise<CollaborationRoom | undefined> {
    const [updated] = await db
      .update(collaborationRooms)
      .set(updates)
      .where(eq(collaborationRooms.id, id))
      .returning();
    return updated || undefined;
  }

  async getUserCollaborationRooms(userId: number): Promise<CollaborationRoom[]> {
    return await db
      .select()
      .from(collaborationRooms)
      .where(eq(collaborationRooms.createdBy, userId));
  }
}

export const storage = new DatabaseStorage();
