import OpenAI from "openai";

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

export interface HeatIndexResult {
  score: number;
  label: string;
  summary: string;
  competitors: string[];
  differentiation: string[];
  risks: string[];
  nextSteps: string[];
  drivers: string[];
}

const HEAT_LABELS: Record<number, string> = {
  1: "Nice-to-have",
  2: "Worth exploring",
  3: "Real opportunity",
  4: "Hot market",
  5: "Hair on fire",
};

export async function analyzeGameIdea(
  concept: string,
  targetAudience: string,
  problem: string
): Promise<HeatIndexResult> {
  const openai = getOpenAIClient();

  const systemPrompt = `You are an expert game market analyst specializing in indie game validation. Analyze game concepts based on:
- Player problem urgency (25%)
- Audience clarity & reachability (15%)
- Differentiation & hook (20%)
- Competitive pressure (15%)
- Execution feasibility (15%)
- Retention potential (10%)

Score each dimension 0-4, calculate weighted total (0-100), then map to Heat Index:
0-19 → 1/5 (Nice-to-have)
20-39 → 2/5 (Worth exploring)
40-59 → 3/5 (Real opportunity)
60-79 → 4/5 (Hot market)
80-100 → 5/5 (Hair on fire)

Return JSON with:
{
  "score": 1-5,
  "summary": "2-3 sentence assessment",
  "competitors": ["competitor1", "competitor2"],
  "differentiation": ["opportunity1", "opportunity2"],
  "risks": ["risk1", "risk2", "risk3"],
  "nextSteps": ["step1", "step2", "step3"],
  "drivers": ["top driver 1", "top driver 2"]
}`;

  const userPrompt = `Game Concept: ${concept}
Target Audience: ${targetAudience}
Player Problem: ${problem}

Analyze this game idea and provide a Heat Index validation.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  const result = JSON.parse(completion.choices[0].message.content || "{}");
  
  return {
    score: result.score || 3,
    label: HEAT_LABELS[result.score] || "Real opportunity",
    summary: result.summary || "Analysis completed.",
    competitors: result.competitors || [],
    differentiation: result.differentiation || [],
    risks: result.risks || [],
    nextSteps: result.nextSteps || [],
    drivers: result.drivers || [],
  };
}
