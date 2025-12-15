import { nanoid } from "nanoid";

export interface HeatIndexResult {
  score: number;
  fireCount: number;
  label: string;
  summary: string;
  competitors: string[];
  differentiation: string[];
  risks: string[];
  nextSteps: string[];
  drivers: string[];
}

export interface GameIdea {
  id: string;
  concept: string;
  targetAudience: string;
  problem: string;
  timestamp: string;
  upvotes?: number;
  downvotes?: number;
  result?: HeatIndexResult;
}

export interface LeaderboardItem {
  id: string;
  rank: number;
  title: string;
  description: string;
  heatIndex: number;
  upvotes: number;
  downvotes: number;
  score: number;
  userVote: "up" | "down" | null;
  timestamp: string;
}

export interface ValidateRequest {
  concept: string;
  targetAudience: string;
  problem: string;
}

export interface ValidateResponse {
  id: string;
  result: HeatIndexResult;
}

// Visitor ID management
const VISITOR_ID_KEY = "gamelaunch_visitor_id";

export function getVisitorId(): string {
  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  if (!visitorId) {
    visitorId = nanoid();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }
  return visitorId;
}

export async function validateIdea(data: ValidateRequest): Promise<ValidateResponse> {
  const response = await fetch("/api/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    throw new Error("Failed to validate idea");
  }
  
  return response.json();
}

export async function getIdeas(): Promise<GameIdea[]> {
  const response = await fetch("/api/ideas");
  
  if (!response.ok) {
    throw new Error("Failed to fetch ideas");
  }
  
  return response.json();
}

export async function getIdea(id: string): Promise<GameIdea> {
  const response = await fetch(`/api/ideas/${id}`);
  
  if (!response.ok) {
    throw new Error("Failed to fetch idea");
  }
  
  return response.json();
}

export async function getLeaderboard(): Promise<LeaderboardItem[]> {
  const visitorId = getVisitorId();
  const response = await fetch(`/api/leaderboard?visitorId=${encodeURIComponent(visitorId)}`);
  
  if (!response.ok) {
    throw new Error("Failed to fetch leaderboard");
  }
  
  return response.json();
}

export async function vote(ideaId: string, direction: "up" | "down"): Promise<{ action: string; direction: "up" | "down" | null }> {
  const visitorId = getVisitorId();
  const response = await fetch("/api/vote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorId, ideaId, direction }),
  });
  
  if (!response.ok) {
    throw new Error("Failed to vote");
  }
  
  return response.json();
}
