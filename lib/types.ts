// Shared types for PitchPilot.
// BriefingOutput is the strict contract the AI must satisfy — it is what we
// render and what we persist (stringified) in DynamoDB.

export type BriefingStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface BriefingOutput {
  company: {
    name: string;
    tagline: string; // one sentence
    founded: string; // year or "Unknown"
    headquarters: string;
    website: string;
    industry: string;
    stage: string; // e.g. "Series B", "Public", "Bootstrapped"
  };
  snapshot: {
    description: string; // 2-3 sentences, what they actually do
    keyMetrics: { label: string; value: string }[]; // 3-5 metrics
    recentNews: { headline: string; date: string }[]; // 2-3 recent items
  };
  market: {
    position: string; // 2 sentences on competitive position
    competitors: string[]; // 3-4 named competitors
    tam: string; // total addressable market estimate
  };
  risks: { label: string; description: string }[]; // 3 risks
  verdict: {
    summary: string; // 2-3 sentence investor-lens take
    watchMetrics: string[]; // 2-3 things to track
  };
  meta: {
    generatedAt: string; // ISO 8601
    sourcesConsulted: number; // how many web sources Tavily returned
    confidenceNote: string; // note on data recency/reliability
  };
}

// The shape of a row in the `pitchpilot-briefings` table.
// Note: GSI1PK/GSI1SK/GSI2PK/GSI2SK are denormalized copies of
// companySlug/createdAt/status so the GSIs can key on them directly.
export interface BriefingRecord {
  requestId: string; // PK
  companyName: string;
  companySlug: string;
  status: BriefingStatus;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  briefingData?: string; // JSON.stringify(BriefingOutput), set on COMPLETED
  errorMessage?: string; // set on FAILED
  processingTimeMs?: number; // set on COMPLETED
  ttl: number; // Unix epoch seconds; DynamoDB auto-expiry
  GSI1PK: string; // = companySlug
  GSI1SK: string; // = createdAt
  GSI2PK: string; // = status
  GSI2SK: string; // = createdAt
}

export interface SearchResult {
  title: string;
  url: string;
  content: string; // snippet
}
