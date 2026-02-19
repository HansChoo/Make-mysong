import { eq, desc } from "drizzle-orm";
import { db } from "./db";
import {
  users, projects, songs, chatMessages, wishlist,
  type User, type InsertUser,
  type Project, type InsertProject,
  type Song, type InsertSong,
  type ChatMessage, type InsertChatMessage,
  type InsertWishlist, type Wishlist,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getProjects(): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, updates: Partial<InsertProject>): Promise<Project | undefined>;

  getSongs(): Promise<Song[]>;
  getSong(id: number): Promise<Song | undefined>;
  createSong(song: InsertSong): Promise<Song>;

  getWishlist(): Promise<Wishlist[]>;
  getWishlistSongs(): Promise<Song[]>;
  addToWishlist(songId: number): Promise<Wishlist>;
  removeFromWishlist(songId: number): Promise<void>;

  getChatMessages(projectId: number): Promise<ChatMessage[]>;
  createChatMessage(msg: InsertChatMessage): Promise<ChatMessage>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async getProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [created] = await db.insert(projects).values(project).returning();
    return created;
  }

  async updateProject(id: number, updates: Partial<InsertProject>): Promise<Project | undefined> {
    const [updated] = await db.update(projects).set(updates).where(eq(projects.id, id)).returning();
    return updated;
  }

  async getSongs(): Promise<Song[]> {
    return db.select().from(songs).orderBy(desc(songs.createdAt));
  }

  async getSong(id: number): Promise<Song | undefined> {
    const [song] = await db.select().from(songs).where(eq(songs.id, id));
    return song;
  }

  async createSong(song: InsertSong): Promise<Song> {
    const [created] = await db.insert(songs).values(song).returning();
    return created;
  }

  async getWishlist(): Promise<Wishlist[]> {
    return db.select().from(wishlist).orderBy(desc(wishlist.createdAt));
  }

  async getWishlistSongs(): Promise<Song[]> {
    const items = await db.select().from(wishlist);
    if (items.length === 0) return [];
    const songIds = items.map((w) => w.songId);
    const allSongs = await db.select().from(songs);
    return allSongs.filter((s) => songIds.includes(s.id));
  }

  async addToWishlist(songId: number): Promise<Wishlist> {
    const [item] = await db.insert(wishlist).values({ songId }).returning();
    return item;
  }

  async removeFromWishlist(songId: number): Promise<void> {
    await db.delete(wishlist).where(eq(wishlist.songId, songId));
  }

  async getChatMessages(projectId: number): Promise<ChatMessage[]> {
    return db.select().from(chatMessages).where(eq(chatMessages.projectId, projectId)).orderBy(chatMessages.createdAt);
  }

  async createChatMessage(msg: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values(msg).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
