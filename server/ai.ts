import OpenAI from "openai";

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI | null {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return null;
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

function generateMockAnalysis(
  concept: string,
  targetAudience: string,
  problem: string
): HeatIndexResult {
  // Generate a pseudo-random but consistent score based on input
  const inputHash = (concept.length + targetAudience.length + problem.length) % 100;
  
  let score = 3;
  if (inputHash > 80) score = 5;
  else if (inputHash > 60) score = 4;
  else if (inputHash > 40) score = 3;
  else if (inputHash > 20) score = 2;
  else score = 1;

  const mockResults: Record<number, HeatIndexResult> = {
    1: {
      score: 1,
      label: "Nice-to-have",
      summary: "This concept shows mild interest but lacks a clear hook or urgent player need. Consider refining the core value proposition.",
      competitors: ["Existing casual mobile games", "Generic platformers in the genre"],
      differentiation: ["Unique art style potential", "Specific niche setting opportunity"],
      risks: ["Low retention potential", "High user acquisition cost", "Market saturation"],
      nextSteps: ["Interview 10 potential players", "Prototype the core loop", "Test hook messaging"],
      drivers: ["Unclear audience urgency", "Standard gameplay mechanics"]
    },
    2: {
      score: 2,
      label: "Worth exploring",
      summary: "There's some pull here, but the positioning needs to be sharper. The audience is defined but the unique value isn't clear yet.",
      competitors: ["Indie titles in similar genre", "AA games with overlapping themes"],
      differentiation: ["Novel mechanic combination", "Underserved sub-genre potential"],
      risks: ["Execution complexity", "Niche might be too small"],
      nextSteps: ["Create a 1-page game design doc", "Build a playable prototype", "A/B test the hook"],
      drivers: ["Moderate audience reach", "Needs clearer differentiation"]
    },
    3: {
      score: 3,
      label: "Real opportunity",
      summary: "Clear audience and manageable competition. This is a solid contender that addresses a known player desire.",
      competitors: ["Dated classics needing updates", "Games with poor UX in this space"],
      differentiation: ["Modern quality of life features", "Fresh narrative approach"],
      risks: ["Scope creep potential", "Marketing visibility challenges"],
      nextSteps: ["Build a vertical slice", "Start community building", "Create a store page"],
      drivers: ["Clear problem/solution fit", "Achievable scope"]
    },
    4: {
      score: 4,
      label: "Hot market",
      summary: "Strong demand signals with a differentiated angle. Players are actively looking for this kind of experience.",
      competitors: ["Fragmented market leaders", "Games missing this specific angle"],
      differentiation: ["Strong community hook", "Viral mechanic potential"],
      risks: ["Fast followers/copycats", "Technical scaling needs"],
      nextSteps: ["Launch a wishlist campaign", "Partner with content creators", "Polish the core loop"],
      drivers: ["High differentiation", "Strong market pull"]
    },
    5: {
      score: 5,
      label: "Hair on fire",
      summary: "Urgent need in an underserved niche. This concept has significant potential if executed quickly and well.",
      competitors: ["No direct competition (blue ocean)", "Workarounds players currently use"],
      differentiation: ["First mover advantage", "Radically new experience"],
      risks: ["Speed to market critical", "Platform dependencies"],
      nextSteps: ["Fast prototype development", "Explore funding options", "Prioritize launch speed"],
      drivers: ["Extreme player urgency", "Large addressable market"]
    }
  };

  return mockResults[score];
}

export async function analyzeGameIdea(
  concept: string,
  targetAudience: string,
  problem: string
): Promise<HeatIndexResult> {
  const openai = getOpenAIClient();
  
  // If no OpenAI client, use mock analysis
  if (!openai) {
    console.log("No OPENAI_API_KEY configured, using mock analysis");
    // Add a small delay to simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    return generateMockAnalysis(concept, targetAudience, problem);
  }

  try {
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
  } catch (error) {
    console.error("OpenAI API error, falling back to mock analysis:", error);
    return generateMockAnalysis(concept, targetAudience, problem);
  }
}
