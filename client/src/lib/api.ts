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
  result?: HeatIndexResult;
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
