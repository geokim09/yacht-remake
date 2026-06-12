export type FaceKind = "number" | "lucky" | "void" | "gold" | "wild";

export type DieFace = {
  kind: FaceKind;
  value?: number;
  modified?: boolean;
};

export type Die = {
  id: string;
  faces: DieFace[];
  rolledFaceIndex: number | null;
  locked: boolean;
};

export type PatternId =
  | "three-kind"
  | "four-kind"
  | "full-house"
  | "small-straight"
  | "large-straight"
  | "five-kind";

export type ScoringPattern = {
  id: PatternId;
  name: string;
  base: number;
  multiplier: number;
};

export type ScoreBreakdown = {
  pattern: ScoringPattern;
  base: number;
  multiplier: number;
  flatBonus: number;
  goldBonus: number;
  total: number;
  notes: string[];
};

export type RelicId =
  | "lucky-charm"
  | "golden-crown"
  | "gambler"
  | "engineer"
  | "magnet"
  | "loaded-cores"
  | "mirror-box"
  | "odd-job"
  | "even-flow"
  | "straight-edge"
  | "house-money"
  | "wildcard-license"
  | "compound-interest"
  | "fifth-gear"
  | "crownforge"
  | "lowball"
  | "spark-plug"
  | "echo-dice"
  | "jackpot"
  | "boss-key";

export type Relic = {
  id: RelicId;
  name: string;
  cost: number;
  description: string;
};

export type UpgradeId =
  | "replace-one-six"
  | "replace-two-lucky"
  | "replace-low-gold"
  | "replace-three-wild"
  | "duplicate-high"
  | "shave-void"
  | "polish-six"
  | "lucky-injection";

export type DiceUpgrade = {
  id: UpgradeId;
  name: string;
  cost: number;
  description: string;
};

export type ShopItem =
  | { itemType: "relic"; id: string; relic: Relic }
  | { itemType: "upgrade"; id: string; upgrade: DiceUpgrade };

export type Phase = "start" | "rolling" | "scored" | "shop" | "game-over" | "won";

export type GameState = {
  phase: Phase;
  roundIndex: number;
  gold: number;
  dice: Die[];
  relics: Relic[];
  rollsUsed: number;
  lastScore: ScoreBreakdown | null;
  shop: ShopItem[];
  message: string;
};
