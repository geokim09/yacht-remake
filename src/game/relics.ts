import type { Die, Relic, RelicId, ScoreBreakdown } from "./types";
import { getRolledFace, faceScoreValue } from "./dice";

export const RELICS: Relic[] = [
  { id: "lucky-charm", name: "Lucky Charm", cost: 7, description: "Lucky faces give +50 score." },
  { id: "golden-crown", name: "Golden Crown", cost: 7, description: "Every 6 gives +20 score." },
  { id: "gambler", name: "Gambler", cost: 8, description: "Odd numbers give x1.5 multiplier." },
  { id: "engineer", name: "Engineer", cost: 9, description: "Modified rolled faces trigger flat relic bonuses twice." },
  { id: "magnet", name: "Magnet", cost: 10, description: "Copy the highest die before scoring." },
  { id: "loaded-cores", name: "Loaded Cores", cost: 6, description: "Each modified rolled face gives +15 score." },
  { id: "mirror-box", name: "Mirror Box", cost: 10, description: "If first and last dice match, x2 multiplier." },
  { id: "odd-job", name: "Odd Job", cost: 6, description: "At least three odd numbers gives +80 score." },
  { id: "even-flow", name: "Even Flow", cost: 6, description: "At least three even numbers gives +80 score." },
  { id: "straight-edge", name: "Straight Edge", cost: 8, description: "Straights gain +1 multiplier." },
  { id: "house-money", name: "House Money", cost: 8, description: "Full House earns +6 extra gold." },
  { id: "wildcard-license", name: "Wildcard License", cost: 7, description: "Wild faces add +1 multiplier." },
  { id: "compound-interest", name: "Compound Interest", cost: 9, description: "Score gains +5% per gold you still have." },
  { id: "fifth-gear", name: "Fifth Gear", cost: 8, description: "Five of a Kind gains +2 multiplier." },
  { id: "crownforge", name: "Crownforge", cost: 9, description: "Modified 6s give another +40 score." },
  { id: "lowball", name: "Lowball", cost: 5, description: "1s and Void faces give +35 score." },
  { id: "spark-plug", name: "Spark Plug", cost: 6, description: "Each Lucky next to a 6 gives +70 score." },
  { id: "echo-dice", name: "Echo Dice", cost: 10, description: "Pairs add +25 score each." },
  { id: "jackpot", name: "Jackpot", cost: 11, description: "Three or more Lucky faces gives x3 multiplier." },
  { id: "boss-key", name: "Boss Key", cost: 12, description: "Boss round scores x1.5." }
];

const hasRelic = (relics: Relic[], id: RelicId) => relics.some((relic) => relic.id === id);

export const applyPreScoreRelics = (dice: Die[], relics: Relic[]): Die[] => {
  if (!hasRelic(relics, "magnet")) return dice;

  const rolled = dice.map(getRolledFace);
  const highestIndex = rolled.reduce((best, face, index) => {
    if (!face) return best;
    return faceScoreValue(face) > faceScoreValue(rolled[best]!) ? index : best;
  }, 0);

  const targetFace = rolled[highestIndex];
  if (!targetFace) return dice;

  return dice.map((die, index) => {
    if (index !== dice.length - 1) return die;
    const copiedIndex = die.faces.findIndex((face) => face === targetFace);
    return {
      ...die,
      faces: copiedIndex === -1 ? [...die.faces, targetFace] : die.faces,
      rolledFaceIndex: copiedIndex === -1 ? die.faces.length : copiedIndex
    };
  });
};

