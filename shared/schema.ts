import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anonymousName: text("anonymous_name").notNull().unique(),
  email: text("email"),
  password: text("password").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const threads = pgTable("threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  authorId: varchar("author_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  replyCount: integer("reply_count").default(0).notNull(),
  viewCount: integer("view_count").default(0).notNull(),
});

export const replies = pgTable("replies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").notNull().references(() => threads.id),
  content: text("content").notNull(),
  authorId: varchar("author_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: text("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const insertUserSchema = createInsertSchema(users).pick({
  anonymousName: true,
  email: true,
  password: true,
}).extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
  email: z.string().email().optional(),
});

export const loginSchema = z.object({
  anonymousName: z.string().min(1, "Anonymous name is required"),
  password: z.string().min(1, "Password is required"),
});

export const insertThreadSchema = createInsertSchema(threads).pick({
  title: true,
  content: true,
  category: true,
  authorId: true,
});

export const insertReplySchema = createInsertSchema(replies).pick({
  threadId: true,
  content: true,
  authorId: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginData = z.infer<typeof loginSchema>;
export type Thread = typeof threads.$inferSelect & { authorName?: string | null };
export type InsertThread = z.infer<typeof insertThreadSchema>;
export type Reply = typeof replies.$inferSelect & { authorName?: string | null };
export type InsertReply = z.infer<typeof insertReplySchema>;
