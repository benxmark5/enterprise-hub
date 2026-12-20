import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const ANALYSIS_PROMPT = `
You are an expert football intelligence analyst. Analyze the following match and provide a highly detailed statistical prediction.

Match Details:
- Home Team: {home_team}
- Away Team: {away_team}
- Kickoff: {kickoff}

You must respond ONLY with a valid JSON object matching this exact structure:
{
  "match_overview": "A short summary of the match context.",
  "home_team_analysis": "Analysis of home team form.",
  "away_team_analysis": "Analysis of away team form.",
  "historical_comparison": "Brief H2H stats.",
  "goals_analysis": "Expected goals overview.",
  "probabilities": {
    "home_win": 45.5,
    "draw": 25.0,
    "away_win": 29.5
  },
  "confidence_score": 85,
  "risk_factors": "Any key missing data or high-variance factors."
}

CRITICAL INSTRUCTIONS:
1. The values inside "probabilities" MUST sum to exactly 100.
2. "confidence_score" must be an integer between 0 and 100.
3. Do not include markdown formatting like \`\`\`json. Return raw JSON.
`;
