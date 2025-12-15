import { type User, type InsertUser, type GameIdea, type InsertGameIdea, gameIdeas, users } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createGameIdea(idea: InsertGameIdea): Promise<GameIdea>;
  getGameIdea(id: string): Promise<GameIdea | undefined>;
  getAllGameIdeas(limit?: number): Promise<GameIdea[]>;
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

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
}

export const storage = new DatabaseStorage();
