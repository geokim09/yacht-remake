import type { Die, DieFace } from "./types";

export const numberFace = (value: number, modified = false): DieFace => ({
  kind: "number",
  value,
  modified
});

export const defaultDice = (): Die[] =>
  Array.from({ length: 5 }, (_, dieIndex) => ({
    id: `die-${dieIndex + 1}`,
    faces: [1, 2, 3, 4, 5, 6].map((value) => numberFace(value)),
    rolledFaceIndex: null,
    locked: false
  }));

export const getRolledFace = (die: Die): DieFace | null =>
  die.rolledFaceIndex === null ? null : die.faces[die.rolledFaceIndex];

export const rollDice = (dice: Die[], forceAll = false): Die[] =>
  dice.map((die) => {
    if (die.locked && !forceAll) {
      return die;
    }

    return {
      ...die,
      rolledFaceIndex: Math.floor(Math.random() * die.faces.length)
    };
  });

export const toggleLock = (dice: Die[], dieId: string): Die[] =>
  dice.map((die) => (die.id === dieId ? { ...die, locked: !die.locked } : die));

// Dice modification is permanent for a run. Upgrades edit one physical face on one die,
// which means later relics can care about both the rolled value and whether a face was changed.
export const replaceFace = (die: Die, faceIndex: number, face: DieFace): Die => {
  const faces = die.faces.map((current, index) =>
    index === faceIndex ? { ...face, modified: true } : current
  );
  return { ...die, faces };
};

export const faceLabel = (face: DieFace): string => {
  if (face.kind === "number") {
    return String(face.value);
  }
  if (face.kind === "lucky") {
    return "Lucky";
  }
  if (face.kind === "gold") {
    return "Gold";
  }
  if (face.kind === "wild") {
    return "Wild";
  }
  return "Void";
};

export const faceScoreValue = (face: DieFace): number => {
  if (face.kind === "number") return face.value ?? 0;
  if (face.kind === "lucky") return 7;
  if (face.kind === "gold") return 4;
  if (face.kind === "wild") return 6;
  return 0;
};
