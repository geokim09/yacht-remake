import { SCORING_PATTERNS } from "./config";
import { applyPreScoreRelics, applyScoreRelics } from "./relics";
import { faceScoreValue, getRolledFace } from "./dice";
import type { Die, PatternId, Relic, ScoreBreakdown, ScoringPattern } from "./types";

const sortedUnique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

const maxOfAKind = (values: number[]) => {
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return Math.max(...counts.values(), 0);
};

const hasStraight = (values: number[], length: number) => {
  const unique = sortedUnique(values);
  let run = 1;
  for (let index = 1; index < unique.length; index += 1) {
    run = unique[index] === unique[index - 1] + 1 ? run + 1 : 1;
    if (run >= length) return true;
  }
  return false;
};

export const isPatternAvailable = (patternId: PatternId, dice: Die[]): boolean => {
  const values = dice.map(getRolledFace).filter(Boolean).map((face) => faceScoreValue(face!));
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const groups = [...counts.values()].sort((a, b) => b - a);

  if (values.length < 5) return false;
  if (patternId === "three-kind") return maxOfAKind(values) >= 3;
  if (patternId === "four-kind") return maxOfAKind(values) >= 4;
  if (patternId === "five-kind") return maxOfAKind(values) >= 5;
  if (patternId === "full-house") return groups[0] === 3 && groups[1] === 2;
  if (patternId === "small-straight") return hasStraight(values, 4);
  return hasStraight(values, 5);
};

// Scoring starts with a selected pattern, then lets relic hooks alter the base,
// flat bonuses, multiplier, gold, and final total. This makes the system expandable.
export const scorePattern = (
  originalDice: Die[],
  pattern: ScoringPattern,
  relics: Relic[],
  roundIndex: number,
  gold: number
): { dice: Die[]; breakdown: ScoreBreakdown } => {
  const dice = applyPreScoreRelics(originalDice, relics);
  if (!isPatternAvailable(pattern.id, dice)) {
    return {
      dice,
      breakdown: {
        pattern,
        base: 0,
        multiplier: 0,
        flatBonus: 0,
        goldBonus: 0,
        total: 0,
        notes: ["Pattern missed"]
      }
    };
  }

  const pipTotal = dice.map(getRolledFace).filter(Boolean).reduce((sum, face) => sum + faceScoreValue(face!), 0);
  const initial: ScoreBreakdown = {
    pattern,
    base: pattern.base + pipTotal * 5,
    multiplier: pattern.multiplier,
    flatBonus: 0,
    goldBonus: relics.some((relic) => relic.id === "house-money") && pattern.id === "full-house" ? 6 : 0,
    total: 0,
    notes: [`Dice pips +${pipTotal * 5}`]
  };
  initial.total = Math.floor((initial.base + initial.flatBonus) * initial.multiplier);

  return {
    dice,
    breakdown: applyScoreRelics(initial, dice, relics, roundIndex, gold)
  };
};

export const getPattern = (patternId: PatternId) =>
  SCORING_PATTERNS.find((pattern) => pattern.id === patternId)!;
