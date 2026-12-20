import { z } from 'zod';

export const AnalysisSchema = z.object({
  match_overview: z.string(),
  home_team_analysis: z.string(),
  away_team_analysis: z.string(),
  historical_comparison: z.string(),
  recent_form_comparison: z.string(),
  goals_analysis: z.string(),
  btts_assessment: z.string(),
  over_under_assessment: z.string(),
  probabilities: z.object({
    home_win: z.number().min(0).max(100),
    draw: z.number().min(0).max(100),
    away_win: z.number().min(0).max(100),
  }).refine((data) => {
    const sum = data.home_win + data.draw + data.away_win;
    return Math.abs(sum - 100) < 0.1; // Allow tiny floating point discrepancies
  }, { message: "Probabilities must sum to exactly 100%" }),
  confidence_assessment: z.number().min(0).max(100),
  supporting_evidence: z.array(z.string()),
  risk_factors: z.array(z.string()),
  data_quality_assessment: z.string(),
});

export type AnalysisResult = z.infer<typeof AnalysisSchema>;