import { RotateCcw, ShoppingBag, Swords } from "lucide-react";
import { useState } from "react";
import { MAX_REROLLS, ROUND_TARGETS, SCORING_PATTERNS } from "./game/config";
import { faceLabel, faceScoreValue, getRolledFace } from "./game/dice";
import { buyShopItem, newRun, nextRound, reroll, scoreRound, skipShop, toggleDie } from "./game/game";
import { isPatternAvailable } from "./game/scoring";
import type { Die, GameState, ShopItem } from "./game/types";

const DieView = ({ die, onToggle, disabled }: { die: Die; onToggle: () => void; disabled: boolean }) => {
  const face = getRolledFace(die);
  return (
    <button
      className={`h-28 rounded border p-2 text-left ${die.locked ? "border-amber-300 bg-amber-950" : "border-slate-600 bg-slate-800"}`}
      disabled={disabled}
      onClick={onToggle}
      title="Click to lock or unlock before rerolling"
    >
      <div className="flex h-full flex-col justify-between">
        <div className="text-3xl font-bold">{face ? faceLabel(face) : "?"}</div>
        <div className="text-xs text-slate-300">Value {face ? faceScoreValue(face) : 0}</div>
        <div className="flex flex-wrap gap-1">
          {die.faces.map((dieFace, index) => (
            <span
              key={`${die.id}-${index}`}
              className={`rounded px-1.5 py-0.5 text-[10px] ${dieFace.modified ? "bg-cyan-900 text-cyan-100" : "bg-slate-700 text-slate-200"}`}
            >
              {faceLabel(dieFace)}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
};

const ShopCard = ({ item, gold, onBuy }: { item: ShopItem; gold: number; onBuy: () => void }) => {
  const isRelic = item.itemType === "relic";
  const title = isRelic ? item.relic.name : item.upgrade.name;
  const cost = isRelic ? item.relic.cost : item.upgrade.cost;
  const description = isRelic ? item.relic.description : item.upgrade.description;

  return (
    <div className="rounded border border-slate-700 bg-slate-800 p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-cyan-300">{isRelic ? "Relic" : "Dice Upgrade"}</div>
          <h3 className="font-semibold">{title}</h3>
        </div>
        <div className="text-sm text-amber-200">{cost}g</div>
      </div>
      <p className="mt-2 min-h-12 text-sm text-slate-300">{description}</p>
      <button
        className="mt-3 w-full rounded bg-cyan-500 px-3 py-2 font-semibold text-slate-950"
        disabled={gold < cost}
        onClick={onBuy}
      >
        Buy
      </button>
    </div>
  );
};

export const App = () => {
  const [state, setState] = useState<GameState>({ ...newRun(), phase: "start", message: "Start a run." });
  const target = ROUND_TARGETS[state.roundIndex] ?? 0;
  const canScore = state.phase === "rolling" && state.dice.every((die) => getRolledFace(die));

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-5 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">Dice Breaker</h1>
            <p className="text-sm text-slate-400">Roguelike dice-building prototype</p>
          </div>
          <div className="flex gap-2 text-sm">
            <div className="rounded border border-slate-700 px-3 py-2">Round {Math.min(state.roundIndex + 1, 5)} / 5</div>
            <div className="rounded border border-slate-700 px-3 py-2">Target {target}</div>
            <div className="rounded border border-amber-600 px-3 py-2 text-amber-200">{state.gold} gold</div>
          </div>
        </header>

        <section className="grid gap-5 py-5 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {state.phase === "start" && (
                <button className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950" onClick={() => setState(newRun())}>
                  <Swords className="mr-2 inline h-4 w-4" />
                  Start Run
                </button>
              )}
              {state.phase === "rolling" && (
                <button
                  className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950"
                  disabled={state.rollsUsed >= MAX_REROLLS}
                  onClick={() => setState((current) => reroll(current))}
                >
                  <RotateCcw className="mr-2 inline h-4 w-4" />
                  Reroll ({MAX_REROLLS - state.rollsUsed})
                </button>
              )}
              {(state.phase === "game-over" || state.phase === "won") && (
                <button className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950" onClick={() => setState(newRun())}>
                  New Run
                </button>
              )}
              <span className="text-sm text-slate-300">{state.message}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {state.dice.map((die) => (
                <DieView
                  key={die.id}
                  die={die}
                  disabled={state.phase !== "rolling"}
                  onToggle={() => setState((current) => toggleDie(current, die.id))}
                />
              ))}
            </div>

            {state.phase === "rolling" && (
              <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SCORING_PATTERNS.map((pattern) => {
                  const available = canScore && isPatternAvailable(pattern.id, state.dice);
                  return (
                    <button
                      key={pattern.id}
                      className="rounded border border-slate-700 bg-slate-900 p-3 text-left hover:border-cyan-400 disabled:hover:border-slate-700"
                      disabled={!canScore}
                      onClick={() => setState((current) => scoreRound(current, pattern.id))}
                    >
                      <div className="font-semibold">{pattern.name}</div>
                      <div className="text-sm text-slate-400">
                        Base {pattern.base}, x{pattern.multiplier}
                      </div>
                      <div className={`mt-1 text-xs ${available ? "text-emerald-300" : "text-rose-300"}`}>
                        {available ? "Hits" : "Miss scores 0"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {state.phase === "shop" && (
              <div className="mt-5">
                <div className="mb-3 flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-cyan-300" />
                  <h2 className="text-lg font-semibold">Shop: buy one</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {state.shop.map((item) => (
                    <ShopCard key={item.id} item={item} gold={state.gold} onBuy={() => setState((current) => buyShopItem(current, item))} />
                  ))}
                </div>
                <div className="mt-3 flex gap-3">
                  <button className="rounded border border-slate-600 px-4 py-2" onClick={() => setState((current) => skipShop(current))}>
                    Skip
                  </button>
                  <button className="rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950" onClick={() => setState((current) => nextRound(current))}>
                    Next Round
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded border border-slate-700 bg-slate-900 p-4">
              <h2 className="font-semibold">Last Score</h2>
              {state.lastScore ? (
                <div className="mt-2 text-sm text-slate-300">
                  <div>{state.lastScore.pattern.name}</div>
                  <div>Base {state.lastScore.base} + Bonus {state.lastScore.flatBonus}</div>
                  <div>Multiplier x{state.lastScore.multiplier.toFixed(2)}</div>
                  <div className="mt-2 text-2xl font-bold text-cyan-200">{state.lastScore.total}</div>
                  <div className="mt-2 max-h-32 overflow-auto text-xs text-slate-400">{state.lastScore.notes.join(" | ")}</div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-400">No score yet.</p>
              )}
            </div>

            <div className="rounded border border-slate-700 bg-slate-900 p-4">
              <h2 className="font-semibold">Relics</h2>
              <div className="mt-2 space-y-2">
                {state.relics.length === 0 && <p className="text-sm text-slate-400">None yet.</p>}
                {state.relics.map((relic) => (
                  <div key={relic.id} className="rounded bg-slate-800 p-2">
                    <div className="text-sm font-semibold">{relic.name}</div>
                    <div className="text-xs text-slate-400">{relic.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
};
