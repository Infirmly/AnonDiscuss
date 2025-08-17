import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertThreadSchema, insertReplySchema, insertUserSchema, loginSchema } from "@shared/schema";
import { z } from "zod";
import session from "express-session";
import connectPg from "connect-pg-simple";

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  const pgSession = connectPg(session);
  app.use(session({
    store: new pgSession({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      tableName: 'sessions',
    }),
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }));


  // Get all threads with optional filtering
  app.get("/api/threads", async (req, res) => {
    try {
      const { category, search, sortBy } = req.query;
      const threads = await storage.getThreads(
        category as string,
        search as string,
        sortBy as string
      );
      res.json(threads);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch threads" });
    }
  });

  // Get a specific thread
  app.get("/api/threads/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const thread = await storage.getThread(id);
      
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      // Increment view count
      await storage.incrementViewCount(id);
      
      res.json(thread);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch thread" });
    }
  });

  // Create a new thread
  app.post("/api/threads", async (req: any, res) => {
    try {
      const validatedData = insertThreadSchema.parse(req.body);
      const thread = await storage.createThread(validatedData);
      res.status(201).json(thread);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid thread data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create thread" });
    }
  });

  // Delete a thread
  app.delete("/api/threads/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteThread(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Thread not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete thread" });
    }
  });

  // Get replies for a thread
  app.get("/api/threads/:threadId/replies", async (req, res) => {
    try {
      const { threadId } = req.params;
      const replies = await storage.getRepliesByThread(threadId);
      res.json(replies);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch replies" });
    }
  });

  // Create a reply
  app.post("/api/replies", async (req: any, res) => {
    try {
      const validatedData = insertReplySchema.parse(req.body);
      const reply = await storage.createReply(validatedData);
      res.status(201).json(reply);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid reply data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create reply" });
    }
  });

  // Delete a reply
  app.delete("/api/replies/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteReply(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Reply not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete reply" });
    }
  });

  // Get category counts
  app.get("/api/categories/counts", async (req, res) => {
    try {
      const counts = await storage.getCategoryCounts();
      res.json(counts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch category counts" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
