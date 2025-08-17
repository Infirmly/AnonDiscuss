import { type User, type InsertUser, type Thread, type InsertThread, type Reply, type InsertReply, type LoginData, users, threads, replies } from "@shared/schema";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByAnonymousName(anonymousName: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  verifyUser(loginData: LoginData): Promise<User | null>;
  
  getThreads(category?: string, search?: string, sortBy?: string): Promise<Thread[]>;
  getThread(id: string): Promise<Thread | undefined>;
  createThread(thread: InsertThread): Promise<Thread>;
  deleteThread(id: string): Promise<boolean>;
  incrementViewCount(id: string): Promise<void>;
  updateReplyCount(threadId: string, count: number): Promise<void>;
  
  getRepliesByThread(threadId: string): Promise<Reply[]>;
  createReply(reply: InsertReply): Promise<Reply>;
  deleteReply(id: string): Promise<boolean>;
  
  getCategoryCounts(): Promise<Record<string, number>>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByAnonymousName(anonymousName: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.anonymousName, anonymousName));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        password: hashedPassword,
      })
      .returning();
    return user;
  }

  async verifyUser(loginData: LoginData): Promise<User | null> {
    const user = await this.getUserByAnonymousName(loginData.anonymousName);
    if (!user) return null;
    
    const passwordValid = await bcrypt.compare(loginData.password, user.password);
    return passwordValid ? user : null;
  }

  async getThreads(category?: string, search?: string, sortBy?: string): Promise<Thread[]> {
    let baseQuery = db.select({
      id: threads.id,
      title: threads.title,
      content: threads.content,
      category: threads.category,
      authorId: threads.authorId,
      authorName: users.anonymousName,
      createdAt: threads.createdAt,
      replyCount: threads.replyCount,
      viewCount: threads.viewCount,
    }).from(threads)
    .leftJoin(users, eq(threads.authorId, users.id));

    if (category && category !== 'all') {
      baseQuery = baseQuery.where(eq(threads.category, category));
    }

    const allThreads = await baseQuery;

    // Sort in JavaScript for now (in production, use ORDER BY in SQL)
    switch (sortBy) {
      case 'newest':
        allThreads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'oldest':
        allThreads.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'most-replies':
        allThreads.sort((a, b) => b.replyCount - a.replyCount);
        break;
      default: // latest activity
        allThreads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return allThreads;
  }

  async getThread(id: string): Promise<Thread | undefined> {
    const [result] = await db.select({
      id: threads.id,
      title: threads.title,
      content: threads.content,
      category: threads.category,
      authorId: threads.authorId,
      authorName: users.anonymousName,
      createdAt: threads.createdAt,
      replyCount: threads.replyCount,
      viewCount: threads.viewCount,
    }).from(threads)
    .leftJoin(users, eq(threads.authorId, users.id))
    .where(eq(threads.id, id));
    return result || undefined;
  }

  async createThread(threadData: InsertThread): Promise<Thread> {
    const [thread] = await db
      .insert(threads)
      .values(threadData)
      .returning();
    return thread;
  }

  async deleteThread(id: string): Promise<boolean> {
    // Delete replies first (foreign key constraint)
    await db.delete(replies).where(eq(replies.threadId, id));
    
    const result = await db.delete(threads).where(eq(threads.id, id));
    return (result.rowCount || 0) > 0;
  }

  async incrementViewCount(id: string): Promise<void> {
    await db
      .update(threads)
      .set({ viewCount: sql`${threads.viewCount} + 1` })
      .where(eq(threads.id, id));
  }

  async updateReplyCount(threadId: string, count: number): Promise<void> {
    await db
      .update(threads)
      .set({ replyCount: count })
      .where(eq(threads.id, threadId));
  }

  async getRepliesByThread(threadId: string): Promise<Reply[]> {
    const threadReplies = await db
      .select({
        id: replies.id,
        threadId: replies.threadId,
        content: replies.content,
        authorId: replies.authorId,
        authorName: users.anonymousName,
        createdAt: replies.createdAt,
      })
      .from(replies)
      .leftJoin(users, eq(replies.authorId, users.id))
      .where(eq(replies.threadId, threadId))
      .orderBy(replies.createdAt);
    return threadReplies;
  }

  async createReply(replyData: InsertReply): Promise<Reply> {
    const [reply] = await db
      .insert(replies)
      .values(replyData)
      .returning();
    
    // Update reply count for the thread
    const currentReplies = await this.getRepliesByThread(replyData.threadId);
    await this.updateReplyCount(replyData.threadId, currentReplies.length);
    
    return reply;
  }

  async deleteReply(id: string): Promise<boolean> {
    const [reply] = await db.select().from(replies).where(eq(replies.id, id));
    if (!reply) return false;
    
    const result = await db.delete(replies).where(eq(replies.id, id));
    if ((result.rowCount || 0) > 0) {
      // Update reply count for the thread
      const currentReplies = await this.getRepliesByThread(reply.threadId);
      await this.updateReplyCount(reply.threadId, currentReplies.length - 1);
      return true;
    }
    return false;
  }

  async getCategoryCounts(): Promise<Record<string, number>> {
    const allThreads = await db.select().from(threads);
    const counts: Record<string, number> = {};
    
    allThreads.forEach(thread => {
      counts[thread.category] = (counts[thread.category] || 0) + 1;
    });
    
    return counts;
  }
}

export const storage = new DatabaseStorage();
