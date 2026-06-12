import type { DiceUpgrade, Die, Relic, ShopItem } from "./types";
import { RELICS } from "./relics";
import { numberFace, replaceFace } from "./dice";

export const UPGRADES: DiceUpgrade[] = [
  { id: "replace-one-six", name: "Replace 1 with 6", cost: 5, description: "Turn a random 1 face into a 6." },
  { id: "replace-two-lucky", name: "Replace 2 with Lucky", cost: 6, description: "Turn a random 2 face into Lucky." },
  { id: "replace-low-gold", name: "Gold Plate", cost: 5, description: "Turn a random 1 or 2 into Gold. Gold gives +2 gold when scored." },
  { id: "replace-three-wild", name: "Wild Cut", cost: 7, description: "Turn a random 3 into Wild. Wild counts as 6 and powers relics." },
  { id: "duplicate-high", name: "Duplicate High Face", cost: 8, description: "Copy a die's highest face over its lowest face." },
  { id: "shave-void", name: "Void Shave", cost: 4, description: "Turn a random 1 into Void. Bad now, strong with Lowball." },
  { id: "polish-six", name: "Polish a 6", cost: 5, description: "Mark a random 6 as modified for Engineer/Crownforge." },
  { id: "lucky-injection", name: "Lucky Injection", cost: 9, description: "Add one extra Lucky face to a random die." }
];

const sample = <T,>(items: T[], count: number): T[] => {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
};

export const createShop = (ownedRelics: Relic[]): ShopItem[] => {
  const unownedRelics = RELICS.filter((relic) => !ownedRelics.some((owned) => owned.id === relic.id));
  const relicItems = sample(unownedRelics, 2).map((relic) => ({
    itemType: "relic" as const,
    id: `relic-${relic.id}-${crypto.randomUUID()}`,
    relic
  }));
  const upgradeItems = sample(UPGRADES, 2).map((upgrade) => ({
    itemType: "upgrade" as const,
    id: `upgrade-${upgrade.id}-${crypto.randomUUID()}`,
    upgrade
  }));
  return sample([...relicItems, ...upgradeItems], 3);
};

const findFace = (dice: Die[], predicate: (value: number, die: Die, faceIndex: number) => boolean) => {
  const matches: Array<{ dieIndex: number; faceIndex: number }> = [];
  dice.forEach((die, dieIndex) => {
    die.faces.forEach((face, faceIndex) => {
      const value = face.kind === "number" ? face.value ?? 0 : 0;
      if (predicate(value, die, faceIndex)) matches.push({ dieIndex, faceIndex });
    });
  });
  return matches[Math.floor(Math.random() * matches.length)];
};

export const applyUpgrade = (dice: Die[], upgrade: DiceUpgrade): Die[] => {
  const next = dice.map((die) => ({ ...die, faces: [...die.faces] }));
  let target: { dieIndex: number; faceIndex: number } | undefined;

  if (upgrade.id === "replace-one-six") {
    target = findFace(next, (value) => value === 1);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, numberFace(6, true));
  }
  if (upgrade.id === "replace-two-lucky") {
    target = findFace(next, (value) => value === 2);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, { kind: "lucky", modified: true });
  }
  if (upgrade.id === "replace-low-gold") {
    target = findFace(next, (value) => value === 1 || value === 2);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, { kind: "gold", modified: true });
  }
  if (upgrade.id === "replace-three-wild") {
    target = findFace(next, (value) => value === 3);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, { kind: "wild", modified: true });
  }
  if (upgrade.id === "duplicate-high") {
    const dieIndex = Math.floor(Math.random() * next.length);
    const die = next[dieIndex];
    const values = die.faces.map((face, faceIndex) => ({
      face,
      faceIndex,
      value: face.kind === "number" ? face.value ?? 0 : 0
    }));
    const low = [...values].sort((a, b) => a.value - b.value)[0];
    const high = [...values].sort((a, b) => b.value - a.value)[0];
    next[dieIndex] = replaceFace(die, low.faceIndex, { ...high.face, modified: true });
  }
  if (upgrade.id === "shave-void") {
    target = findFace(next, (value) => value === 1);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, { kind: "void", modified: true });
  }
  if (upgrade.id === "polish-six") {
    target = findFace(next, (value, die, faceIndex) => value === 6 && !die.faces[faceIndex].modified);
    if (target) next[target.dieIndex] = replaceFace(next[target.dieIndex], target.faceIndex, numberFace(6, true));
  }
  if (upgrade.id === "lucky-injection") {
    const dieIndex = Math.floor(Math.random() * next.length);
    next[dieIndex] = {
      ...next[dieIndex],
      faces: [...next[dieIndex].faces, { kind: "lucky", modified: true }]
    };
  }

  return next;
};