// Relics are score hooks. They read the current dice/pattern and mutate a breakdown,
// allowing combinations like Engineer doubling Lucky Charm and Crownforge on modified faces.
export const applyScoreRelics = (
  breakdown: ScoreBreakdown,
  dice: Die[],
  relics: Relic[],
  roundIndex: number,
  gold: number
): ScoreBreakdown => {
  const next = { ...breakdown, notes: [...breakdown.notes] };
  const faces = dice.map(getRolledFace).filter(Boolean);
  const values = faces.map((face) => faceScoreValue(face!));
  const engineer = hasRelic(relics, "engineer");
  const triggerCount = (modified?: boolean) => (engineer && modified ? 2 : 1);

  for (const face of faces) {
    if (!face) continue;
    if (hasRelic(relics, "lucky-charm") && face.kind === "lucky") {
      next.flatBonus += 50 * triggerCount(face.modified);
      next.notes.push("Lucky Charm +50");
    }
    if (hasRelic(relics, "golden-crown") && faceScoreValue(face) === 6) {
      next.flatBonus += 20 * triggerCount(face.modified);
      next.notes.push("Golden Crown +20");
    }
    if (hasRelic(relics, "loaded-cores") && face.modified) {
      next.flatBonus += 15;
      next.notes.push("Loaded Cores +15");
    }
    if (hasRelic(relics, "crownforge") && face.modified && faceScoreValue(face) === 6) {
      next.flatBonus += 40;
      next.notes.push("Crownforge +40");
    }
    if (hasRelic(relics, "lowball") && (faceScoreValue(face) === 1 || face.kind === "void")) {
      next.flatBonus += 35 * triggerCount(face.modified);
      next.notes.push("Lowball +35");
    }
    if (hasRelic(relics, "wildcard-license") && face.kind === "wild") {
      next.multiplier += 1;
      next.notes.push("Wildcard License +1 mult");
    }
  }

  if (hasRelic(relics, "gambler")) {
    const odds = values.filter((value) => value % 2 === 1).length;
    if (odds > 0) {
      next.multiplier *= 1 + odds * 0.5;
      next.notes.push(`Gambler x${(1 + odds * 0.5).toFixed(1)}`);
    }
  }

  if (hasRelic(relics, "mirror-box") && values[0] === values[values.length - 1]) {
    next.multiplier *= 2;
    next.notes.push("Mirror Box x2");
  }
  if (hasRelic(relics, "odd-job") && values.filter((value) => value % 2 === 1).length >= 3) {
    next.flatBonus += 80;
    next.notes.push("Odd Job +80");
  }
  if (hasRelic(relics, "even-flow") && values.filter((value) => value > 0 && value % 2 === 0).length >= 3) {
    next.flatBonus += 80;
    next.notes.push("Even Flow +80");
  }
  if (hasRelic(relics, "straight-edge") && breakdown.pattern.id.includes("straight")) {
    next.multiplier += 1;
    next.notes.push("Straight Edge +1 mult");
  }
  if (hasRelic(relics, "fifth-gear") && breakdown.pattern.id === "five-kind") {
    next.multiplier += 2;
    next.notes.push("Fifth Gear +2 mult");
  }
  if (hasRelic(relics, "compound-interest") && gold > 0) {
    next.multiplier *= 1 + gold * 0.05;
    next.notes.push(`Compound Interest x${(1 + gold * 0.05).toFixed(2)}`);
  }
  if (hasRelic(relics, "spark-plug")) {
    faces.forEach((face, index) => {
      const left = faces[index - 1];
      const right = faces[index + 1];
      if (face?.kind === "lucky" && [left, right].some((neighbor) => neighbor && faceScoreValue(neighbor) === 6)) {
        next.flatBonus += 70 * triggerCount(face.modified);
        next.notes.push("Spark Plug +70");
      }
    });
  }
  if (hasRelic(relics, "echo-dice")) {
    const pairCount = new Map<number, number>();
    values.forEach((value) => pairCount.set(value, (pairCount.get(value) ?? 0) + 1));
    for (const count of pairCount.values()) {
      if (count >= 2) {
        next.flatBonus += Math.floor(count / 2) * 25;
        next.notes.push("Echo Dice +25");
      }
    }
  }
  if (hasRelic(relics, "jackpot") && faces.filter((face) => face?.kind === "lucky").length >= 3) {
    next.multiplier *= 3;
    next.notes.push("Jackpot x3");
  }
  if (hasRelic(relics, "boss-key") && roundIndex === 4) {
    next.multiplier *= 1.5;
    next.notes.push("Boss Key x1.5");
  }

  next.total = Math.floor((next.base + next.flatBonus) * next.multiplier);
  return next;
};
