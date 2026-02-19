import { eq, desc, and, gte, count, sql } from "drizzle-orm";
import { db } from "./db";
import {
  users, projects, songs, chatMessages, wishlist, credits, creditTransactions,
  type User, type InsertUser,
  type Project, type InsertProject,
  type Song, type InsertSong,
  type ChatMessage, type InsertChatMessage,
  type InsertWishlist, type Wishlist,
  type Credits, type InsertCredits,
  type CreditTransaction, type InsertCreditTransaction,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getProjects(userId: string): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, updates: Partial<InsertProject>): Promise<Project | undefined>;

  getSongs(): Promise<Song[]>;
  getSong(id: number): Promise<Song | undefined>;
  createSong(song: InsertSong): Promise<Song>;

  getWishlist(userId: string): Promise<Wishlist[]>;
  getWishlistSongs(userId: string): Promise<Song[]>;
  addToWishlist(userId: string, songId: number): Promise<Wishlist>;
  removeFromWishlist(userId: string, songId: number): Promise<void>;

  getChatMessages(projectId: number): Promise<ChatMessage[]>;
  createChatMessage(msg: InsertChatMessage): Promise<ChatMessage>;

  getCredits(userId: string): Promise<Credits | undefined>;
  getOrCreateCredits(userId: string): Promise<Credits>;
  addCredits(userId: string, amount: number): Promise<Credits>;
  deductCredit(userId: string): Promise<Credits>;
  getTodayUsageCount(userId: string): Promise<number>;
  createCreditTransaction(tx: InsertCreditTransaction): Promise<CreditTransaction>;
  getCreditTransactions(userId: string): Promise<CreditTransaction[]>;

  // Admin methods
  getAllProjects(): Promise<Project[]>;
  updateSong(id: number, updates: Partial<InsertSong>): Promise<Song | undefined>;
  deleteSong(id: number): Promise<void>;
  getAllCredits(): Promise<Credits[]>;
  adjustCredits(userId: string, amount: number, description: string): Promise<Credits>;
  getDashboardStats(): Promise<{ totalProjects: number; activeChats: number; totalSongs: number; totalCredits: number }>;
  getAllCreditTransactions(): Promise<CreditTransaction[]>;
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

  async getProjects(userId: string): Promise<Project[]> {
    return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.createdAt));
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

  async getWishlist(userId: string): Promise<Wishlist[]> {
    return db.select().from(wishlist).where(eq(wishlist.userId, userId)).orderBy(desc(wishlist.createdAt));
  }

  async getWishlistSongs(userId: string): Promise<Song[]> {
    const items = await db.select().from(wishlist).where(eq(wishlist.userId, userId));
    if (items.length === 0) return [];
    const songIds = items.map((w) => w.songId);
    const allSongs = await db.select().from(songs);
    return allSongs.filter((s) => songIds.includes(s.id));
  }

  async addToWishlist(userId: string, songId: number): Promise<Wishlist> {
    const [item] = await db.insert(wishlist).values({ userId, songId }).returning();
    return item;
  }

  async removeFromWishlist(userId: string, songId: number): Promise<void> {
    await db.delete(wishlist).where(and(eq(wishlist.userId, userId), eq(wishlist.songId, songId)));
  }

  async getChatMessages(projectId: number): Promise<ChatMessage[]> {
    return db.select().from(chatMessages).where(eq(chatMessages.projectId, projectId)).orderBy(chatMessages.createdAt);
  }

  async createChatMessage(msg: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values(msg).returning();
    return created;
  }

  async getCredits(userId: string): Promise<Credits | undefined> {
    const [row] = await db.select().from(credits).where(eq(credits.userId, userId));
    return row;
  }

  async getOrCreateCredits(userId: string): Promise<Credits> {
    let row = await this.getCredits(userId);
    if (!row) {
      const [created] = await db.insert(credits).values({ userId, balance: 0 }).returning();
      row = created;
    }
    return row;
  }

  async addCredits(userId: string, amount: number): Promise<Credits> {
    const current = await this.getOrCreateCredits(userId);
    const [updated] = await db
      .update(credits)
      .set({ balance: current.balance + amount })
      .where(eq(credits.userId, userId))
      .returning();
    return updated;
  }

  async deductCredit(userId: string): Promise<Credits> {
    const current = await this.getOrCreateCredits(userId);
    if (current.balance <= 0) throw new Error("Insufficient credits");
    const [updated] = await db
      .update(credits)
      .set({ balance: current.balance - 1 })
      .where(eq(credits.userId, userId))
      .returning();
    return updated;
  }

  async getTodayUsageCount(userId: string): Promise<number> {
    const now = new Date();
    const kstOffset = 9 * 60 * 60 * 1000;
    const kstNow = new Date(now.getTime() + kstOffset);
    const todayStart = new Date(Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate()) - kstOffset);
    const rows = await db
      .select()
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.userId, userId),
          eq(creditTransactions.type, "usage"),
          gte(creditTransactions.createdAt, todayStart)
        )
      );
    return rows.length;
  }

  async createCreditTransaction(tx: InsertCreditTransaction): Promise<CreditTransaction> {
    const [created] = await db.insert(creditTransactions).values(tx).returning();
    return created;
  }

  async getCreditTransactions(userId: string): Promise<CreditTransaction[]> {
    return db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.userId, userId))
      .orderBy(desc(creditTransactions.createdAt));
  }

  async getAllProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async updateSong(id: number, updates: Partial<InsertSong>): Promise<Song | undefined> {
    const [updated] = await db.update(songs).set(updates).where(eq(songs.id, id)).returning();
    return updated;
  }

  async deleteSong(id: number): Promise<void> {
    await db.delete(wishlist).where(eq(wishlist.songId, id));
    await db.delete(songs).where(eq(songs.id, id));
  }

  async getAllCredits(): Promise<Credits[]> {
    return db.select().from(credits).orderBy(desc(credits.balance));
  }

  async adjustCredits(userId: string, amount: number, description: string): Promise<Credits> {
    const current = await this.getOrCreateCredits(userId);
    const newBalance = Math.max(0, current.balance + amount);
    const [updated] = await db
      .update(credits)
      .set({ balance: newBalance })
      .where(eq(credits.userId, userId))
      .returning();
    await this.createCreditTransaction({
      userId,
      type: amount > 0 ? "admin_add" : "admin_deduct",
      amount,
      description,
    });
    return updated;
  }

  async getDashboardStats(): Promise<{ totalProjects: number; activeChats: number; totalSongs: number; totalCredits: number }> {
    const [projectCount] = await db.select({ value: count() }).from(projects);
    const [activeChatCount] = await db.select({ value: count() }).from(projects).where(eq(projects.chatStatus, "open"));
    const [songCount] = await db.select({ value: count() }).from(songs);
    const allCredits = await db.select().from(credits);
    const totalCredits = allCredits.reduce((sum, c) => sum + c.balance, 0);
    return {
      totalProjects: projectCount.value,
      activeChats: activeChatCount.value,
      totalSongs: songCount.value,
      totalCredits,
    };
  }

  async getAllCreditTransactions(): Promise<CreditTransaction[]> {
    return db.select().from(creditTransactions).orderBy(desc(creditTransactions.createdAt)).limit(200);
  }
}

export const storage = new DatabaseStorage();
