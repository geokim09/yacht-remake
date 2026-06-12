import type { ScoringPattern } from "./types";

export const ROUND_TARGETS = [100, 250, 500, 1000, 2500];
export const STARTING_GOLD = 8;
export const MAX_REROLLS = 2;

// Scoring values are intentionally centralized so balance experiments are cheap.
export const SCORING_PATTERNS: ScoringPattern[] = [
  { id: "three-kind", name: "Three of a Kind", base: 40, multiplier: 2 },
  { id: "four-kind", name: "Four of a Kind", base: 80, multiplier: 3 },
  { id: "full-house", name: "Full House", base: 110, multiplier: 3 },
  { id: "small-straight", name: "Small Straight", base: 120, multiplier: 2 },
  { id: "large-straight", name: "Large Straight", base: 180, multiplier: 3 },
  { id: "five-kind", name: "Five of a Kind", base: 250, multiplier: 5 }
];
