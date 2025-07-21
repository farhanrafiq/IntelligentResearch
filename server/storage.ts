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

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private searchQueries: Map<number, SearchQuery>;
  private collaborationRooms: Map<number, CollaborationRoom>;
  private userIdCounter: number;
  private queryIdCounter: number;
  private roomIdCounter: number;

  constructor() {
    this.users = new Map();
    this.searchQueries = new Map();
    this.collaborationRooms = new Map();
    this.userIdCounter = 1;
    this.queryIdCounter = 1;
    this.roomIdCounter = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createSearchQuery(insertQuery: InsertSearchQuery): Promise<SearchQuery> {
    const id = this.queryIdCounter++;
    const query: SearchQuery = { 
      id,
      userId: insertQuery.userId ?? null,
      query: insertQuery.query,
      mode: insertQuery.mode ?? "research",
      aiModel: insertQuery.aiModel ?? "gpt-4o",
      response: insertQuery.response ?? null,
      sources: insertQuery.sources ?? null,
      timestamp: new Date() 
    };
    this.searchQueries.set(id, query);
    return query;
  }

  async getSearchHistory(userId?: number, limit: number = 50): Promise<SearchQuery[]> {
    const queries = Array.from(this.searchQueries.values())
      .filter(q => !userId || q.userId === userId)
      .sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0))
      .slice(0, limit);
    return queries;
  }

  async getSearchQuery(id: number): Promise<SearchQuery | undefined> {
    return this.searchQueries.get(id);
  }

  async updateSearchQuery(id: number, updates: Partial<SearchQuery>): Promise<SearchQuery | undefined> {
    const existing = this.searchQueries.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.searchQueries.set(id, updated);
    return updated;
  }

  async createCollaborationRoom(insertRoom: InsertCollaborationRoom): Promise<CollaborationRoom> {
    const id = this.roomIdCounter++;
    const room: CollaborationRoom = {
      id,
      name: insertRoom.name,
      createdBy: insertRoom.createdBy,
      participants: insertRoom.participants ?? null,
      isActive: insertRoom.isActive ?? true,
      createdAt: new Date()
    };
    this.collaborationRooms.set(id, room);
    return room;
  }

  async getCollaborationRoom(id: number): Promise<CollaborationRoom | undefined> {
    return this.collaborationRooms.get(id);
  }

  async updateCollaborationRoom(id: number, updates: Partial<CollaborationRoom>): Promise<CollaborationRoom | undefined> {
    const existing = this.collaborationRooms.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.collaborationRooms.set(id, updated);
    return updated;
  }

  async getUserCollaborationRooms(userId: number): Promise<CollaborationRoom[]> {
    return Array.from(this.collaborationRooms.values())
      .filter(room => 
        room.createdBy === userId || 
        (room.participants && room.participants.includes(userId))
      )
      .filter(room => room.isActive);
  }
}

export const storage = new MemStorage();
