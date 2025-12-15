import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const gameIdeas = pgTable("game_ideas", {
  id: varchar("id").primaryKey(),
  concept: text("concept").notNull(),
  targetAudience: text("target_audience").notNull(),
  problem: text("problem").notNull(),
  heatScore: integer("heat_score").notNull(),
  label: text("label").notNull(),
  summary: text("summary").notNull(),
  competitors: text("competitors").array().notNull(),
  differentiation: text("differentiation").array().notNull(),
  risks: text("risks").array().notNull(),
  nextSteps: text("next_steps").array().notNull(),
  drivers: text("drivers").array().notNull(),
  upvotes: integer("upvotes").notNull().default(0),
  downvotes: integer("downvotes").notNull().default(0),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertGameIdeaSchema = createInsertSchema(gameIdeas).omit({
  timestamp: true,
  upvotes: true,
  downvotes: true,
});

export type InsertGameIdea = z.infer<typeof insertGameIdeaSchema>;
export type GameIdea = typeof gameIdeas.$inferSelect;

export const votes = pgTable("votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitorId: text("visitor_id").notNull(),
  ideaId: varchar("idea_id").notNull(),
  direction: text("direction").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertVoteSchema = createInsertSchema(votes).omit({
  id: true,
  timestamp: true,
});

export type InsertVote = z.infer<typeof insertVoteSchema>;
export type Vote = typeof votes.$inferSelect;
