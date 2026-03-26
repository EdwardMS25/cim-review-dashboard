import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export interface DealListing {
  id: string;
  source: string;
  source_id: string;
  title: string;
  url: string;
  asking_price: number | null;
  revenue: number | null;
  ebitda: number | null;
  cash_flow: number | null;
  location: string;
  industry: string;
  description: string;
  broker_name: string;
  broker_email: string;
  score: number;
  grade: string;
  status: string;
  ai_summary: string;
  ai_risks: string[];
  ai_questions: string[];
  ai_recommendation: string;
  ai_reasoning: string;
  score_breakdown: Record<string, number>;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}
