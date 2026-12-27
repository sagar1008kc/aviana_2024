/// <reference lib="webworker" />
/** Runs the computer's thinking off the main thread, so the board never freezes. */
import { hint, think, type Level } from "@/lib/chess/ai";
import type { Position } from "@/lib/chess/engine";

export interface AskMessage {
  id: number;
  kind: "move" | "hint";
  position: Position;
  level: Level;
  seen: string[];
}

self.onmessage = (e: MessageEvent<AskMessage>) => {
  const { id, kind, position, level, seen } = e.data;
  const move = kind === "hint" ? hint(position, seen) : (think(position, level, seen)?.move ?? null);
  (self as unknown as Worker).postMessage({ id, move });
};
