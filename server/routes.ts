import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeGameIdea } from "./ai";
import { z } from "zod";
import { nanoid } from "nanoid";

const validateIdeaSchema = z.object({
  concept: z.string().min(10, "Concept must be at least 10 characters"),
  targetAudience: z.string().min(5, "Target audience must be at least 5 characters"),
  problem: z.string().min(10, "Problem must be at least 10 characters"),
});

const voteSchema = z.object({
  visitorId: z.string().min(1),
  ideaId: z.string().min(1),
  direction: z.enum(["up", "down"]),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // POST /api/validate - Validate a game idea with AI
  app.post("/api/validate", async (req, res) => {
    try {
      const input = validateIdeaSchema.parse(req.body);
      
      const result = await analyzeGameIdea(
        input.concept,
        input.targetAudience,
        input.problem
      );
      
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
        upvotes: idea.upvotes,
        downvotes: idea.downvotes,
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
        upvotes: idea.upvotes,
        downvotes: idea.downvotes,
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

  // GET /api/leaderboard - Get top ideas by score
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const visitorId = req.query.visitorId as string | undefined;
      const ideas = await storage.getLeaderboardIdeas(10);
      
      let userVotes: Record<string, string> = {};
      if (visitorId) {
        const votes = await storage.getVotesByVisitor(visitorId);
        userVotes = votes.reduce((acc, vote) => {
          acc[vote.ideaId] = vote.direction;
          return acc;
        }, {} as Record<string, string>);
      }
      
      res.json(ideas.map((idea, index) => ({
        id: idea.id,
        rank: index + 1,
        title: idea.concept.slice(0, 80) + (idea.concept.length > 80 ? "..." : ""),
        description: idea.problem.slice(0, 100) + (idea.problem.length > 100 ? "..." : ""),
        heatIndex: idea.heatScore,
        upvotes: idea.upvotes,
        downvotes: idea.downvotes,
        score: idea.upvotes - idea.downvotes,
        userVote: userVotes[idea.id] || null,
        timestamp: idea.timestamp,
      })));
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // POST /api/vote - Vote on an idea
  app.post("/api/vote", async (req, res) => {
    try {
      const input = voteSchema.parse(req.body);
      
      const existingVote = await storage.getVote(input.visitorId, input.ideaId);
      
      if (existingVote) {
        if (existingVote.direction === input.direction) {
          // Same vote - remove it (toggle off)
          await storage.deleteVote(existingVote.id);
          if (input.direction === "up") {
            await storage.decrementUpvotes(input.ideaId);
          } else {
            await storage.decrementDownvotes(input.ideaId);
          }
          return res.json({ action: "removed", direction: null });
        } else {
          // Different direction - switch vote
          await storage.updateVote(existingVote.id, input.direction);
          if (input.direction === "up") {
            await storage.incrementUpvotes(input.ideaId);
            await storage.decrementDownvotes(input.ideaId);
          } else {
            await storage.incrementDownvotes(input.ideaId);
            await storage.decrementUpvotes(input.ideaId);
          }
          return res.json({ action: "switched", direction: input.direction });
        }
      } else {
        // New vote
        await storage.createVote({
          visitorId: input.visitorId,
          ideaId: input.ideaId,
          direction: input.direction,
        });
        if (input.direction === "up") {
          await storage.incrementUpvotes(input.ideaId);
        } else {
          await storage.incrementDownvotes(input.ideaId);
        }
        return res.json({ action: "created", direction: input.direction });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Vote error:", error);
      res.status(500).json({ error: "Failed to vote" });
    }
  });

  return httpServer;
}
