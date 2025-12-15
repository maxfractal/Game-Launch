import { type GameIdea, type InsertGameIdea, type Vote, type InsertVote, gameIdeas, votes } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  createGameIdea(idea: InsertGameIdea): Promise<GameIdea>;
  getGameIdea(id: string): Promise<GameIdea | undefined>;
  getAllGameIdeas(limit?: number): Promise<GameIdea[]>;
  getLeaderboardIdeas(limit?: number): Promise<GameIdea[]>;
  
  getVote(visitorId: string, ideaId: string): Promise<Vote | undefined>;
  createVote(vote: InsertVote): Promise<Vote>;
  updateVote(id: string, direction: string): Promise<Vote>;
  deleteVote(id: string): Promise<void>;
  incrementUpvotes(ideaId: string): Promise<void>;
  decrementUpvotes(ideaId: string): Promise<void>;
  incrementDownvotes(ideaId: string): Promise<void>;
  decrementDownvotes(ideaId: string): Promise<void>;
  getVotesByVisitor(visitorId: string): Promise<Vote[]>;
}

export class DatabaseStorage implements IStorage {
  async createGameIdea(idea: InsertGameIdea): Promise<GameIdea> {
    const [gameIdea] = await db.insert(gameIdeas).values(idea).returning();
    return gameIdea;
  }

  async getGameIdea(id: string): Promise<GameIdea | undefined> {
    const [idea] = await db.select().from(gameIdeas).where(eq(gameIdeas.id, id));
    return idea;
  }

  async getAllGameIdeas(limit: number = 50): Promise<GameIdea[]> {
    return await db.select().from(gameIdeas).orderBy(desc(gameIdeas.timestamp)).limit(limit);
  }

  async getLeaderboardIdeas(limit: number = 10): Promise<GameIdea[]> {
    return await db
      .select()
      .from(gameIdeas)
      .orderBy(
        desc(sql`${gameIdeas.upvotes} - ${gameIdeas.downvotes}`),
        desc(gameIdeas.heatScore),
        desc(gameIdeas.timestamp)
      )
      .limit(limit);
  }

  async getVote(visitorId: string, ideaId: string): Promise<Vote | undefined> {
    const [vote] = await db.select().from(votes).where(
      and(eq(votes.visitorId, visitorId), eq(votes.ideaId, ideaId))
    );
    return vote;
  }

  async createVote(vote: InsertVote): Promise<Vote> {
    const [newVote] = await db.insert(votes).values(vote).returning();
    return newVote;
  }

  async updateVote(id: string, direction: string): Promise<Vote> {
    const [updated] = await db.update(votes).set({ direction }).where(eq(votes.id, id)).returning();
    return updated;
  }

  async deleteVote(id: string): Promise<void> {
    await db.delete(votes).where(eq(votes.id, id));
  }

  async incrementUpvotes(ideaId: string): Promise<void> {
    await db.update(gameIdeas)
      .set({ upvotes: sql`${gameIdeas.upvotes} + 1` })
      .where(eq(gameIdeas.id, ideaId));
  }

  async decrementUpvotes(ideaId: string): Promise<void> {
    await db.update(gameIdeas)
      .set({ upvotes: sql`GREATEST(${gameIdeas.upvotes} - 1, 0)` })
      .where(eq(gameIdeas.id, ideaId));
  }

  async incrementDownvotes(ideaId: string): Promise<void> {
    await db.update(gameIdeas)
      .set({ downvotes: sql`${gameIdeas.downvotes} + 1` })
      .where(eq(gameIdeas.id, ideaId));
  }

  async decrementDownvotes(ideaId: string): Promise<void> {
    await db.update(gameIdeas)
      .set({ downvotes: sql`GREATEST(${gameIdeas.downvotes} - 1, 0)` })
      .where(eq(gameIdeas.id, ideaId));
  }

  async getVotesByVisitor(visitorId: string): Promise<Vote[]> {
    return await db.select().from(votes).where(eq(votes.visitorId, visitorId));
  }
}

export const storage = new DatabaseStorage();
