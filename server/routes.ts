import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeGameIdea } from "./ai";
import { insertGameIdeaSchema } from "@shared/schema";
import { z } from "zod";
import { nanoid } from "nanoid";

const validateIdeaSchema = z.object({
  concept: z.string().min(10, "Concept must be at least 10 characters"),
  targetAudience: z.string().min(5, "Target audience must be at least 5 characters"),
  problem: z.string().min(10, "Problem must be at least 10 characters"),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // POST /api/validate - Validate a game idea with AI
  app.post("/api/validate", async (req, res) => {
    try {
      const input = validateIdeaSchema.parse(req.body);
      
      // Call OpenAI to analyze the idea
      const result = await analyzeGameIdea(
        input.concept,
        input.targetAudience,
        input.problem
      );
      
      // Save to database
      const gameIdea = await storage.createGameIdea({
        id: nanoid(),
        concept: input.concept,
        targetAudience: input.targetAudience,
        problem: input.problem,
        heatScore: result.score,
        label: result.label,
        summary: result.summary,
        competitors: result.competitors,
        differentiation: result.differentiation,
        risks: result.risks,
        nextSteps: result.nextSteps,
        drivers: result.drivers,
      });
      
      res.json({
        id: gameIdea.id,
        result: {
          score: gameIdea.heatScore,
          fireCount: gameIdea.heatScore,
          label: gameIdea.label,
          summary: gameIdea.summary,
          competitors: gameIdea.competitors,
          differentiation: gameIdea.differentiation,
          risks: gameIdea.risks,
          nextSteps: gameIdea.nextSteps,
          drivers: gameIdea.drivers,
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Validation error:", error);
      res.status(500).json({ error: "Failed to validate game idea" });
    }
  });
  
  // GET /api/ideas - Get all validated ideas
  app.get("/api/ideas", async (req, res) => {
    try {
      const ideas = await storage.getAllGameIdeas();
      res.json(ideas.map(idea => ({
        id: idea.id,
        concept: idea.concept,
        targetAudience: idea.targetAudience,
        problem: idea.problem,
        timestamp: idea.timestamp,
        result: {
          score: idea.heatScore,
          fireCount: idea.heatScore,
          label: idea.label,
          summary: idea.summary,
          competitors: idea.competitors,
          differentiation: idea.differentiation,
          risks: idea.risks,
          nextSteps: idea.nextSteps,
          drivers: idea.drivers,
        }
      })));
    } catch (error) {
      console.error("Error fetching ideas:", error);
      res.status(500).json({ error: "Failed to fetch ideas" });
    }
  });
  
  // GET /api/ideas/:id - Get a specific idea
  app.get("/api/ideas/:id", async (req, res) => {
    try {
      const idea = await storage.getGameIdea(req.params.id);
      if (!idea) {
        return res.status(404).json({ error: "Idea not found" });
      }
      
      res.json({
        id: idea.id,
        concept: idea.concept,
        targetAudience: idea.targetAudience,
        problem: idea.problem,
        timestamp: idea.timestamp,
        result: {
          score: idea.heatScore,
          fireCount: idea.heatScore,
          label: idea.label,
          summary: idea.summary,
          competitors: idea.competitors,
          differentiation: idea.differentiation,
          risks: idea.risks,
          nextSteps: idea.nextSteps,
          drivers: idea.drivers,
        }
      });
    } catch (error) {
      console.error("Error fetching idea:", error);
      res.status(500).json({ error: "Failed to fetch idea" });
    }
  });

  return httpServer;
}
