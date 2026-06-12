import { MAX_REROLLS, ROUND_TARGETS, STARTING_GOLD } from "./config";
import { defaultDice, getRolledFace, rollDice, toggleLock } from "./dice";
import { createShop, applyUpgrade } from "./shop";
import { getPattern, scorePattern } from "./scoring";
import type { GameState, PatternId, ShopItem } from "./types";

export const newRun = (): GameState => ({
  phase: "rolling",
  roundIndex: 0,
  gold: STARTING_GOLD,
  dice: rollDice(defaultDice(), true),
  relics: [],
  rollsUsed: 0,
  lastScore: null,
  shop: [],
  message: "Round 1: make 100 points."
});

export const reroll = (state: GameState): GameState => {
  if (state.rollsUsed >= MAX_REROLLS || state.phase !== "rolling") return state;
  return {
    ...state,
    dice: rollDice(state.dice),
    rollsUsed: state.rollsUsed + 1,
    message: `${MAX_REROLLS - state.rollsUsed - 1} rerolls left.`
  };
};

export const toggleDie = (state: GameState, dieId: string): GameState => ({
  ...state,
  dice: toggleLock(state.dice, dieId)
});

export const scoreRound = (state: GameState, patternId: PatternId): GameState => {
  const pattern = getPattern(patternId);
  const { dice, breakdown } = scorePattern(state.dice, pattern, state.relics, state.roundIndex, state.gold);
  const goldFaces = dice.map(getRolledFace).filter((face) => face?.kind === "gold").length;
  const earnedGold = Math.max(3, Math.floor(breakdown.total / 100)) + breakdown.goldBonus + goldFaces * 2;
  const target = ROUND_TARGETS[state.roundIndex];

  if (breakdown.total < target) {
    return {
      ...state,
      phase: "game-over",
      dice,
      lastScore: breakdown,
      message: `Run ended. ${breakdown.total} did not beat target ${target}.`
    };
  }

  if (state.roundIndex === ROUND_TARGETS.length - 1) {
    return {
      ...state,
      phase: "won",
      dice,
      gold: state.gold + earnedGold,
      lastScore: breakdown,
      message: `Boss crushed for ${breakdown.total}. Prototype run won.`
    };
  }

  return {
    ...state,
    phase: "shop",
    dice,
    gold: state.gold + earnedGold,
    lastScore: breakdown,
    shop: createShop(state.relics),
    message: `Target beaten. Earned ${earnedGold} gold. Buy one thing.`
  };
};

export const buyShopItem = (state: GameState, item: ShopItem): GameState => {
  const cost = item.itemType === "relic" ? item.relic.cost : item.upgrade.cost;
  if (state.gold < cost || state.phase !== "shop") return state;

  return {
    ...state,
    gold: state.gold - cost,
    relics: item.itemType === "relic" ? [...state.relics, item.relic] : state.relics,
    dice: item.itemType === "upgrade" ? applyUpgrade(state.dice, item.upgrade) : state.dice,
    shop: [],
    message: `Bought ${item.itemType === "relic" ? item.relic.name : item.upgrade.name}. Start the next round.`
  };
};

export const skipShop = (state: GameState): GameState => ({
  ...state,
  shop: [],
  message: "Saved gold. Start the next round."
});

export const nextRound = (state: GameState): GameState => ({
  ...state,
  phase: "rolling",
  roundIndex: state.roundIndex + 1,
  dice: rollDice(state.dice.map((die) => ({ ...die, locked: false, rolledFaceIndex: null })), true),
  rollsUsed: 0,
  lastScore: null,
  message: `Round ${state.roundIndex + 2}: make ${ROUND_TARGETS[state.roundIndex + 1]} points.`
});
